// Motor da animação. Tudo é função do tempo: o mesmo quadro sai igual na prévia e no vídeo exportado.
import { abrigo, desenharGuarda, desenharMolhado, desenharChuva } from './clima.js';
import { CORES, EXPRESSOES, poseDe, misturar, animar, desenhar, CAIXA } from '../characters/coisinho.js';
import { CENARIOS } from './cenarios.js';
import { desenharBoneco } from './bonecos.js';
import { desenharPessoa, posePessoa } from '../characters/gente.js';
import { desenharConversa } from './conversa.js';
import { estilizar } from './estilos.js';
export const FORMATOS = { vertical: { nome: 'Vertical 9:16', w: 1080, h: 1920 }, quadrado: { nome: 'Quadrado 1:1', w: 1080, h: 1080 }, deitado: { nome: 'Deitado 16:9', w: 1920, h: 1080 } };
export const TRANSICOES = { corte: 'Corte seco', tinta: 'Pincelada laranja', iris: 'Círculo que fecha', deslize: 'Empurrão lateral' };
export const CAMERAS = { parada: 'Parada', aproxima: 'Aproximando', afasta: 'Afastando' };
export const RITMOS = { suave: 'Suave', elastico: 'Elástico', reto: 'Constante', seco: 'Salto' };
const id = () => Math.random().toString(36).slice(2, 9), lim = (v) => Math.max(0, Math.min(1, v)), mix = (a, b, k) => a + (b - a) * k;
export const curva = (k, tipo) => (k <= 0 ? 0 : k >= 1 ? 1 : tipo === 'reto' ? k : tipo === 'seco' ? 0 : tipo === 'elastico' ? 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2 : k * k * (3 - 2 * k));

export const novoElemento = (tipo, o = {}) => ({ id: id(), tipo, x: 0.5, y: tipo === 'texto' ? 0.16 : 0.86, escala: tipo === 'coisinho' ? 0.62 : 1, giro: 0, espelho: false, entrada: 'pulo', chaves: [], ...(tipo === 'coisinho' ? { expressao: 'curioso', fala: true } : {}), ...(tipo === 'texto' ? { texto: 'Escreva aqui', estilo: 'grito' } : {}), ...(tipo === 'boneco' ? { mov: 'parado', fala: true } : {}), ...(tipo === 'pessoa' ? { expressao: 'curioso', fala: true, mov: 'parado', estilo: 'desenho', vira: 0 } : {}), ...(tipo === 'conversa' ? { texto: 'Ana: chegou bem?\neu: cheguei\nAna: então por que seu nome tá na lista?', y: 0.64, escala: 0.8, entrada: 'baixo' } : {}), ...(tipo === 'modelo' ? { estilo: 'original', anim: 0, vira: 0, roda: 0 } : {}), ...o });
export const novaCena = (o = {}) => ({ id: id(), dur: 3, cenario: 'marca', transicao: 'corte', som: '', legenda: '', elementos: [novoElemento('coisinho')], ...o });
export const novoFilme = (nome = 'Animação sem nome') => ({ nome, formato: 'vertical', fps: 30, cenas: [novaCena()], audio: null, volume: 1, legendas: true, destaque: true });
export const duracao = (f) => f.cenas.reduce((s, c) => s + c.dur, 0);
export const inicioDe = (f, i) => f.cenas.slice(0, i).reduce((s, c) => s + c.dur, 0);
export function cenaEm(f, t) { let a = 0; for (let i = 0; i < f.cenas.length; i++) { if (t < a + f.cenas[i].dur || i === f.cenas.length - 1) return { i, t: t - a }; a += f.cenas[i].dur; } return { i: 0, t: 0 }; }

