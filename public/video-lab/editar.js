// Edição de vídeo sem servidor: cortar, reenquadrar, queimar legenda, extrair áudio, miniatura e GIF.
import { mb, capacidade } from './gravar.js';
import { CORES } from '../characters/coisinho.js';
import { FONTE } from '../animation/cena.js';
import { estilizar } from '../animation/estilos.js';
export async function informar(arquivo) { const m = await mb(), i = new m.Input({ formats: m.ALL_FORMATS, source: new m.BlobSource(arquivo) }), v = await i.getPrimaryVideoTrack(), a = await i.getPrimaryAudioTrack(); const r = { duracao: await i.computeDuration(), video: v ? { largura: v.displayWidth, altura: v.displayHeight, codec: v.codec, abre: await v.canDecode() } : null, audio: a ? { codec: a.codec, abre: await a.canDecode() } : null }; i.dispose?.(); return r; }
export const QUADROS = { original: { nome: 'Manter o original' }, vertical: { nome: 'Vertical 1080 × 1920', w: 1080, h: 1920 }, quadrado: { nome: 'Quadrado 1080 × 1080', w: 1080, h: 1080 }, deitado: { nome: 'Deitado 1920 × 1080', w: 1920, h: 1080 } };
const pares = (n) => Math.round(n / 2) * 2;
function legenda(c, W, H, falas, t) {
  const s = falas.find((x) => t >= x.ini && t < x.fim); if (!s) return; const p = s.texto.trim().split(/\s+/), n = Math.ceil(p.length / 4), k = Math.min(n - 1, Math.floor(((t - s.ini) / Math.max(0.2, s.fim - s.ini)) * n)), txt = p.slice(k * 4, k * 4 + 4).join(' ');
  let tam = Math.min(W, H) * 0.068; c.font = `900 ${tam}px ${FONTE}, system-ui`; const l = c.measureText(txt).width; if (l > W * 0.86) { tam *= (W * 0.86) / l; c.font = `900 ${tam}px ${FONTE}, system-ui`; } c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = tam * 0.3; c.strokeStyle = CORES.tinta; c.strokeText(txt, W / 2, H * 0.74); c.fillStyle = '#fff'; c.fillText(txt, W / 2, H * 0.74);
}
export async function processar(arquivo, { ini = 0, fim = null, quadro = 'original', encaixe = 'contain', falas = null, estilo = 'original', mudo = false, soAudio = false }, aviso = () => {}, sinal) {
  const m = await mb(), entrada = new m.Input({ formats: m.ALL_FORMATS, source: new m.BlobSource(arquivo) }), v = await entrada.getPrimaryVideoTrack();
  if (!soAudio && !v) throw new Error('Este arquivo não tem imagem. Use "Extrair áudio".'); let ext = 'm4a', tipo = 'audio/mp4', video = { discard: true }, codA = 'aac', aviso2;
  if (!soAudio) {
    if (!(await v.canDecode())) throw new Error(`O navegador não abre vídeo ${v.codec || 'neste formato'}. Exporte em MP4 H.264 e tente de novo.`);
    const q = QUADROS[quadro], W = pares(q.w || v.displayWidth), H = pares(q.h || v.displayHeight), cap = await capacidade(W, H); if (!cap.pode) throw new Error(cap.motivo); ({ ext, tipo } = cap); aviso2 = cap.aviso; if (ext !== 'mp4') codA = 'opus';
    video = { codec: cap.codec, bitrate: Math.round(Math.min(12e6, W * H * 30 * 0.13)), forceTranscode: true, processedWidth: W, processedHeight: H };
    const tela = document.createElement('canvas'); tela.width = W; tela.height = H; const c = tela.getContext('2d', { alpha: false }), base = document.createElement('canvas'), bc = base.getContext('2d', { alpha: false });
    video.process = (s) => { const e = (encaixe === 'cover' ? Math.max : Math.min)(W / s.displayWidth, H / s.displayHeight), w = s.displayWidth * e, h = s.displayHeight * e; c.fillStyle = CORES.azul; c.fillRect(0, 0, W, H); if (estilo === 'original') s.draw(c, (W - w) / 2, (H - h) / 2, w, h); else { const k = Math.min(1, 1280 / Math.max(s.displayWidth, s.displayHeight)), fw = Math.round(s.displayWidth * k), fh = Math.round(s.displayHeight * k); if (base.width !== fw || base.height !== fh) { base.width = fw; base.height = fh; } s.draw(bc, 0, 0, fw, fh); c.drawImage(estilizar(base, estilo, fw, fh), (W - w) / 2, (H - h) / 2, w, h); } if (falas) legenda(c, W, H, falas, s.timestamp + ini); return tela; };
  }
  const saida = new m.Output({ format: ext === 'webm' ? new m.WebMOutputFormat() : new m.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new m.BufferTarget() });
  const conv = await m.Conversion.init({ input: entrada, output: saida, trim: { start: ini, ...(fim ? { end: fim } : {}) }, video, audio: mudo ? { discard: true } : { codec: codA, bitrate: 160e3 } });
  if (!conv.isValid) throw new Error('Este arquivo não pode ser convertido aqui: ' + (conv.discardedTracks.map((d) => d.reason).join(', ') || 'formato sem suporte') + '.');
  conv.onProgress = aviso; sinal?.addEventListener('abort', () => conv.cancel()); await conv.execute(); if (sinal?.aborted) throw new Error('Cancelado.');
  return { blob: new Blob([saida.target.buffer], { type: tipo }), ext, aviso: aviso2 };
}
export async function gif(v, { ini, fim, largura = 480 }, aviso = () => {}) {
  const { GIFEncoder, quantize, applyPalette } = await import('../lib/gifenc.esm.js'), g = GIFEncoder(), w = largura, h = Math.round((w * v.videoHeight) / v.videoWidth), t = document.createElement('canvas'); t.width = w; t.height = h; const c = t.getContext('2d', { willReadFrequently: true }), fps = 10, n = Math.min(120, Math.max(1, Math.round((fim - ini) * fps)));
  for (let i = 0; i < n; i++) { await new Promise((ok) => { v.addEventListener('seeked', ok, { once: true }); v.currentTime = ini + i / fps + 0.001; setTimeout(ok, 4000); }); c.drawImage(v, 0, 0, w, h); const { data } = c.getImageData(0, 0, w, h), p = quantize(data, 256); g.writeFrame(applyPalette(data, p), w, h, { palette: p, delay: 1000 / fps }); aviso(i / n); }
  g.finish(); return new Blob([g.bytes()], { type: 'image/gif' });
}
export async function miniatura(v, tipo = 'image/jpeg') { const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); return new Promise((ok) => c.toBlob(ok, tipo, 0.94)); }
