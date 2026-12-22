// Leitura do vídeo no navegador, sem envio: amostra quadros, mede e guarda os melhores candidatos a capa.
import { mudanca, medir, interesse, paleta, estiloMedido, mascara } from './visao.js';

const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const esperar = (el, ev, ms) => new Promise((ok, ruim) => {
  const t = setTimeout(() => fim(ruim, new Error('O vídeo demorou demais para responder.')), ms);
  const a = () => fim(ok), b = () => fim(ruim, new Error('Este arquivo não abre neste navegador. Exporte em MP4 (H.264) e tente de novo.'));
  function fim(f, v) { clearTimeout(t); el.removeEventListener(ev, a); el.removeEventListener('error', b); f(v); }
  el.addEventListener(ev, a); el.addEventListener('error', b);
});

export async function abrirVideo(arquivo) {
  const v = document.createElement('video');
  v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = URL.createObjectURL(arquivo);
  const pronto = esperar(v, 'loadeddata', 20000); v.load(); await pronto;
  if (!Number.isFinite(v.duration)) { const p = esperar(v, 'durationchange', 8000).catch(() => {}); v.currentTime = 1e7; await p; }
  if (!v.videoWidth) throw new Error('O arquivo não tem imagem. Escolha um vídeo.');
  return v;
}
async function irPara(v, t) {
  t = Math.min(Math.max(0, t), Math.max(0, v.duration - 0.05));
  if (Math.abs(v.currentTime - t) < 0.001 && v.readyState >= 2) return;
  const p = esperar(v, 'seeked', 8000); v.currentTime = t; await p;
}
function ler(v, w) { const h = Math.round((w * v.videoHeight) / v.videoWidth), c = tela(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(v, 0, 0, w, h); return { data: x.getImageData(0, 0, w, h).data, w, h }; }
const jpeg = (c, q) => new Promise((ok) => c.toBlob(ok, 'image/jpeg', q));

export async function lerQuadros(v, aviso = () => {}) {
  const passo = Math.max(0.5, v.duration / 80), amostras = []; let ant = null;
  for (let t = 0.05; t < v.duration - 0.02; t += passo) {
    await irPara(v, t);
    const im = ler(v, 72); amostras.push({ t, im, mudanca: ant ? mudanca(ant, im) : 0, ...medir(im) }); ant = im;
    aviso(t / v.duration);
  }
  if (!amostras.length) throw new Error('Não consegui ler nenhum quadro do vídeo.');
  const pal = paleta(amostras.filter((_, i) => i % Math.ceil(amostras.length / 14) === 0).map((a) => a.im)), cortes = amostras.filter((a) => a.mudanca > 0.09).map((a) => a.t);
  const cenas = [[]]; for (const a of amostras) { if (a.mudanca > 0.09 && cenas.at(-1).length) cenas.push([]); cenas.at(-1).push(a); }
  const nitMax = Math.max(...amostras.map((a) => a.nitidez), 1e-9);
  const nota = (a) => { const s = interesse(a.im); return 0.35 * Math.sqrt(a.nitidez / nitMax) + 0.3 * Math.min(1, a.contraste / 0.3) + 0.35 * s.concentracao - (a.brilho < 0.03 || a.brilho > 0.97 ? 0.6 : 0) - (a.mudanca > 0.09 ? 0.08 : 0); };
  const cand = cenas.map((c) => c.map((a) => ({ a, n: nota(a) })).sort((x, y) => y.n - x.n)[0]).sort((x, y) => y.n - x.n);
  const extra = amostras.map((a) => ({ a, n: nota(a) })).sort((x, y) => y.n - x.n), escolhidos = [];
  for (const c of [...cand, ...extra]) { if (escolhidos.length >= 8) break; if (escolhidos.every((e) => mudanca(e.a.im, c.a.im) > 0.02 && Math.abs(e.a.t - c.a.t) > 0.4)) escolhidos.push(c); }
  if (!escolhidos.length) escolhidos.push(extra[0]);
  const quadros = [];
  for (const { a, n } of escolhidos) {
    await irPara(v, a.t);
    const esc = Math.min(1, 1080 / v.videoWidth), c = tela(Math.round(v.videoWidth * esc), Math.round(v.videoHeight * esc)); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
    const im = ler(v, 180), m = mascara(im);
    quadros.push({ t: a.t, nota: +n.toFixed(3), blob: await jpeg(c, 0.9), foco: interesse(im).foco, recortavel: !!m && !m.tocaBorda, area: m?.area || 0 });
  }
  // Tira de filme: 12 quadros pequenos, na ordem
  const fita = []; for (let i = 0; i < 12; i++) { const a = amostras[Math.min(amostras.length - 1, Math.floor(((i + 0.5) / 12) * amostras.length))], c = tela(a.im.w, a.im.h); c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(a.im.data), a.im.w, a.im.h), 0, 0); fita.push(c.toDataURL('image/jpeg', 0.72)); }
  const serie = amostras.map((a) => ({ t: +a.t.toFixed(2), mudanca: +a.mudanca.toFixed(4) }));
  return { quadros, fita, serie, paleta: pal, cortes, estilo: estiloMedido(amostras, pal), movimentoMedio: serie.reduce((s, x) => s + x.mudanca, 0) / serie.length, brilho: amostras.reduce((s, a) => s + a.brilho, 0) / amostras.length };
}

