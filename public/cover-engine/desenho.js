// Compositor de capas em Canvas. 1080 × 1920, texto dentro da área que sobrevive aos recortes da grade.
import { FONTES } from '../art-direction/direcoes.js';
import { mascara, interesse, fundo as lerFundo, deOklab, hex, deHex, contraste, luminancia } from '../video-analyzer/visao.js';
import { sorteador } from '../audience-intelligence/texto.js';

export const W = 1080, H = 1920;
/** Topo e base cobertos pela interface dos apps; a grade do perfil corta para 3:4 no centro. */
export const SEGURA = { x: 84, y: 262, w: W - 168, h: 1300 };
const tela = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const rgb = (h, a = 1) => { const [r, g, b] = deHex(h); return `rgba(${r},${g},${b},${a})`; };

export async function preparar(blob) {
  const img = await createImageBitmap(blob), c = tela(180, (180 * img.height) / img.width), x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(img, 0, 0, c.width, c.height);
  const p = { data: x.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height }, m = mascara(p), f = lerFundo(p);
  let recorte = null;
  if (m) {
    // Alfa em alta resolução: repete a comparação de cor no quadro grande, limitada pela máscara pequena dilatada.
    const g = tela(img.width, img.height), gx = g.getContext('2d', { willReadFrequently: true }); gx.drawImage(img, 0, 0);
    const mt = tela(m.w, m.h), mx = mt.getContext('2d'), id = mx.createImageData(m.w, m.h);
    for (let i = 0; i < m.alfa.length; i++) id.data[i * 4 + 3] = m.alfa[i]; mx.putImageData(id, 0, 0);
    const ma = tela(img.width, img.height), ax = ma.getContext('2d', { willReadFrequently: true }); ax.imageSmoothingQuality = 'high'; ax.filter = `blur(${Math.max(1, img.width / 400)}px)`; ax.drawImage(mt, 0, 0, ma.width, ma.height);
    const A = ax.getImageData(0, 0, ma.width, ma.height), G = gx.getImageData(0, 0, g.width, g.height);
    for (let i = 3; i < A.data.length; i += 4) G.data[i] = Math.max(0, Math.min(255, (A.data[i] - 118) * 5));
    gx.putImageData(G, 0, 0);
    const b = m.caixa; recorte = tela(b.w * g.width, b.h * g.height); recorte.getContext('2d').drawImage(g, -b.x * g.width, -b.y * g.height);
  }
  return { img, recorte, caixa: m?.caixa || null, interesse: interesse(p), corFundo: hex(deOklab(...f.cor)), uniforme: f.uniforme, ...bordas(p) };
}

/** Cor do céu e do chão da cena, e em que altura o assunto começa. Permite estender o fundo em vez de cobrir o desenho. */
function bordas({ data, w, h }) {
  const cor = (y) => { const v = [[], [], []]; for (let x = 0; x < w; x += 2) for (let k = 0; k < 3; k++) v[k].push(data[(y * w + x) * 4 + k]); return v.map((l) => l.sort((a, b) => a - b)[l.length >> 1]); };
  const topo = cor(2), base = cor(h - 3), fora = (y, c) => { let n = 0; for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (Math.abs(data[i] - c[0]) + Math.abs(data[i + 1] - c[1]) + Math.abs(data[i + 2] - c[2]) > 60) n++; } return n / w; };
  let y0 = 0; while (y0 < h && fora(y0, topo) < 0.02) y0++;
  return { corTopo: hex(topo), corBase: hex(base), topoLiso: y0 > 3 && y0 < h * 0.9, baseLisa: fora(h - 3, base) < 0.05, inicio: y0 / h };
}
/** Assenta a cena com o assunto começando em y, estendendo o fundo liso. Devolve false se o fundo não permitir. */
function assentar(ctx, q, y) {
  if (!q.topoLiso) return false;
  const alto = W * (q.img.height / q.img.width), dy = y - q.inicio * alto; if (dy < 0) { cobrir(ctx, q.img, 0, 0, W, H, { x: 0.5, y: 0.5 }); return true; }
  ctx.fillStyle = q.corTopo; ctx.fillRect(0, 0, W, H); ctx.drawImage(q.img, 0, dy, W, alto); if (dy + alto < H) { ctx.fillStyle = q.corBase; ctx.fillRect(0, dy + alto - 1, W, H); } return true;
}
/** Ponto de maior interesse local (o olho, a etiqueta), diferente do centro de massa da cena. */
function pico({ gw, gh, mapa }) { let m = -1, f = { x: 0.5, y: 0.5 }; for (let y = 2; y < gh - 2; y++) for (let x = 2; x < gw - 2; x++) { let s = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) s += mapa[(y + j) * gw + x + i] ** 2; if (s > m) { m = s; f = { x: (x + 0.5) / gw, y: (y + 0.5) / gh }; } } return f; }

