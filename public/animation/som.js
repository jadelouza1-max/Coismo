// Som: envelope da voz para a boca, efeitos sintetizados aqui mesmo (sem biblioteca de terceiros) e mixagem final.
export const SONS = { '': 'Sem efeito', pop: 'Pop', vush: 'Vush', plim: 'Plim', tum: 'Tum' };
export function envelope(buf, passo = 1 / 30) {
  const d = buf.getChannelData(0), n = Math.max(1, Math.round(buf.sampleRate * passo)), v = []; for (let i = 0; i < d.length; i += n) { let e = 0; const f = Math.min(d.length, i + n); for (let j = i; j < f; j++) e += d[j] * d[j]; v.push(Math.sqrt(e / (f - i))); }
  const teto = [...v].sort((a, b) => a - b)[Math.floor(v.length * 0.95)] || 1; let s = 0; const r = v.map((x) => { const a = Math.min(1, x / Math.max(teto, 1e-4)); s += (a - s) * (a > s ? 0.75 : 0.45); return +s.toFixed(3); }); return { passo, valores: teto < 0.003 ? r.map(() => 0) : r };
}
export const volumeEm = (env, t) => { if (!env) return 0; const i = t / env.passo, a = Math.floor(i), v = env.valores; return t < 0 || a >= v.length ? 0 : v[a] + ((v[a + 1] ?? v[a]) - v[a]) * (i - a); };
export function tocarEfeito(ac, dest, tipo, q) {
  if (!tipo) return; const g = ac.createGain(); g.connect(dest);
  if (tipo === 'vush') { const n = ac.createBufferSource(), b = ac.createBuffer(1, ac.sampleRate * 0.4, ac.sampleRate), d = b.getChannelData(0); let s = 7; for (let i = 0; i < d.length; i++) { s = (Math.imul(s, 16807) & 0x7fffffff) || 1; d[i] = (s / 0x3fffffff - 1); } n.buffer = b; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(400, q); f.frequency.exponentialRampToValueAtTime(3200, q + 0.28); n.connect(f); f.connect(g); g.gain.setValueAtTime(0.001, q); g.gain.linearRampToValueAtTime(0.5, q + 0.14); g.gain.linearRampToValueAtTime(0.001, q + 0.38); n.start(q); return; }
  const o = ac.createOscillator(); o.connect(g); const [a, b, d, tipoO] = { pop: [320, 760, 0.12, 'sine'], plim: [1320, 1980, 0.5, 'triangle'], tum: [170, 48, 0.35, 'sine'] }[tipo]; o.type = tipoO; o.frequency.setValueAtTime(a, q); o.frequency.exponentialRampToValueAtTime(b, q + d * 0.6); g.gain.setValueAtTime(0.4, q); g.gain.exponentialRampToValueAtTime(0.001, q + d); o.start(q); o.stop(q + d + 0.02);
}
export async function mixar(f, dur, narracao, inicios, recorte = 0) {
  if (!narracao && !f.cenas.some((c) => c.som)) return null; const ac = new OfflineAudioContext(2, Math.ceil(dur * 48000), 48000);
  if (narracao) { const n = ac.createBufferSource(), g = ac.createGain(); n.buffer = narracao; g.gain.value = f.volume ?? 1; n.connect(g); g.connect(ac.destination); n.start(0, recorte); }
  f.cenas.forEach((c, i) => tocarEfeito(ac, ac.destination, c.som, inicios[i] + 0.01)); return ac.startRendering();
}
export async function decodificar(blob) { const ac = new (window.AudioContext || window.webkitAudioContext)(); try { return await ac.decodeAudioData(await blob.arrayBuffer()); } catch { throw new Error('Não consegui ler o áudio. Use MP3, M4A ou WAV.'); } finally { ac.close?.(); } }