/** Valores do elemento no instante t: base, depois as chaves em ordem. */
export function estado(el, t) {
  const base = { t: 0, x: el.x, y: el.y, escala: el.escala, giro: el.giro, expressao: el.expressao, ritmo: 'suave' }, ks = [base, ...[...el.chaves].sort((a, b) => a.t - b.t).map((k) => ({ ...base, ...k }))];
  let i = 0; while (i < ks.length - 1 && t >= ks[i + 1].t) i++;
  const a = ks[i], b = ks[i + 1], r = { ...a, anterior: ks[i - 1]?.expressao ?? a.expressao, troca: i ? lim((t - a.t) / 0.28) : 1 };
  if (b) { const k = curva((t - a.t) / Math.max(0.001, b.t - a.t), b.ritmo); for (const c of ['x', 'y', 'escala', 'giro']) r[c] = mix(a[c], b[c], k); }
  return r;
}
/** Valores da ficha que mudam durante a cena: [de, para, começo, fim] em segundos. */
export const fichaEm = (g, t) => { for (const k of ['verde', 'escorre']) if (Array.isArray(g[k])) { const [a, b, i, f] = g[k]; g[k] = mix(a, b, curva((t - i) / Math.max(0.001, f - i), 'suave')); } return g; };
function entrar(tipo, t, dur) { const k = lim(t / 0.42), s = curva(k, 'elastico'); const sai = lim((dur - t) / 0.01); if (!sai) return { a: 0 }; return { pulo: { e: Math.max(0.01, s) }, baixo: { y: (1 - s) * 1500 }, esquerda: { x: -(1 - s) * 1500 }, direita: { x: (1 - s) * 1500 }, nada: {} }[tipo] || {}; }