const pedidos = new Map();
export function carregarFonte(id) {
  const f = FONTES[id];
  if (!pedidos.has(id)) pedidos.set(id, (async () => { try { const r = await Promise.race([document.fonts.load(css(f, 80), 'Ação ção é R$ 99?'), new Promise((o) => setTimeout(() => o([]), 6000))]); return r.length > 0; } catch { return false; } })());
  return pedidos.get(id);
}
const css = (f, px) => `${f.estilo || 'normal'} normal ${f.peso} ${f.largura ? 'expanded ' : ''}${px}px "${f.familia}", "Arial Black", sans-serif`;

/** Escolhe a quebra de linha que permite a maior letra possível dentro da caixa. */
function compor(ctx, texto, fonte, w, h, maxPx = 420) {
  const f = FONTES[fonte], t = f.caixa ? texto.toLocaleUpperCase('pt-BR') : texto, pal = t.split(/\s+/).filter(Boolean); let melhor = null;
  const medir = (ls, px) => { ctx.font = css(f, px); try { ctx.letterSpacing = `${(f.espaco * px).toFixed(1)}px`; } catch { /* Safari antigo */ } return Math.max(...ls.map((l) => ctx.measureText(l).width)); };
  const n = pal.length;
  for (let bits = 0; bits < 1 << Math.max(0, n - 1); bits++) {
    const ls = [[pal[0] || '']]; for (let i = 1; i < n; i++) (bits >> (i - 1)) & 1 ? ls.push([pal[i]]) : ls.at(-1).push(pal[i]);
    const linhas = ls.map((l) => l.join(' ')); if (linhas.length > 4) continue;
    const px = Math.min(maxPx, (100 * w) / medir(linhas, 100), h / (linhas.length * f.entre + 0.12));
    const orfa = linhas.some((l) => l.length <= 2) ? 0.86 : 1; // evita linha com um "é" ou "o" sozinho
    if (!melhor || px * orfa > melhor.nota) melhor = { linhas, px, nota: px * orfa };
  }
  melhor.px = Math.floor(melhor.px); melhor.alto = melhor.px * (melhor.linhas.length * f.entre); melhor.largo = medir(melhor.linhas, melhor.px); melhor.f = f; return melhor;
}
function escrever(ctx, b, x, y, cor, alinhar = 'left') {
  ctx.save(); ctx.font = css(b.f, b.px); try { ctx.letterSpacing = `${(b.f.espaco * b.px).toFixed(1)}px`; } catch { /* ok */ }
  ctx.fillStyle = cor; ctx.textAlign = alinhar; ctx.textBaseline = 'alphabetic';
  const m = ctx.measureText('H'), sobe = m.actualBoundingBoxAscent || b.px * 0.72, passo = b.px * b.f.entre, folga = (passo - sobe) / 2;
  b.linhas.forEach((l, i) => ctx.fillText(l, x, y + folga + sobe + i * passo)); ctx.restore();
}
function cobrir(ctx, img, x, y, w, h, foco = { x: 0.5, y: 0.5 }, zoom = 1) {
  const e = Math.max(w / img.width, h / img.height) * zoom, sw = w / e, sh = h / e, sx = Math.max(0, Math.min(img.width - sw, foco.x * img.width - sw / 2)), sy = Math.max(0, Math.min(img.height - sh, foco.y * img.height - sh / 2));
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}
function porPixel(c, fn) { const x = c.getContext('2d', { willReadFrequently: true }), d = x.getImageData(0, 0, c.width, c.height), a = d.data; for (let i = 0; i < a.length; i += 4) fn(a, i); x.putImageData(d, 0, 0); return c; }
function duasTintas(c, escura, clara) {
  const E = deHex(escura), C = deHex(clara); let min = 1, max = 0; const lum = (a, i) => (0.299 * a[i] + 0.587 * a[i + 1] + 0.114 * a[i + 2]) / 255;
  porPixel(c, (a, i) => { const l = lum(a, i); if (l < min) min = l; if (l > max) max = l; });
  return porPixel(c, (a, i) => { let l = (lum(a, i) - min) / Math.max(0.05, max - min); l = l * l * (3 - 2 * l); for (let k = 0; k < 3; k++) a[i + k] = E[k] + (C[k] - E[k]) * l; });
}
function meioTom(cena, w, h, tinta, papel, cel) {
  const p = tela(w / cel, h / cel), pc = p.getContext('2d', { willReadFrequently: true }); pc.imageSmoothingQuality = 'high'; pc.drawImage(cena, 0, 0, p.width, p.height);
  const d = p.getContext('2d').getImageData(0, 0, p.width, p.height).data, c = tela(w, h), x = c.getContext('2d'); x.fillStyle = papel; x.fillRect(0, 0, w, h); x.fillStyle = tinta; let min = 1, max = 0; const L = [];
  for (let i = 0; i < d.length; i += 4) { const l = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255; L.push(l); min = Math.min(min, l); max = Math.max(max, l); }
  const claraTinta = luminancia(deHex(tinta)) > luminancia(deHex(papel));
  L.forEach((l, i) => { l = (l - min) / Math.max(0.05, max - min); const v = claraTinta ? l : 1 - l, r = cel * 0.74 * Math.sqrt(v); if (r < 1) return; const X = i % p.width, Y = (i / p.width) | 0; x.beginPath(); x.arc((X + (Y % 2 ? 0.5 : 0) + 0.25) * cel, (Y + 0.5) * cel, r, 0, 7); x.fill(); });
  return c;
}
function grao(ctx, forca, r) { const g = tela(270, 480), x = g.getContext('2d'), d = x.createImageData(270, 480); for (let i = 0; i < d.data.length; i += 4) { const v = r() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); ctx.save(); ctx.globalAlpha = forca; ctx.globalCompositeOperation = 'overlay'; ctx.drawImage(g, 0, 0, W, H); ctx.restore(); }

