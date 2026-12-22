// Tempo na cena: guarda-chuva na mão do personagem, ombro molhado e chuva que respeita quem está coberto. Tudo é função do tempo.
import { CORES } from '../characters/coisinho.js';
const { tinta, amarelo } = CORES, S = Math.sin;
export const CLIMAS = { '': 'Sem chuva', chuva: 'Chuva', tempestade: 'Tempestade com raio', chuvaEsq: 'Chuva só na esquerda', chuvaDir: 'Chuva só na direita' };
export const MOLHADOS = { '': 'Seco', esquerdo: 'Ombro esquerdo molhado', direito: 'Ombro direito molhado', todo: 'Encharcado' };
export const choveEm = (cena) => !!cena.clima && cena.clima in CLIMAS;
const MAO = [189, -434], BASE = -1030; // na ficha do personagem: origem entre os pés, altura 1000
const medidas = (el) => ({ cor: '#fd6b20', dx: 0, tam: 1, ...(el.guarda || {}) });
/** Origem entre os pés de quem segura. Desenhar antes da pessoa. */
export function desenharGuarda(c, el, t) {
  const g = medidas(el), x = MAO[0] + g.dx, r = 380 * g.tam, h = 235 * Math.sqrt(g.tam); c.save(); c.lineCap = c.lineJoin = 'round'; c.translate(0, S(t * 2.1) * 5);
  for (const [w, k] of [[30, tinta], [12, '#fff4dd']]) { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); c.moveTo(MAO[0] - 4, -330); c.lineTo(MAO[0], -470); c.lineTo(x, BASE - h - 34); c.stroke(); }
  const n = 6, p = new Path2D(); p.moveTo(x - r, BASE); p.bezierCurveTo(x - r * 0.92, BASE - h * 1.32, x + r * 0.92, BASE - h * 1.32, x + r, BASE); for (let i = 0; i < n; i++) { const a = x + r - (i * 2 * r) / n, b = a - (2 * r) / n; p.quadraticCurveTo((a + b) / 2, BASE - 44, b, BASE); } p.closePath(); c.fillStyle = g.cor; c.fill(p);
  c.save(); c.clip(p); c.fillStyle = 'rgba(255,255,255,.2)'; for (let i = 0; i < n; i += 2) { const a = x - r + (i * 2 * r) / n, b = a + (2 * r) / n; c.beginPath(); c.moveTo(a, BASE + 10); c.quadraticCurveTo((a + x) / 2, BASE - h * 0.8, x, BASE - h); c.quadraticCurveTo((b + x) / 2, BASE - h * 0.8, b, BASE + 10); c.fill(); } c.restore();
  c.strokeStyle = tinta; c.lineWidth = 17; c.stroke(p); c.restore();
}
/** Área coberta, em pixels da tela, para a chuva desviar. */
export function abrigo(el, s, W, H, e) { const g = medidas(el), v = el.espelho ? -1 : 1; return { x: s.x * W + v * (MAO[0] + g.dx) * e, y: s.y * H + BASE * e, r: 380 * g.tam * e, h: 180 * e }; }
const gota = (c, x, y, k) => { c.beginPath(); c.moveTo(x, y - 20 * k); c.bezierCurveTo(x + 17 * k, y, x + 13 * k, y + 15 * k, x, y + 15 * k); c.bezierCurveTo(x - 13 * k, y + 15 * k, x - 17 * k, y, x, y - 20 * k); c.fillStyle = '#7fd0ff'; c.fill(); c.strokeStyle = tinta; c.lineWidth = 7; c.stroke(); };
/** Depois da pessoa: mancha e gotas escorrendo do ombro. */
export function desenharMolhado(c, el, t) {
  const lados = { esquerdo: [-1], direito: [1], todo: [-1, 1] }[el.molhado]; if (!lados) return; c.save(); c.lineCap = c.lineJoin = 'round';
  for (const s of lados) { c.fillStyle = 'rgba(60,150,255,.55)'; c.beginPath(); c.ellipse(s * 112, -424, 46, 52, s * 0.4, 0, 7); c.fill(); for (let i = 0; i < 3; i++) { const q = (t * 0.75 + i / 3) % 1; c.globalAlpha = Math.min(1, 4 * (1 - q)); gota(c, s * (148 + i * 16), -430 + q * q * 330, 1.15); } c.globalAlpha = 1; c.strokeStyle = '#7fd0ff'; c.lineWidth = 11; for (let i = 0; i < 3; i++) { const q = (t * 1.6 + i / 3) % 1, a = -0.5 - i * 0.5; c.globalAlpha = 1 - q; c.beginPath(); c.moveTo(s * (112 + Math.cos(a) * (50 + q * 26)), -450 + Math.sin(a) * (50 + q * 26)); c.lineTo(s * (112 + Math.cos(a) * (76 + q * 34)), -450 + Math.sin(a) * (76 + q * 34)); c.stroke(); } c.globalAlpha = 1; }
  if (el.molhado === 'todo') for (let i = 0; i < 5; i++) { const q = (t * 0.6 + i * 0.37) % 1; c.globalAlpha = Math.min(1, 4 * (1 - q)); gota(c, -200 + i * 100, -860 + q * 420, 1); } c.restore();
}
export function desenharChuva(c, clima, t, tc, W, H, abrigos) {
  if (!clima) return; const forte = clima === 'tempestade', a = clima === 'chuvaDir' ? W / 2 : -80, b = clima === 'chuvaEsq' ? W / 2 : W + 80, U = Math.min(W, H) / 1080, N = Math.round(((b - a) / U) * (forte ? 0.17 : 0.12)); c.save(); c.lineCap = 'round';
  for (let i = 0; i < N; i++) { const f = i % 3, vel = (1500 + f * 420) * U * (forte ? 1.25 : 1), x = a + ((i * 0.61803) % 1) * (b - a), y = ((i * 0.7548 * H * 1.3 + t * vel) % (H * 1.12)) - H * 0.06, l = (46 + f * 24) * U; if (abrigos.some((g) => Math.abs(x - g.x) < g.r && y > g.y - g.h * (1 - ((x - g.x) / g.r) ** 2))) continue; c.strokeStyle = f === 2 ? 'rgba(232,245,255,.85)' : 'rgba(150,200,255,.6)'; c.lineWidth = (4 + f * 2) * U; c.beginPath(); c.moveTo(x, y); c.lineTo(x - l * 0.08, y + l); c.stroke(); }
  c.strokeStyle = 'rgba(232,245,255,.9)'; for (const g of abrigos) for (let i = 0; i < 7; i++) { const q = (t * 2.3 + i * 0.37) % 1, u = ((Math.floor(t * 2.3 + i * 0.37) * 0.618 + i * 0.29) % 1) * 1.7 - 0.85, x = g.x + u * g.r, y = g.y - g.h * 1.05 * (1 - u * u) - 12 * U; if (x < a || x > b) continue; c.globalAlpha = 1 - q; c.lineWidth = 6 * U; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * 8 * U, y - 6 * U); c.lineTo(x + s * (18 + 22 * q) * U, y - (16 + 22 * q) * U); c.stroke(); } }
  for (let i = 0; i < 16; i++) { const q = (t * 1.7 + i * 0.31) % 1, k = Math.floor(t * 1.7 + i * 0.31), x = a + ((k * 0.618 + i * 0.137) % 1) * (b - a), y = H * (0.87 + 0.12 * ((i * 0.41) % 1)); if (abrigos.some((g) => Math.abs(x - g.x) < g.r)) continue; c.globalAlpha = 0.8 * (1 - q); c.lineWidth = 5 * U; c.beginPath(); c.ellipse(x, y, (10 + 44 * q) * U, (4 + 13 * q) * U, 0, 0, 7); c.stroke(); }
  c.globalAlpha = 1; if (forte) { const l = tc < 0.09 ? 0.75 : tc > 0.16 && tc < 0.24 ? 0.5 : tc < 0.5 && tc >= 0.24 ? 0.5 * (0.5 - tc) / 0.26 : 0; if (l) { c.fillStyle = `rgba(255,250,225,${l})`; c.fillRect(-W, -H, W * 3, H * 3); } } c.restore();
}