/** Extrai o áudio em 16 kHz mono e mede o volume. Vídeo mudo devolve null. */
export async function lerAudio(arquivo) {
  const AC = window.AudioContext || window.webkitAudioContext, ac = new AC(); let buf;
  try { buf = await ac.decodeAudioData(await arquivo.arrayBuffer()); } catch { return null; } finally { ac.close?.(); }
  if (!buf.duration) return null;
  const off = new OfflineAudioContext(1, Math.ceil(buf.duration * 16000), 16000), f = off.createBufferSource(); f.buffer = buf; f.connect(off.destination); f.start();
  const pcm = (await off.startRendering()).getChannelData(0), volume = [];
  for (let s = 0; s < pcm.length; s += 8000) { let e = 0; const fim = Math.min(pcm.length, s + 8000); for (let i = s; i < fim; i++) e += pcm[i] * pcm[i]; volume.push({ t: s / 16000, rms: Math.sqrt(e / (fim - s)) }); }
  return { pcm, volume, mudo: Math.max(...volume.map((x) => x.rms)) < 0.004 };
}
export async function pixelsDe(blob, lado = 224) { const b = await createImageBitmap(blob), c = tela(Math.round(lado * Math.min(1, b.width / b.height)), Math.round(lado * Math.min(1, b.height / b.width))); const x = c.getContext('2d'); x.drawImage(b, 0, 0, c.width, c.height); const d = x.getImageData(0, 0, c.width, c.height); b.close(); return { dados: d.data.buffer, largura: d.width, altura: d.height }; }
/** Aceita uma imagem sua (inclusive arte gerada com os prompts) como base de capa. */
export async function quadroDeImagem(arquivo) {
  let b; try { b = await createImageBitmap(arquivo); } catch { throw new Error('Não consegui abrir a imagem. Use PNG, JPG ou WebP.'); }
  const esc = Math.min(1, 1440 / b.width), c = tela(Math.round(b.width * esc), Math.round(b.height * esc)); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); b.close();
  const p = tela(180, Math.round((180 * c.height) / c.width)), x = p.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0, p.width, p.height);
  const im = { data: x.getImageData(0, 0, p.width, p.height).data, w: p.width, h: p.height }, m = mascara(im);
  return { quadro: { t: 0, nota: 1, blob: await jpeg(c, 0.92), foco: interesse(im).foco, recortavel: !!m && !m.tocaBorda, area: m?.area || 0, enviado: true }, paleta: paleta([im]) };
}