/** Escolhe a faixa vertical mais calma do quadro para receber o texto. */
function faixaCalma(q, posicao) {
  if (posicao !== 'auto') return posicao; const L = q.interesse.linhas, m = (a, b) => { const s = L.slice(Math.floor(a * L.length), Math.ceil(b * L.length)); return s.reduce((x, y) => x + y, 0) / s.length; };
  return m(0.14, 0.42) <= m(0.55, 0.81) * 1.08 ? 'topo' : 'base';
}
const yDe = (pos, alto) => (pos === 'topo' ? SEGURA.y : pos === 'meio' ? SEGURA.y + (SEGURA.h - alto) / 2 : SEGURA.y + SEGURA.h - alto);

/** Garante leitura: se o fundo real sob o texto não contrasta, cada linha ganha uma etiqueta sólida. */
function textoSeguro(ctx, b, x, y, cores, rel) {
  const X = Math.max(0, x | 0), Y = Math.max(0, y | 0), w = Math.min(W - X, Math.ceil(b.largo)), h = Math.min(H - Y, Math.ceil(b.alto)), p = tela(60, 60), px = p.getContext('2d', { willReadFrequently: true }); px.drawImage(ctx.canvas, X, Y, w, h, 0, 0, 60, 60);
  const d = px.getImageData(0, 0, 60, 60).data, mede = (cor) => { const t = deHex(cor), k = []; for (let i = 0; i < d.length; i += 4) k.push(contraste([d[i], d[i + 1], d[i + 2]], t)); k.sort((a, c) => a - c); return k[Math.floor(k.length * 0.08)]; };
  let cor = cores.tinta, k = mede(cor); for (const c of [cores.clara, cores.escura]) if (c && k < 4.5 && mede(c) > k) { cor = c; k = mede(c); }
  if (k < 4.5) {
    const pl = luminancia(deHex(cor)) > 0.35 ? cores.escura || '#0b0b0b' : cores.clara || '#f4f1ea', passo = b.px * b.f.entre, m = b.px * 0.13; ctx.save(); ctx.font = css(b.f, b.px); try { ctx.letterSpacing = `${(b.f.espaco * b.px).toFixed(1)}px`; } catch { /* ok */ } ctx.fillStyle = pl;
    b.linhas.forEach((l, i) => ctx.fillRect(x - m, y + i * passo - m * 0.2, ctx.measureText(l).width + 2 * m, passo + m * 0.4)); ctx.restore(); k = contraste(deHex(pl), deHex(cor)); rel.etiqueta = true;
  }
  escrever(ctx, b, x, y, cor); registrar(rel, b, x, y, k);
}
function registrar(rel, b, x, y, k) { Object.assign(rel, { y, alto: b.alto, contraste: +k.toFixed(1), px: b.px, dentro: x >= SEGURA.x - 45 && x + b.largo <= W - SEGURA.x + 45 && y >= SEGURA.y - 30 && y + b.alto <= SEGURA.y + SEGURA.h + 30, linhas: b.linhas }); }

