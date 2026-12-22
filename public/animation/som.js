// Som: envelope da voz para a boca, efeitos sintetizados aqui mesmo (sem biblioteca de terceiros) e mixagem final.
export const SONS = { '': 'Sem efeito', pop: 'Pop', vush: 'Vush', plim: 'Plim', tum: 'Tum', gota: 'Gota', trovao: 'Trovão', sino: 'Campainha', passos: 'Passos' };
export const TRILHAS = { '': 'Sem trilha', saudade: 'Piano de saudade', leve: 'Piano leve' };
export function envelope(buf, passo = 1 / 30) {
  const d = buf.getChannelData(0), n = Math.max(1, Math.round(buf.sampleRate * passo)), v = []; for (let i = 0; i < d.length; i += n) { let e = 0; const f = Math.min(d.length, i + n); for (let j = i; j < f; j++) e += d[j] * d[j]; v.push(Math.sqrt(e / (f - i))); }
  const teto = [...v].sort((a, b) => a - b)[Math.floor(v.length * 0.95)] || 1; let s = 0; const r = v.map((x) => { const a = Math.min(1, x / Math.max(teto, 1e-4)); s += (a - s) * (a > s ? 0.75 : 0.45); return +s.toFixed(3); }); return { passo, valores: teto < 0.003 ? r.map(() => 0) : r };
}
export const volumeEm = (env, t) => { if (!env) return 0; const i = t / env.passo, a = Math.floor(i), v = env.valores; return t < 0 || a >= v.length ? 0 : v[a] + ((v[a + 1] ?? v[a]) - v[a]) * (i - a); };
function ruido(ac) { const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0); let s = 11; for (let i = 0; i < d.length; i++) { s = (Math.imul(s, 16807) & 0x7fffffff) || 1; d[i] = s / 0x3fffffff - 1; } return b; }
function nota(ac, dest, hz, q, d, v) { for (const [m, k] of [[1, 1], [2, 0.28], [3, 0.09]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = hz * m; g.gain.setValueAtTime(0.0001, q); g.gain.linearRampToValueAtTime(v * k, q + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, q + d / Math.sqrt(m)); o.connect(g); g.connect(dest); o.start(q); o.stop(q + d + 0.05); } }
// Acordes tocados nota a nota, compostos aqui. Números são semitons a partir do lá 220 Hz.
const ACORDES = { saudade: [[-12, 0, 3, 7, 12, 7, 3, 0], [-16, -4, 0, 3, 8, 3, 0, -4], [-9, -5, 0, 3, 7, 3, 0, -5], [-14, -2, 2, 5, 10, 5, 2, -2]], leve: [[-9, 3, 7, 10, 15, 10, 7, 3], [-14, -2, 2, 5, 10, 5, 2, 5], [-12, 0, 3, 7, 12, 7, 3, 7], [-16, -4, 0, 3, 8, 12, 8, 3]] };
export const temAmbiente = (f) => !!f.trilha || f.cenas.some((c) => c.clima || c.trilha);
/** Chuva contínua e trilha. A partir de t0 no filme, tocando no instante z do áudio. */
export function tocarAmbiente(ac, dest, f, inicios, dur, t0 = 0, z = 0) {
  const fim = (i) => inicios[i] + f.cenas[i].dur, c = f.cenas;
  for (let i = 0; i < c.length; i++) { if (!c[i].clima) continue; let j = i; while (c[j + 1]?.clima) j++; const a = Math.max(t0, inicios[i]), b = Math.min(dur, fim(j)); if (b > a + 0.1) { const n = ac.createBufferSource(), p = ac.createBiquadFilter(), g = ac.createGain(), A = z + a - t0, B = z + b - t0; n.buffer = ruido(ac); n.loop = true; p.type = 'bandpass'; p.frequency.value = 1500; p.Q.value = 0.35; g.gain.setValueAtTime(0.0001, A); g.gain.linearRampToValueAtTime(0.05, A + 0.3); for (let k = i; k <= j; k++) if (inicios[k] > a) g.gain.setTargetAtTime(c[k].clima === 'tempestade' ? 0.085 : 0.05, z + inicios[k] - t0, 0.2); g.gain.setTargetAtTime(0.0001, Math.max(A + 0.31, B - 0.15), 0.12); n.connect(p); p.connect(g); g.connect(dest); n.start(A); n.stop(B + 0.6); } i = j; }
  for (let k = 0, q = 0.1; q < dur - 0.4; k++, q += 0.4) { if (q < t0) continue; let i = c.length - 1; while (i && inicios[i] > q) i--; const tipo = c[i].trilha === 'silencio' ? '' : c[i].trilha || f.trilha, a = ACORDES[tipo]; if (!a) continue; const s = a[Math.floor(k / 8) % 4][k % 8], v = (k % 8 === 0 ? 0.1 : 0.055) * (f.volTrilha ?? 1); nota(ac, dest, 220 * 2 ** (s / 12), z + q - t0, k % 8 === 0 ? 2.8 : 1.5, v); }
}
export function tocarEfeito(ac, dest, tipo, q) {
  if (!tipo) return; const g = ac.createGain(); g.connect(dest);
  if (tipo === 'trovao') { const n = ac.createBufferSource(), f = ac.createBiquadFilter(); n.buffer = ruido(ac); n.loop = true; f.type = 'lowpass'; f.frequency.setValueAtTime(900, q); f.frequency.exponentialRampToValueAtTime(90, q + 1.1); n.connect(f); f.connect(g); g.gain.setValueAtTime(0.001, q); g.gain.linearRampToValueAtTime(0.85, q + 0.05); g.gain.linearRampToValueAtTime(0.4, q + 0.3); g.gain.linearRampToValueAtTime(0.6, q + 0.5); g.gain.exponentialRampToValueAtTime(0.001, q + 2.3); n.start(q); n.stop(q + 2.4); return; }
  if (tipo === 'sino') { nota(ac, dest, 659, q, 1.1, 0.26); nota(ac, dest, 523, q + 0.42, 1.5, 0.26); return; }
  if (tipo === 'passos') { for (let i = 0; i < 6; i++) nota(ac, dest, i % 2 ? 150 : 185, q + i * 0.19, 0.1, 0.3); return; }
  if (tipo === 'vush') { const n = ac.createBufferSource(), b = ac.createBuffer(1, ac.sampleRate * 0.4, ac.sampleRate), d = b.getChannelData(0); let s = 7; for (let i = 0; i < d.length; i++) { s = (Math.imul(s, 16807) & 0x7fffffff) || 1; d[i] = (s / 0x3fffffff - 1); } n.buffer = b; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(400, q); f.frequency.exponentialRampToValueAtTime(3200, q + 0.28); n.connect(f); f.connect(g); g.gain.setValueAtTime(0.001, q); g.gain.linearRampToValueAtTime(0.5, q + 0.14); g.gain.linearRampToValueAtTime(0.001, q + 0.38); n.start(q); return; }
  const o = ac.createOscillator(); o.connect(g); const [a, b, d, tipoO] = { pop: [320, 760, 0.12, 'sine'], plim: [1320, 1980, 0.5, 'triangle'], tum: [170, 48, 0.35, 'sine'], gota: [1500, 620, 0.16, 'sine'] }[tipo]; o.type = tipoO; o.frequency.setValueAtTime(a, q); o.frequency.exponentialRampToValueAtTime(b, q + d * 0.6); g.gain.setValueAtTime(0.4, q); g.gain.exponentialRampToValueAtTime(0.001, q + d); o.start(q); o.stop(q + d + 0.02);
}
export async function mixar(f, dur, narracao, inicios, recorte = 0) {
  if (!narracao && !f.cenas.some((c) => c.som) && !temAmbiente(f)) return null; const ac = new OfflineAudioContext(2, Math.ceil(dur * 48000), 48000);
  if (narracao) { const n = ac.createBufferSource(), g = ac.createGain(); n.buffer = narracao; g.gain.value = f.volume ?? 1; n.connect(g); g.connect(ac.destination); n.start(0, recorte); }
  f.cenas.forEach((c, i) => tocarEfeito(ac, ac.destination, c.som, inicios[i] + 0.01)); tocarAmbiente(ac, ac.destination, f, inicios, dur);
  const o = await ac.startRendering(); let m = 0; for (let k = 0; k < 2; k++) for (const x of o.getChannelData(k)) m = Math.max(m, Math.abs(x)); if (m > 0.97) for (let k = 0; k < 2; k++) { const d = o.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] *= 0.97 / m; } return o;
}
export async function decodificar(blob) { const ac = new (window.AudioContext || window.webkitAudioContext)(); try { return await ac.decodeAudioData(await blob.arrayBuffer()); } catch { throw new Error('Não consegui ler o áudio. Use MP3, M4A ou WAV.'); } finally { ac.close?.(); } }
