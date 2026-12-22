// Vídeos como fundo de cena. Na prévia usa a tag de vídeo; na gravação, decodifica o quadro exato.
import { mb } from '../video-lab/gravar.js';
const abertos = new Map();
export const tem = (id) => abertos.has(id);
export async function abrir(id, blob, aoMudar = () => {}) {
  if (abertos.has(id)) return abertos.get(id); const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = URL.createObjectURL(blob);
  await new Promise((ok, no) => { v.addEventListener('loadeddata', ok, { once: true }); v.addEventListener('error', () => no(new Error('Este vídeo não abre neste navegador. Exporte em MP4 H.264.')), { once: true }); setTimeout(() => no(new Error('O vídeo demorou demais para abrir.')), 20000); v.load(); });
  const c = { v, blob, dur: v.duration, w: v.videoWidth, h: v.videoHeight, sink: null, quadro: null, t: -1 }; v.addEventListener('seeked', aoMudar); abertos.set(id, c); return c;
}
const volta = (c, t) => (c.dur > 0.1 ? t % (c.dur - 0.04) : 0);
/** Quadro para a prévia. Mantém o vídeo próximo do tempo pedido, sem travar o desenho. */
export function previa(id, t, tocando) { const c = abertos.get(id); if (!c) return null; const alvo = volta(c, t); if (tocando) { if (Math.abs(c.v.currentTime - alvo) > 0.3) c.v.currentTime = alvo; if (c.v.paused) c.v.play().catch(() => {}); } else { if (!c.v.paused) c.v.pause(); if (Math.abs(c.v.currentTime - alvo) > 0.03 && !c.v.seeking) c.v.currentTime = alvo; } return { img: c.v, w: c.w, h: c.h }; }
export function pausar() { for (const c of abertos.values()) c.v.pause(); }
export async function exato(id, t) { const c = abertos.get(id); if (!c) return; if (!c.sink) { const m = await mb(), e = new m.Input({ formats: m.ALL_FORMATS, source: new m.BlobSource(c.blob) }), f = await e.getPrimaryVideoTrack(); if (!(await f?.canDecode())) throw new Error('Um vídeo de fundo não pode ser lido na gravação. Exporte em MP4 H.264.'); c.ini = await f.getFirstTimestamp(); c.sink = new m.CanvasSink(f, { poolSize: 2 }); } const q = await c.sink.getCanvas(c.ini + volta(c, t)); if (q) c.quadro = q.canvas; }
export const guardado = (id) => { const c = abertos.get(id); return c?.quadro ? { img: c.quadro, w: c.quadro.width, h: c.quadro.height } : null; };