const TRAT = {
  respiro(ctx, q, r, b, s, rel) {
    const pos = faixaCalma(q, r.posicao); ctx.fillStyle = q.corFundo; ctx.fillRect(0, 0, W, H);
    if (q.recorte && q.uniforme > 0.8) { // fundo liso: reposiciona a cena para abrir espaço real ao título
      const livre = H - (b.alto + SEGURA.y + 90), topo = pos === 'topo' ? SEGURA.y + b.alto + 70 : 150, area = Math.min(livre - 130, 1230), e = Math.min((W * 0.94) / q.recorte.width, area / q.recorte.height), w = q.recorte.width * e, h = q.recorte.height * e;
      ctx.drawImage(q.recorte, (W - w) / 2, topo + Math.max(0, (area - h) / 2), w, h);
    } else if (pos === 'topo' && assentar(ctx, q, SEGURA.y + b.alto + 60)) { /* fundo estendido */ } else {
      const des = pos === 'topo' ? 0.42 : 0.6; cobrir(ctx, q.img, 0, 0, W, H, { x: q.interesse.foco.x, y: des }, 1.06);
      const g = ctx.createLinearGradient(0, pos === 'topo' ? 0 : H, 0, pos === 'topo' ? H * 0.55 : H * 0.42); g.addColorStop(0, rgb(q.corFundo, 0.92)); g.addColorStop(0.55, rgb(q.corFundo, 0.55)); g.addColorStop(1, rgb(q.corFundo, 0)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    textoSeguro(ctx, b, SEGURA.x, yDe(pos, b.alto), r.cores, rel);
  },
  recorte(ctx, q, r, b, s, rel) {
    if (!q.recorte) return TRAT.dueto(ctx, q, r, b, s, rel);
    ctx.fillStyle = r.cores.fundo; ctx.fillRect(0, 0, W, H);
    const chao = H - 150, teto = SEGURA.y + b.alto + 70, ang = (s() - 0.5) * 0.12, e = Math.min((W * 0.9) / q.recorte.width, (chao - teto) / q.recorte.height), w = q.recorte.width * e, h = q.recorte.height * e, y = teto + (chao - teto - h) * 0.6;
    ctx.save(); ctx.beginPath(); ctx.rect(0, teto - 36, W, H); ctx.clip(); ctx.fillStyle = r.cores.acento; ctx.beginPath(); const cx = W * (0.35 + s() * 0.3), cy = y + h * 0.55; for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283 + s() * 0.5, R = Math.max(w, h) * (0.5 + s() * 0.16); ctx[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * R, cy + Math.sin(a) * R); } ctx.fill(); ctx.restore();
    escrever(ctx, b, SEGURA.x, SEGURA.y, r.cores.tinta);
    const sil = tela(w, h), x = sil.getContext('2d'); x.drawImage(q.recorte, 0, 0, w, h); x.globalCompositeOperation = 'source-in'; x.fillStyle = r.cores.escura || '#111'; x.fillRect(0, 0, w, h);
    ctx.save(); ctx.translate(W / 2, y + h / 2); ctx.rotate(ang); ctx.drawImage(sil, -w / 2 + 20, -h / 2 + 24); ctx.drawImage(q.recorte, -w / 2, -h / 2, w, h); ctx.restore();
    registrar(rel, b, SEGURA.x, SEGURA.y, contraste(deHex(r.cores.fundo), deHex(r.cores.tinta)));
  },
  'corte-diagonal'(ctx, q, r, b, s, rel) {
    const dir = s() > 0.5, base = SEGURA.y + b.alto + 120, inc = 110 + s() * 90; if (!assentar(ctx, q, base + inc + 50)) cobrir(ctx, q.img, 0, base, W, H - base, q.interesse.foco, 1);
    ctx.fillStyle = r.cores.fundo; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, dir ? base + inc : base); ctx.lineTo(0, dir ? base : base + inc); ctx.fill();
    ctx.fillStyle = r.cores.acento; ctx.beginPath(); ctx.moveTo(0, dir ? base : base + inc); ctx.lineTo(W, dir ? base + inc : base); ctx.lineTo(W, (dir ? base + inc : base) + 26); ctx.lineTo(0, (dir ? base : base + inc) + 26); ctx.fill();
    textoSeguro(ctx, b, SEGURA.x, SEGURA.y, r.cores, rel);
  },
  reticula(ctx, q, r, b, s, rel) {
    const papel = r.cores.fundo, tinta = r.cores.tinta, cena = tela(W, H), cc = cena.getContext('2d'); if (!assentar(cc, q, SEGURA.y + b.alto + 130)) cobrir(cc, q.img, 0, 0, W, H, { x: q.interesse.foco.x, y: q.interesse.foco.y - 0.06 }, 1.05); ctx.drawImage(meioTom(cena, W, H, tinta, papel, 12), 0, 0);
    const alto = SEGURA.y + b.alto + 60; ctx.fillStyle = papel; ctx.fillRect(0, 0, W, alto); ctx.fillStyle = tinta; ctx.fillRect(SEGURA.x, alto, W - 2 * SEGURA.x, 10); textoSeguro(ctx, b, SEGURA.x, SEGURA.y, r.cores, rel);
  },
  dueto(ctx, q, r, b, s, rel) {
    const c = tela(W, H); cobrir(c.getContext('2d', { willReadFrequently: true }), q.img, 0, 0, W, H, { x: q.interesse.foco.x, y: q.interesse.foco.y - 0.12 }, 1.18);
    const esc = r.cores.escura, cla = contraste(deHex(r.cores.fundo), deHex(esc)) > 2.2 ? r.cores.fundo : r.cores.clara; duasTintas(c, esc, cla); ctx.drawImage(c, 0, 0); grao(ctx, 0.09, s);
    textoSeguro(ctx, b, SEGURA.x, yDe(faixaCalma(q, 'auto'), b.alto), { ...r.cores, tinta: r.cores.clara }, rel);
  },
  tarja(ctx, q, r, b, s, rel) {
    cobrir(ctx, q.img, 0, 0, W, H, q.interesse.foco, 1.12); const cx = W / 2, cy = Math.min(SEGURA.y + SEGURA.h - b.alto / 2 - 60, Math.max(SEGURA.y + b.alto / 2 + 60, H * 0.47)), a = (s() - 0.5) * 0.09, w = W + 160, h = b.alto + 120;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(a); ctx.fillStyle = r.cores.acento; ctx.fillRect(-w / 2, -h / 2, w, h); const cor = contraste(deHex(r.cores.acento), deHex(r.cores.clara)) >= contraste(deHex(r.cores.acento), deHex(r.cores.escura)) ? r.cores.clara : r.cores.escura; escrever(ctx, b, -b.largo / 2, -b.alto / 2, cor); ctx.restore();
    registrar(rel, b, cx - b.largo / 2, cy - b.alto / 2, contraste(deHex(r.cores.acento), deHex(cor)));
  },
  lupa(ctx, q, r, b, s, rel) {
    const c = tela(W, H); cobrir(c.getContext('2d', { willReadFrequently: true }), q.img, 0, 0, W, H, { x: 0.5, y: 0.5 }, 1); duasTintas(c, r.cores.escura, hex(deHex(r.cores.escura).map((v, i) => Math.round(v * 0.62 + deHex(r.cores.clara)[i] * 0.38)))); ctx.drawImage(c, 0, 0);
    const pos = faixaCalma(q, r.posicao) === 'topo' ? 'topo' : 'base', R = Math.min(450, (SEGURA.h - b.alto - 20) / 2), cy = pos === 'topo' ? SEGURA.y + b.alto + 80 + R : SEGURA.y + SEGURA.h - b.alto - 80 - R, cx = W * (0.46 + s() * 0.1);
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.clip(); ctx.fillStyle = q.corFundo; ctx.fillRect(cx - R, cy - R, 2 * R, 2 * R); cobrir(ctx, q.img, cx - R, cy - R, 2 * R, 2 * R, pico(q.interesse), 1.9); ctx.restore();
    ctx.lineWidth = 26; ctx.strokeStyle = r.cores.clara; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke(); textoSeguro(ctx, b, SEGURA.x, yDe(pos, b.alto), r.cores, rel);
  },
  fatias(ctx, q, r, b, s, rel) {
    ctx.fillStyle = q.corFundo; ctx.fillRect(0, 0, W, H); const c = tela(W, H); cobrir(c.getContext('2d'), q.img, 0, 0, W, H, q.interesse.foco, 1.1);
    const fy = SEGURA.y + 330, fh = b.alto + 90, faixas = 9; let y = 0, k = 0; const passo = (H - fh) / faixas, src = H / faixas;
    for (let i = 0; i < faixas; i++) { if (!k && y + passo / 2 > fy) { k = y; y += fh; } const dx = (i % 2 ? 1 : -1) * (30 + s() * 105); ctx.drawImage(c, 0, i * src, W, src, dx, y, W, passo + 1); if (dx > 0) ctx.drawImage(c, 0, i * src, 1, src, 0, y, dx, passo + 1); else ctx.drawImage(c, W - 1, i * src, 1, src, W + dx, y, -dx, passo + 1); y += passo; }
    ctx.fillStyle = r.cores.fundo; ctx.fillRect(0, k, W, fh); textoSeguro(ctx, b, SEGURA.x, k + 45, r.cores, rel);
  },
  espelho(ctx, q, r, b, s, rel) {
    const meio = 1000; cobrir(ctx, q.img, 0, 0, W, meio, q.interesse.foco, 1); const c = tela(W, H - meio); const x = c.getContext('2d', { willReadFrequently: true }); x.translate(W, c.height); x.scale(-1, -1); cobrir(x, q.img, 0, 0, W, c.height, q.interesse.foco, 1.25); duasTintas(c, r.cores.escura, r.cores.acento); ctx.drawImage(c, 0, meio);
    textoSeguro(ctx, b, SEGURA.x, Math.min(SEGURA.y + SEGURA.h - b.alto, meio + 60), r.cores, rel);
  },
  intruso(ctx, q, r, b, s, rel) {
    if (!q.recorte) return TRAT.lupa(ctx, q, r, b, s, rel);
    ctx.fillStyle = q.uniforme > 0.7 ? q.corFundo : r.cores.fundo; ctx.fillRect(0, 0, W, H); const topo = SEGURA.y + b.alto + 70, col = 3, alt = H - topo - 60, prop = q.recorte.height / q.recorte.width, lin = Math.max(2, Math.min(5, Math.round(alt / ((W / col) * Math.min(1.7, prop))))), cw = (W - 80) / col, ch = alt / lin, alvo = Math.floor(s() * col) + col * Math.min(lin - 1, 1), e = Math.min((cw * 0.84) / q.recorte.width, (ch * 0.88) / q.recorte.height), w = q.recorte.width * e, h = q.recorte.height * e;
    const mono = tela(w, h), mx = mono.getContext('2d', { willReadFrequently: true }); mx.drawImage(q.recorte, 0, 0, w, h); const E = deHex(r.cores.escura), C = deHex(r.cores.clara), bg = deHex(q.corFundo), esc = luminancia(bg) < 0.2; porPixel(mono, (a, i) => { const l = (0.299 * a[i] + 0.587 * a[i + 1] + 0.114 * a[i + 2]) / 255; for (let k = 0; k < 3; k++) a[i + k] = esc ? bg[k] + (C[k] - bg[k]) * (0.12 + l * 0.3) : bg[k] + (E[k] - bg[k]) * (0.2 + (1 - l) * 0.35); });
    for (let i = 0; i < col * lin; i++) { const x = 40 + (i % col) * cw + cw / 2, y = topo + ((i / col) | 0) * ch + ch / 2; ctx.save(); ctx.translate(x, y); if (i === alvo) { ctx.rotate(0.32); ctx.scale(1.12, 1.12); ctx.drawImage(q.recorte, -w / 2, -h / 2, w, h); } else ctx.drawImage(mono, -w / 2, -h / 2); ctx.restore(); }
    textoSeguro(ctx, b, SEGURA.x, SEGURA.y, r.cores, rel);
  },
};
const CAIXA = { respiro: [1, 560], recorte: [1, 640], 'corte-diagonal': [1, 640], reticula: [1, 620], dueto: [1, 600], tarja: [0.96, 460], lupa: [1, 430], fatias: [1, 380], espelho: [1, 420], intruso: [1, 440] };