function quebrar(c, txt, max) { const L = []; for (const par of txt.split('\n')) { let l = ''; for (const p of par.split(/\s+/)) { const n = l ? `${l} ${p}` : p; if (l && c.measureText(n).width > max) { L.push(l); l = p; } else l = n; } L.push(l); } return L; }
export const FONTE = 'Nunito'; // arredondada e encorpada, próxima do letreiro oficial; o letreiro em si é sempre a arte original
function letreiro(c, txt, tam, max, { cor = CORES.pele, borda = CORES.tinta, fundo = null, italico = true, forte = null } = {}) {
  c.font = `${italico ? 'italic ' : ''}900 ${tam}px ${FONTE}, "Arial Rounded MT Bold", system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  let L = quebrar(c, txt, max); const larga = Math.max(...L.map((l) => c.measureText(l).width)); if (larga > max) { tam *= max / larga; c.font = c.font.replace(/\d+(\.\d+)?px/, `${tam}px`); L = quebrar(c, txt, max); }
  const lh = tam * 1.06, y0 = -((L.length - 1) * lh) / 2;
  if (fundo) { const w = Math.max(...L.map((l) => c.measureText(l).width)) + tam * 1.1, h = L.length * lh + tam * 0.62; const p = new Path2D(`M${-w / 2} ${-h / 2 + 8}L${w / 2 - 10} ${-h / 2 - 6}L${w / 2 + 14} ${h / 2 - 12}L${-w / 2 + 12} ${h / 2 + 6}Z`); c.lineWidth = 22; c.strokeStyle = CORES.tinta; c.stroke(p); c.fillStyle = fundo; c.fill(p); }
  if (borda) { c.strokeStyle = borda; c.lineWidth = tam * 0.34; L.forEach((l, i) => c.strokeText(l, 0, y0 + i * lh)); }
  c.fillStyle = cor; L.forEach((l, i) => { c.fillText(l, 0, y0 + i * lh); const at = forte ? ` ${l} `.indexOf(` ${forte} `) : -1; if (at >= 0) { const antes = l.slice(0, at); c.textAlign = 'left'; c.fillStyle = CORES.amarelo; c.fillText(forte, -c.measureText(l).width / 2 + c.measureText(antes).width, y0 + i * lh); c.textAlign = 'center'; c.fillStyle = cor; forte = null; } }); return L.length * lh;
}
export const ESTILOS = { grito: 'Letreiro COISMO', faixa: 'Faixa amarela', balao: 'Balão de fala', limpo: 'Texto simples' };
function texto(c, el, W) {
  if (el.estilo === 'faixa') letreiro(c, el.texto, 82, W * 0.78, { cor: CORES.tinta, borda: null, fundo: CORES.amarelo, italico: false });
  else if (el.estilo === 'balao') { c.font = `800 62px ${FONTE}, system-ui`; const L = quebrar(c, el.texto, W * 0.6), w = Math.max(...L.map((l) => c.measureText(l).width)) / 2 + 74, h = L.length * 36 + 56, p = new Path2D(`M${-w + 60} ${-h}H${w - 60}Q${w} ${-h} ${w} ${-h + 60}V${h - 60}Q${w} ${h} ${w - 60} ${h}H${-w + 190}L${-w + 60} ${h + 92}L${-w + 92} ${h}Q${-w} ${h} ${-w} ${h - 60}V${-h + 60}Q${-w} ${-h} ${-w + 60} ${-h}Z`); c.lineJoin = 'round'; c.lineWidth = 34; c.strokeStyle = CORES.tinta; c.stroke(p); c.fillStyle = CORES.pele; c.fill(p); letreiro(c, el.texto, 62, W * 0.6, { cor: CORES.tinta, borda: null, italico: false }); }
  else letreiro(c, el.texto, el.estilo === 'limpo' ? 70 : 128, W * 0.86, el.estilo === 'limpo' ? { cor: CORES.pele, borda: CORES.tinta, italico: false } : {});
}
/** Coisinho com volume de boneco: o desenho é o mesmo, só a luz muda. Estudo, não substitui o traço oficial. */
const MARGEM = 90, ESC = 0.62; let folha;
function comVolume(c, pose, t) {
  folha ??= document.createElement('canvas'); const w = Math.round((CAIXA.w + MARGEM * 2) * ESC), h = Math.round((CAIXA.h + MARGEM * 2) * ESC); if (folha.width !== w) { folha.width = w; folha.height = h; }
  const x = folha.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); x.setTransform(ESC, 0, 0, ESC, (MARGEM - CAIXA.x) * ESC, (MARGEM - CAIXA.y) * ESC); desenhar(x, pose, { t, efeitos: false });
  c.drawImage(estilizar(folha, 'volume', w, h), CAIXA.x - MARGEM, CAIXA.y - MARGEM, w / ESC, h / ESC);
}
function desenharCena(c, f, i, t, r) {
  const { w: W, h: H } = FORMATOS[f.formato], cena = f.cenas[i], tg = inicioDe(f, i) + t; if (!cena) return; c.save();
  if (cena.camera === 'aproxima' || cena.camera === 'afasta') { const q = lim(t / cena.dur), z = 1 + 0.07 * (cena.camera === 'aproxima' ? q : 1 - q); c.translate(W / 2, H * 0.6); c.scale(z, z); c.translate(-W / 2, -H * 0.6); }
  c.save(); const clipe = cena.clipe && r.clipe?.(cena.clipe, t + (cena.clipeIni || 0)), foto = !clipe && cena.fundo && r.imagem(cena.fundo), img = clipe || (foto && { img: foto, w: foto.width, h: foto.height });
  if (img) { const e = Math.max(W / img.w, H / img.h), w = img.w * e, h = img.h * e, k = Math.min(1, 1280 / Math.max(w, h)); c.drawImage(cena.filtro && cena.filtro !== 'original' ? estilizar(img.img, cena.filtro, w * k, h * k) : img.img, (W - w) / 2, (H - h) / 2, w, h); }
  else { const e = Math.max(H / 1920, W / 2400), dx = (W - 1080 * e) / 2, dy = Math.min(0, (H - 1920 * e) * 0.62); c.translate(dx, dy); c.scale(e, e); (CENARIOS[cena.cenario] || CENARIOS.marca).desenhar(c, tg, { t, dur: cena.dur, sala: cena.sala }); }
  c.restore();
  const U = Math.min(W, H) / 1080;
  const abrigos = [];
  for (const el of cena.elementos) {
    const s = estado(el, t), en = entrar(el.entrada, t, cena.dur + 1); if (en.a === 0) continue; const fala = el.fala ? r.volume(tg) : 0;
    if (el.tipo === 'pessoa' && el.mov === 'guardachuva') abrigos.push(abrigo(el, s, W, H, s.escala * U));
    c.save(); c.translate(s.x * W + (en.x || 0), s.y * H + (en.y || 0)); c.rotate((s.giro * Math.PI) / 180); const e = s.escala * U * (en.e ?? 1); c.scale(e * (el.espelho ? -1 : 1), e);
    if (el.tipo === 'coisinho') { const p = misturar(poseDe(s.anterior), poseDe(s.expressao), curva(s.troca, 'elastico')); c.translate(-(CAIXA.x + CAIXA.w / 2), -1395); const vivo = animar(p, { t: tg, fala: el.fala && r.temAudio ? fala : null, expressao: s.expressao, semente: el.id.charCodeAt(0) % 9 }); if (el.estilo === 'volume') comVolume(c, vivo, tg); else desenhar(c, vivo, { t: tg }); }
    else if (el.tipo === 'texto') { if (el.espelho) c.scale(-1, 1); texto(c, el, W / U); }
    else if (el.tipo === 'imagem') { const m = r.imagem(el.rec); if (m) { const k = 620 / Math.max(m.width, m.height); c.drawImage(m, (-m.width * k) / 2, -m.height * k, m.width * k, m.height * k); } }
    else if (el.tipo === 'boneco') { const b = r.boneco(el.boneco); if (b) { const k = 900 / (b.altura || 900); c.scale(k, k); desenharBoneco(c, b, r.imagem, { t: tg, fala, mov: el.mov }); } }
    else if (el.tipo === 'pessoa') { const g0 = r.pessoa?.(el.pessoa), g = g0 && (el.fone !== undefined || el.ficha) ? fichaEm({ ...g0, ...(el.fone !== undefined ? { fone: el.fone } : {}), ...el.ficha }, t) : g0; if (g) { if (el.mov === 'guardachuva') desenharGuarda(c, el, tg); const o = posePessoa(s.expressao, { t: tg, fala: el.fala && r.temAudio ? fala : null, mov: el.mov, anterior: s.anterior, troca: s.troca, semente: el.id.charCodeAt(0) % 9 }); const bl = el.estilo && el.estilo !== 'desenho' && r.bloco?.(g, o, { estilo: el.estilo, vira: el.vira || 0 }); if (bl) c.drawImage(bl, -500, -1130, 1000, 1200); else desenharPessoa(c, g, o, { mov: el.mov }); if (el.molhado) desenharMolhado(c, el, tg); } }
    else if (el.tipo === 'conversa') { if (el.espelho) c.scale(-1, 1); desenharConversa(c, el, t, cena.dur, FONTE); }
    else if (el.tipo === 'modelo') { const m = r.modelo?.(el.modelo, { t: tg, estilo: el.estilo, anim: el.anim, vira: el.vira, roda: el.roda }); if (m) c.drawImage(m, -500, -1130, 1000, 1200); }
    c.restore();
  }
  const frente = !img && CENARIOS[cena.cenario]?.frente; if (frente) { const e = Math.max(H / 1920, W / 2400); c.save(); c.translate((W - 1080 * e) / 2, Math.min(0, (H - 1920 * e) * 0.62)); c.scale(e, e); frente(c, tg, { t, dur: cena.dur, sala: cena.sala }); c.restore(); }
  desenharChuva(c, cena.clima, tg, t, W, H, abrigos);
  c.restore(); const embaixo = f.posLegenda ? f.posLegenda === 'baixo' : !!cena.clipe || !!cena.fundo || cena.elementos.some((e) => e.tipo === 'conversa');
  const leg = f.legendas && legendaEm(f, cena, i, t, tg); if (leg) { c.save(); c.translate(W / 2, H * (typeof f.posLegenda === 'number' ? f.posLegenda : f.formato === 'vertical' ? (embaixo ? 0.735 : 0.27) : embaixo ? 0.9 : 0.1)); c.scale(U, U); letreiro(c, leg, 66, (W / U) * 0.84, { cor: '#fff', italico: false, forte: f.destaque ? palavraForte(leg) : null }); c.restore(); }
}
/** Palavra que ganha o amarelo: número primeiro, senão a mais longa com peso. */
export function palavraForte(l) { const p = l.split(' '), n = p.findIndex((x) => /\d/.test(x)); if (n >= 0) return p[n - 1] === 'R$' ? `R$ ${p[n]}` : p[n]; const m = p.filter((x) => x.replace(/[^\p{L}]/gu, '').length >= 5 && !/^(porque|quando|depois|antes|sobre|muito|muita|também|ainda|então|aquel\w+|estava|você|alguma?|nenhuma?)[.,!?…]*$/i.test(x)); return m.sort((a, b) => b.length - a.length)[0] || null; }
/** Legenda em blocos curtos: usa os tempos da transcrição quando existem; senão divide a fala pela duração da cena. */
export function legendaEm(f, cena, i, t, tg) {
  const falas = f.falas?.length ? f.falas : null;
  if (falas) { const s = falas.find((x) => tg >= x.ini && tg < x.fim); return s ? bloco(s.texto, (tg - s.ini) / Math.max(0.2, s.fim - s.ini)) : ''; }
  return cena.legenda ? bloco(cena.legenda, t / cena.dur) : '';
}
const bloco = (txt, k) => { const p = txt.trim().split(/\s+/), g = []; for (let i = 0; i < p.length; i += 5) g.push(p.slice(i, i + 5).join(' ')); if (g.length > 1 && g.at(-1).split(' ').length === 1) g.splice(-2, 2, `${g.at(-2)} ${g.at(-1)}`); const tot = g.reduce((s, x) => s + x.length, 0); let a = 0; for (const x of g) { a += x.length / tot; if (k < a) return x; } return g.at(-1); };

const DT = 0.5;
export function desenharFilme(c, f, t, r) {
  const { w: W, h: H } = FORMATOS[f.formato], { i, t: tc } = cenaEm(f, t), prox = f.cenas[i + 1], falta = f.cenas[i].dur - tc, entra = i && f.cenas[i].transicao !== 'corte' && tc < DT / 2, sai = prox && prox.transicao !== 'corte' && falta < DT / 2;
  const tipo = sai ? prox.transicao : entra ? f.cenas[i].transicao : 'corte', k = sai ? 0.5 - falta / DT : entra ? 0.5 + tc / DT : 0;
  if (tipo === 'deslize') { const s = curva(k, 'suave') * W, A = sai ? i : i - 1, B = A + 1; c.save(); c.translate(-s, 0); c.beginPath(); c.rect(0, 0, W, H); c.clip(); desenharCena(c, f, A, sai ? tc : f.cenas[A].dur - 0.001, r); c.restore(); c.save(); c.translate(W - s, 0); c.beginPath(); c.rect(0, 0, W, H); c.clip(); desenharCena(c, f, B, sai ? 0 : tc, r); c.restore(); return; }
  c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip(); desenharCena(c, f, i, tc, r);
  if (tipo === 'tinta') { const D = W + H, x = mix(-D * 1.15, D * 1.15, k); c.translate(W / 2 + x, H / 2); c.rotate(-0.28); c.fillStyle = CORES.laranja; c.beginPath(); c.moveTo(-D * 0.62, -D); for (let y = -D; y <= D; y += 90) c.lineTo(-D * 0.62 + ((y / 90) % 2 ? 70 : -30), y); for (let y = D; y >= -D; y -= 90) c.lineTo(D * 0.62 + ((y / 90) % 2 ? -60 : 50), y); c.fill(); }
  if (tipo === 'iris') { const R = Math.hypot(W, H) / 2, ra = R * Math.abs(1 - 2 * k); c.fillStyle = CORES.tinta; c.beginPath(); c.rect(0, 0, W, H); c.moveTo(W / 2 + ra, H / 2); c.arc(W / 2, H / 2, ra, 0, Math.PI * 2, true); c.fill('evenodd'); }
  c.restore();
}