/** Desenha e devolve o laudo de legibilidade medido na arte pronta. */
export async function desenhar(canvas, receita, quadro) {
  canvas.width = W; canvas.height = H; const ctx = canvas.getContext('2d', { willReadFrequently: true }), rel = {}; ctx.imageSmoothingQuality = 'high';
  rel.fonteCarregada = await carregarFonte(receita.fonte);
  const [lw, lh] = CAIXA[receita.tratamento] || [1, 560], b = compor(ctx, receita.texto.trim() || ' ', receita.fonte, SEGURA.w * lw * Math.min(1, receita.escala), lh * receita.escala, 430 * receita.escala);
  TRAT[receita.tratamento](ctx, quadro, receita, b, sorteador(receita.semente), rel);
  // Na grade do celular a capa tem cerca de 120 px de largura: a letra vira px/9.
  rel.legivel = rel.contraste >= 4.5 && rel.px >= 108; rel.avisos = [];
  if (rel.contraste < 4.5) rel.avisos.push(`Contraste ${rel.contraste}:1. Troque as cores ou o tratamento.`);
  if (rel.px < 108) rel.avisos.push('A letra some na grade do perfil. Encurte o texto.');
  if (!rel.dentro) rel.avisos.push('O texto passa da área segura.');
  if (!rel.fonteCarregada) rel.avisos.push('A fonte desta direção não carregou (sem internet?). Usei uma fonte do aparelho.');
  return rel;
}
export function guiaSegura(canvas) { const c = canvas.getContext('2d'); c.save(); c.setLineDash([18, 14]); c.lineWidth = 5; c.strokeStyle = '#00d0ff'; c.strokeRect(SEGURA.x, SEGURA.y, SEGURA.w, SEGURA.h); c.strokeStyle = '#ff4fd8'; c.strokeRect(3, 240, W - 6, 1440); c.restore(); }
export const exportar = (canvas, tipo = 'png') => new Promise((ok, ruim) => canvas.toBlob((b) => (b ? ok(b) : ruim(new Error('Não consegui gerar a imagem.'))), tipo === 'jpg' ? 'image/jpeg' : 'image/png', 0.93));
