// Coisinho articulado. Molde: arte oficial da COISMO. A cabeça é o contorno vetorizado do original;
// olhos, sobrancelhas, boca e membros são peças com parâmetros numéricos, então qualquer pose se mistura com outra.
import { CABECA, RAIOS, MANCHA } from './traco-oficial.js';

export const CORES = { tinta: '#141528', pele: '#feeccf', olho: '#fdeedd', sombra: '#d9bda4', azul: '#123de2', laranja: '#fd6b20', amarelo: '#fecd46' };
export const CAIXA = { x: -50, y: 0, w: 1190, h: 1400 }, BUSTO = { x: 0, y: 0, w: 1080, h: 1080 };
const T = 22, rad = (g) => (g * Math.PI) / 180, mix = (a, b, k) => a + (b - a) * k;
const caminhos = {}, C = (k, d) => (caminhos[k] ??= new Path2D(d));

// ---------- molde neutro: exatamente a expressão da foto de perfil ----------
const OLHO = { alto: 0.21, ang: -11, baixo: 1, fechado: 0, px: 0.63, py: -0.08, pupila: 1 };
export const NEUTRO = {
  cabeca: { giro: 0, x: 0, y: 0 }, corpo: { giro: 0, estica: 1, y: 0 },
  olhoE: { ...OLHO }, olhoD: { ...OLHO, alto: 0.38, ang: -14, px: 0.53, py: -0.17 },
  sobE: { p: [340, 381, 398, 366, 478, 383, 545, 373, 578, 318], w: [3, 11, 14, 27, 7] },
  sobD: { p: [612, 320, 636, 256, 690, 209, 726, 224, 745, 250], w: [10, 21, 26, 17, 5] },
  boca: { x: 579, y: 559, larg: 172, curva: 9, inclina: -1.5, abre: 97, bico: 0, dentes: 0, lingua: 1 },
  ruga: 1,
  maoE: { x: 205, y: 1010, giro: 100, dobra: -40, forma: 'solta', frente: 0 }, maoD: { x: 880, y: 1010, giro: 80, dobra: 40, forma: 'solta', frente: 0 },
  peE: { x: 440, y: 1335, giro: 0 }, peD: { x: 650, y: 1335, giro: 0 }, efeito: '', objeto: '',
};
const aberto = (o = {}) => ({ alto: 1.05, ang: 0, px: 0, py: 0, ...o });
const linha = (o) => ({ abre: 0, lingua: 0, ...o });
const E = (o) => fundir(NEUTRO, o);
function fundir(a, b) { const r = { ...a }; for (const k in b) r[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) ? fundir(a[k] || {}, b[k]) : b[k]; return r; }

export const EXPRESSOES = {
  ironico: { nome: 'Irônico', quando: 'comentário ácido, duplo sentido', pose: E({ maoD: { x: 790, y: 1040, giro: 200, dobra: 130, forma: 'punho', frente: 1 } }) },
  pensativo: { nome: 'Pensativo', quando: 'levantar uma dúvida, ligar os pontos', pose: E({ olhoE: aberto({ alto: 0.62, ang: -4, px: 0.62, py: -0.5 }), olhoD: aberto({ px: 0.52, py: -0.58 }), sobE: { p: [300, 378, 370, 360, 460, 350, 545, 340, 560, 290], w: [4, 12, 17, 25, 6] }, sobD: { p: [612, 262, 640, 214, 690, 190, 730, 196, 768, 226] }, boca: linha({ x: 560, y: 610, larg: 120, curva: -16, inclina: -20 }), ruga: 0, maoD: { x: 610, y: 800, giro: 0, dobra: -170, forma: 'queixo', frente: 1 } }) },
  curioso: { nome: 'Curioso', quando: 'abrir um assunto, "sabia que..."', pose: E({ cabeca: { giro: 5 }, olhoE: aberto({ px: 0.35, py: -0.25, pupila: 1.15 }), olhoD: aberto({ px: 0.35, py: -0.25, pupila: 1.15 }), sobE: { p: [318, 300, 350, 268, 410, 250, 462, 258, 500, 286], w: [5, 15, 20, 15, 5] }, sobD: { p: [630, 262, 660, 218, 708, 200, 748, 212, 776, 240] }, boca: { abre: 58, larg: 130, curva: 12, y: 585, x: 590 }, ruga: 0, maoE: { x: 190, y: 880, giro: 215, forma: 'aberta', dobra: 50 }, efeito: 'raios' }) },
  desconfiado: { nome: 'Desconfiado', quando: 'algo não bate na história', pose: E({ olhoE: { alto: 0.05, ang: -6, px: 0.68, py: 0.12, baixo: 0.55 }, olhoD: { alto: 0.12, ang: 8, px: 0.66, py: 0.1, baixo: 0.6 }, sobE: { p: [300, 396, 370, 384, 460, 390, 540, 398, 578, 372], w: [4, 14, 20, 28, 10] }, sobD: { p: [600, 372, 650, 352, 710, 338, 768, 330, 806, 340], w: [10, 24, 22, 15, 4] }, boca: linha({ larg: 150, curva: -8, inclina: 10, y: 600 }), maoE: { x: 640, y: 940, giro: -12, dobra: 90, forma: 'punho', frente: 1 }, maoD: { x: 430, y: 985, giro: 188, dobra: -90, forma: 'punho', frente: 1 } }) },
  investigativo: { nome: 'Investigativo', quando: 'procurar pistas, analisar um detalhe', pose: E({ cabeca: { giro: -4 }, corpo: { giro: 3 }, olhoE: { alto: 0.02, ang: -9, px: 0.5, py: 0.2, baixo: 0.7 }, olhoD: aberto({ px: 0.2, py: 0.1, pupila: 1.25 }), sobE: { p: [300, 400, 370, 384, 460, 388, 540, 392, 578, 350], w: [4, 13, 19, 27, 9] }, sobD: { p: [612, 262, 640, 210, 695, 182, 742, 192, 778, 226] }, boca: linha({ x: 600, y: 612, larg: 105, curva: -12, inclina: -8 }), ruga: 0, maoD: { x: 865, y: 715, giro: -78, dobra: 110, forma: 'punho', frente: 1 }, objeto: 'lupa' }) },
  surpreso: { nome: 'Surpreso', quando: 'virada, número inesperado', pose: E({ cabeca: { giro: 3, y: -14 }, corpo: { estica: 1.05 }, olhoE: aberto({ alto: 1.1, pupila: 0.62 }), olhoD: aberto({ alto: 1.1, pupila: 0.62 }), sobE: { p: [310, 262, 348, 226, 410, 210, 466, 220, 505, 252], w: [5, 17, 22, 16, 5] }, sobD: { p: [622, 236, 652, 192, 704, 170, 750, 180, 782, 214] }, boca: { x: 580, y: 570, larg: 104, curva: -16, abre: 118, bico: 1, inclina: 0 }, ruga: 0, maoE: { x: 120, y: 800, giro: 240, forma: 'aberta', dobra: 60 }, maoD: { x: 960, y: 800, giro: -60, forma: 'aberta', dobra: -60 }, efeito: 'raios' }) },
  assustado: { nome: 'Assustado', quando: 'perigo, golpe, cena de medo', pose: E({ cabeca: { giro: -6, y: 8 }, corpo: { giro: -4, estica: 0.96 }, olhoE: aberto({ alto: 1.12, pupila: 0.42, px: 0.1 }), olhoD: aberto({ alto: 1.12, pupila: 0.42, px: 0.1 }), sobE: { p: [296, 318, 350, 282, 414, 248, 468, 226, 520, 222], w: [4, 14, 19, 18, 7] }, sobD: { p: [612, 214, 660, 206, 710, 220, 756, 246, 792, 284], w: [7, 18, 19, 14, 4] }, boca: { x: 580, y: 572, larg: 176, curva: 5, abre: 70, dentes: 1, lingua: 0, inclina: 0, triste: 1 }, ruga: 0, maoE: { x: 330, y: 800, giro: -70, dobra: 90, forma: 'aberta', frente: 1 }, maoD: { x: 800, y: 790, giro: 250, dobra: -90, forma: 'aberta', frente: 1 }, efeito: 'suor' }) },
  confuso: { nome: 'Confuso', quando: 'contradição, conta que não fecha', pose: E({ cabeca: { giro: 9 }, olhoE: aberto({ px: -0.35, py: -0.2, pupila: 0.85 }), olhoD: { alto: 0.35, ang: 9, px: 0.35, py: 0.1, pupila: 0.85 }, sobE: { p: [308, 286, 346, 248, 408, 230, 462, 242, 500, 278], w: [5, 16, 20, 15, 5] }, sobD: { p: [606, 318, 650, 300, 710, 298, 762, 308, 800, 330], w: [8, 20, 18, 14, 4] }, boca: linha({ x: 575, y: 602, larg: 140, curva: 0, inclina: -7, onda: 14 }), ruga: 0, maoE: { x: 170, y: 905, giro: 200, dobra: 45, forma: 'aberta' }, maoD: { x: 915, y: 905, giro: -20, dobra: -45, forma: 'aberta' }, efeito: 'pergunta' }) },
  revoltado: { nome: 'Revoltado', quando: 'injustiça, taxa escondida', pose: E({ cabeca: { giro: -3, y: 6 }, olhoE: { alto: 0.2, ang: 15, px: 0.35, py: 0.12, pupila: 0.8 }, olhoD: { alto: 0.22, ang: -17, px: -0.3, py: 0.12, pupila: 0.8 }, sobE: { p: [282, 338, 360, 356, 440, 386, 512, 412, 560, 424], w: [6, 20, 28, 30, 14] }, sobD: { p: [596, 412, 640, 388, 700, 352, 760, 320, 810, 308], w: [14, 30, 28, 20, 6] }, boca: { x: 582, y: 552, larg: 206, curva: 4, abre: 92, dentes: 1, lingua: 0, inclina: 0, triste: 1 }, maoE: { x: 210, y: 860, giro: 262, dobra: 70, forma: 'punho' }, maoD: { x: 880, y: 860, giro: -82, dobra: -70, forma: 'punho' }, efeito: 'raiva' }) },
  rindo: { nome: 'Rindo', quando: 'piada, final absurdo', pose: E({ cabeca: { giro: -5, y: -8 }, olhoE: { fechado: 1 }, olhoD: { fechado: 1 }, sobE: { p: [350, 276, 380, 248, 420, 238, 456, 246, 480, 270], w: [4, 13, 16, 13, 4] }, sobD: { p: [660, 236, 684, 210, 718, 200, 750, 210, 772, 236], w: [4, 13, 16, 13, 4] }, boca: { x: 585, y: 520, larg: 250, curva: 26, abre: 178, dentes: 0.7, lingua: 1, inclina: 2 }, ruga: 0, maoE: { x: 90, y: 790, giro: 205, dobra: 20, forma: 'aberta' }, maoD: { x: 975, y: 800, giro: -8, dobra: -14, forma: 'aberta' }, peE: { x: 370, y: 1322, giro: 10 }, efeito: 'raios' }) },
  narrando: { nome: 'Narrando', quando: 'explicação direta para quem assiste', pose: E({ olhoE: aberto({ alto: 0.72, ang: -4, px: 0.08, py: 0 }), olhoD: aberto({ alto: 0.8, ang: -4, px: -0.05, py: 0 }), sobE: { p: [312, 312, 352, 284, 414, 270, 470, 276, 512, 300], w: [5, 14, 19, 15, 5] }, sobD: { p: [622, 280, 654, 240, 704, 220, 748, 230, 780, 258] }, boca: { x: 580, y: 566, larg: 168, abre: 78, curva: 12 }, ruga: 0, maoE: { x: 170, y: 930, giro: 195, dobra: 60, forma: 'aberta' }, maoD: { x: 870, y: 1020, giro: 60, dobra: 40, forma: 'solta' } }) },
  apontando: { nome: 'Apontando', quando: 'mostrar algo na tela', pose: E({ cabeca: { giro: 4 }, corpo: { giro: 3 }, olhoE: { alto: 0.7, ang: -6, px: 0.6, py: 0 }, olhoD: aberto({ alto: 0.8, ang: -6, px: 0.5, py: 0 }), sobE: { p: [312, 322, 352, 296, 414, 284, 478, 290, 522, 308], w: [5, 14, 19, 15, 5] }, boca: { x: 590, y: 560, larg: 170, abre: 84 }, ruga: 0, maoD: { x: 935, y: 815, giro: -14, dobra: -20, forma: 'aponta' }, maoE: { x: 330, y: 1010, giro: -10, dobra: -120, forma: 'punho', frente: 1 } }) },
  correndo: { nome: 'Correndo', quando: 'pressa, fuga, transição', ciclo: true, pose: E({ cabeca: { giro: 6 }, corpo: { giro: 9 }, olhoE: aberto({ px: 0.55, pupila: 0.9 }), olhoD: aberto({ px: 0.5, pupila: 0.9 }), sobE: { p: [312, 300, 352, 272, 414, 256, 470, 260, 512, 280], w: [5, 14, 19, 15, 5] }, sobD: { p: [622, 262, 654, 218, 704, 198, 748, 208, 780, 236] }, boca: { x: 590, y: 560, larg: 180, abre: 92, dentes: 0.6 }, ruga: 0, maoE: { x: 250, y: 900, giro: -30, dobra: 80, forma: 'punho' }, maoD: { x: 830, y: 900, giro: 210, dobra: -80, forma: 'punho' }, efeito: 'velocidade' }) },
  reagindo: { nome: 'Reagindo', quando: 'resposta exagerada a um fato', pose: E({ cabeca: { giro: -9, x: -14 }, corpo: { giro: -7 }, olhoE: aberto({ alto: 1.1, px: 0.5, pupila: 0.75 }), olhoD: { alto: 0.3, ang: -16, px: 0.55, py: 0, pupila: 0.9 }, sobE: { p: [306, 258, 346, 220, 410, 204, 466, 216, 505, 250], w: [5, 17, 22, 16, 5] }, boca: { x: 575, y: 560, larg: 180, curva: -10, abre: 88, inclina: -8, dentes: 0.5 }, ruga: 1, maoE: { x: 95, y: 860, giro: 225, dobra: 60, forma: 'aberta' }, maoD: { x: 760, y: 865, giro: 190, dobra: 120, forma: 'aberta', frente: 1 }, efeito: 'raios' }) },
};

/** Mistura duas poses. Números interpolam; formas de mão e efeitos trocam no meio do caminho. */
export function misturar(a, b, k) {
  if (k <= 0) return a; if (k >= 1) return b;
  if (typeof a === 'number' && typeof b === 'number') return mix(a, b, k);
  if (Array.isArray(a)) return a.map((v, i) => misturar(v, b[i], k));
  if (a && typeof a === 'object') { const r = {}; for (const c of new Set([...Object.keys(a), ...Object.keys(b)])) r[c] = a[c] === undefined ? b[c] : b[c] === undefined ? a[c] : misturar(a[c], b[c], k); return r; }
  return k < 0.5 ? a : b;
}
export const poseDe = (id) => (EXPRESSOES[id] || EXPRESSOES.ironico).pose;

/** Vida: respiração, piscada, fala e passo. fala vai de 0 a 1 e vem do volume da narração. */
export function animar(pose, { t = 0, fala = null, expressao = '', vida = 1, semente = 0 } = {}) {
  const p = structuredClone(pose), s = t + semente * 1.7;
  if (vida) { p.corpo.estica *= 1 + 0.008 * Math.sin(s * 2.1) * vida; p.cabeca.giro += 0.9 * Math.sin(s * 1.3) * vida; p.cabeca.y += 3 * Math.sin(s * 2.1 + 0.6) * vida; }
  if (fala !== null) { const v = Math.max(0, Math.min(1, fala)); p.boca = { ...p.boca, abre: v < 0.08 ? 0 : 22 + v * 112, larg: p.boca.larg * (0.86 + 0.18 * Math.sin(s * 9) * v), lingua: v > 0.3 ? 1 : 0.4 }; p.cabeca.y -= v * 7; p.cabeca.giro += v * 1.6 * Math.sin(s * 5); }
  const ciclo = 3.7, f = (((s + 1.3) % ciclo) + ciclo) % ciclo; if (vida && f < 0.16 && !p.olhoE.fechado) { const k = 1 - Math.abs(f - 0.08) / 0.08; for (const o of [p.olhoE, p.olhoD]) o.alto = mix(o.alto, -0.82, k); }
  if (EXPRESSOES[expressao]?.ciclo) {
    const w = s * 11, a = Math.sin(w), b = Math.cos(w);
    p.peE = { x: 500 + 190 * a, y: 1315 - 130 * Math.max(0, b), giro: 24 * -a }; p.peD = { x: 590 - 190 * a, y: 1315 - 130 * Math.max(0, -b), giro: 24 * a };
    p.maoE.x += 130 * -a; p.maoE.y -= 40 * Math.abs(a); p.maoD.x += 110 * a; p.maoD.y -= 40 * Math.abs(a); p.corpo.y -= 26 * Math.abs(b);
  }
  if (expressao === 'rindo' && vida) { p.cabeca.y -= 9 * Math.abs(Math.sin(s * 9)); p.corpo.estica *= 1 + 0.018 * Math.sin(s * 18); }
  if (expressao === 'assustado' && vida) { p.cabeca.x += 4 * Math.sin(s * 41); p.corpo.giro += 0.7 * Math.sin(s * 37); }
  return p;
}

// ---------- desenho ----------
function traco(c, p, w, cor = CORES.tinta) { // linha de pincel: engrossa e afina como no original
  const n = 28, pts = [], N = w.length, X = (i) => p[Math.max(0, Math.min(N - 1, i)) * 2], Y = (i) => p[Math.max(0, Math.min(N - 1, i)) * 2 + 1];
  const cr = (a, b, d, e, t) => 0.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t);
  for (let i = 0; i <= n; i++) { const u = (i / n) * (N - 1), k = Math.min(N - 2, Math.floor(u)), t = u - k; pts.push([cr(X(k - 1), X(k), X(k + 1), X(k + 2), t), cr(Y(k - 1), Y(k), Y(k + 1), Y(k + 2), t), Math.max(2.5, cr(w[Math.max(0, k - 1)], w[k], w[k + 1], w[Math.min(N - 1, k + 2)], t)) / 2]); }
  const L = [], R = []; pts.forEach(([x, y, r], i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)], h = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / h, ny = (b[0] - a[0]) / h; L.push([x + nx * r, y + ny * r]); R.push([x - nx * r, y - ny * r]); });
  c.fillStyle = cor; c.beginPath(); [...L, ...R.reverse()].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill();
  for (const [x, y, r] of [pts[0], pts[n]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
}

const POS = { E: { x: 419, y: 440, rx: 138, ry: 124, g: -7 }, D: { x: 705, y: 400, rx: 103, ry: 104, g: -4 } };
function olho(c, o, lado) {
  const P = POS[lado], pel = 17; c.save(); c.translate(P.x, P.y);
  if (o.fechado > 0.5) { const w = P.rx * 0.78; traco(c, [-w, 28, -w * 0.6, -24, 0, -46, w * 0.6, -24, w, 30], [8, 20, 24, 20, 8]); c.restore(); return; }
  // contorno = elipse cortada pela pálpebra; a pálpebra é uma reta inclinada, como no desenho aprovado
  const a = rad(o.ang), n = 60, alt = -o.alto * P.ry, base = o.baixo * P.ry, g = rad(P.g), pts = [];
  for (let i = 0; i < n; i++) { const u = (i / n) * Math.PI * 2, ex = Math.cos(u) * P.rx, ey = Math.sin(u) * P.ry; pts.push([ex * Math.cos(g) - ey * Math.sin(g), ex * Math.sin(g) + ey * Math.cos(g)]); }
  const corta = (l, f, inter) => { const s = []; l.forEach((p, i) => { const q = l[(i + 1) % l.length], d = f(p), e = f(q); if (d >= 0) s.push(p); if (d >= 0 !== e >= 0) { const k = d / (d - e), z = [mix(p[0], q[0], k), mix(p[1], q[1], k)]; s.push(z); inter.push(z); } }); return s; };
  const topo = [], fundo = []; let F = corta(pts, ([x, y]) => y - (alt + Math.tan(a) * x), topo); if (o.baixo < 1) F = corta(F, ([x, y]) => base - 0.12 * x - y, fundo);
  if (F.length > 2) {
    c.beginPath(); F.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = CORES.olho; c.fill();
    c.save(); c.clip(); const r = lado === 'E' ? 48 : 43, X = o.px * P.rx, Y = o.py * P.ry; c.fillStyle = CORES.tinta; c.beginPath(); c.ellipse(X, Y, r * o.pupila, r * 1.14 * o.pupila, 0, 0, 7); c.fill();
    c.strokeStyle = CORES.olho; c.lineWidth = 5 * Math.min(1, o.pupila); c.lineCap = 'round'; c.beginPath(); c.ellipse(X, Y, r * o.pupila * 0.76, r * 0.88 * o.pupila, 0, -0.75, 0.1); c.stroke(); c.restore();
    c.strokeStyle = CORES.tinta; c.lineWidth = pel; c.lineJoin = 'round'; c.stroke(caminho(F));
  }
  if (topo.length === 2) { const [e, d] = topo.sort((x, y) => x[0] - y[0]), k = 22, dx = Math.cos(a), dy = Math.sin(a), m = lado === 'E' ? 1 : 0.7; traco(c, [e[0] - k * dx, e[1] - k * dy + 2, mix(e[0], d[0], 0.3), mix(e[1], d[1], 0.3), mix(e[0], d[0], 0.65), mix(e[1], d[1], 0.65), d[0] + 6 * dx, d[1] + 6 * dy], [6, 19 * m + 3, 22 * m + 3, 17]); }
  c.restore();
}
const caminho = (l) => { const p = new Path2D(); l.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; };

function boca(c, b) {
  c.save(); c.translate(b.x, b.y); c.rotate(rad(b.inclina)); const m = b.larg / 2; if (b.triste > 0.5 && b.abre >= 14) { c.translate(0, b.abre); c.scale(1, -1); }
  if (b.abre < 14) { const o = b.onda || 0; traco(c, [-m, -b.curva, -m * 0.5, b.curva * 0.4 - o, 0, b.curva * 0.6 + o * 0.6, m * 0.5, b.curva * 0.4 - o * 0.6, m, -b.curva + o * 0.5], [5, 13, 16, 14, 5]); c.restore(); return; }
  const d = b.abre, p = new Path2D(), k = b.bico;
  if (k > 0.5) p.ellipse(0, d * 0.42, m, d * 0.56, 0, 0, 7);
  else { p.moveTo(-m, 2); p.quadraticCurveTo(0, b.curva * 2, m, -2); p.bezierCurveTo(m * 0.97, d * 0.62, m * 0.5, d, -m * 0.02, d); p.bezierCurveTo(-m * 0.52, d, -m * 0.95, d * 0.55, -m, 2); }
  p.closePath(); c.lineJoin = 'round'; c.strokeStyle = c.fillStyle = CORES.tinta; c.lineWidth = 12; c.stroke(p); c.fill(p); c.save(); c.clip(p);
  if (b.lingua > 0.05) { c.fillStyle = CORES.laranja; c.beginPath(); c.ellipse(-m * 0.1, d * (1.16 - 0.24 * b.lingua), m * 0.68, d * 0.46 * b.lingua, 0.14, 0, 7); c.fill(); }
  if (b.dentes > 0.05) { c.fillStyle = CORES.olho; c.beginPath(); const h = Math.min(34, d * 0.34) * b.dentes; c.moveTo(-m, 0); c.quadraticCurveTo(0, b.curva * 2, m, -4); c.lineTo(m, h * 0.7); c.quadraticCurveTo(0, b.curva * 2 + h * 1.5, -m, h * 0.7); c.fill(); }
  c.restore(); c.lineWidth = 9; c.stroke(p); c.restore();
}

// Membros: todos os contornos primeiro, todos os preenchimentos depois. É isso que solda as peças em um corpo só.
const MAOS = {
  solta: { d: [[0, 0, 34, 0, 92], [30, 4, 62, 12, 60]], c: [[34, 2, 44]], r: [[56, 20, 40, 26]] },
  aberta: { d: [[58, -18, 128, -56, 40], [66, 0, 148, -4, 40], [58, 18, 124, 48, 40], [28, -26, 46, -98, 42]], c: [[40, 0, 50]], r: [[34, 6, 46, 14]] },
  aponta: { d: [[40, -20, 176, -30, 46], [26, -20, 66, -86, 42]], c: [[44, 6, 54]], r: [[64, 6, 92, 4], [62, 28, 86, 28]] },
  punho: { d: [[10, -30, 62, -38, 42]], c: [[42, 2, 58]], r: [[64, -10, 94, -14], [68, 10, 98, 10], [62, 30, 88, 34]] },
  queixo: { d: [[-30, -52, 118, -126, 70], [-48, -14, -100, -96, 62]], c: [[0, 0, 80], [62, -22, 46], [52, 34, 44]], r: [[22, -52, 72, -66], [58, 18, 82, 6]] },
};
function membro(ox, oy, m, esp) { const dx = m.x - ox, dy = m.y - oy, h = Math.hypot(dx, dy) || 1, p = new Path2D(); p.moveTo(ox, oy); p.quadraticCurveTo((ox + m.x) / 2 - (dy / h) * m.dobra, (oy + m.y) / 2 + (dx / h) * m.dobra, m.x, m.y); return { p, esp }; }
function mao(m, lado) { const f = MAOS[m.forma] || MAOS.solta, g = rad(m.giro), v = m.forma === 'queixo' ? 1 : lado, tr = (x, y) => [m.x + x * Math.cos(g) - y * v * Math.sin(g), m.y + x * Math.sin(g) + y * v * Math.cos(g)]; return { linhas: f.d.map(([a, b, d, e, w]) => { const p = new Path2D(); p.moveTo(...tr(a, b)); p.lineTo(...tr(d, e)); return { p, esp: w }; }), bolas: f.c.map(([x, y, r]) => [...tr(x, y), r]), rugas: f.r.map(([a, b, d, e]) => [...tr(a, b), ...tr(d, e)]) }; }
function solda(c, membros, maos = [], corpos = []) {
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (const passo of [0, 1]) {
    c.strokeStyle = c.fillStyle = passo ? CORES.pele : CORES.tinta; const e = passo ? 0 : T * 2;
    for (const p of corpos) { c.lineWidth = e || 1; c.stroke(p); c.fill(p); }
    for (const m of [...membros, ...maos.flatMap((x) => x.linhas)]) { c.lineWidth = m.esp + e; c.stroke(m.p); }
    for (const [x, y, r] of maos.flatMap((q) => q.bolas)) { c.beginPath(); c.arc(x, y, r + e / 2, 0, 7); c.fill(); }
  }
  for (const [a, b, d, e] of maos.flatMap((x) => x.rugas)) traco(c, [a, b, (a + d) / 2, (b + e) / 2, d, e], [9, 11, 4]);
}
function pe(p, lado) { const g = rad(p.giro), q = new Path2D(); q.ellipse(p.x + lado * 26 * Math.cos(g), p.y + 14, 86, 42, g, 0, 7); return q; }

const EFEITOS = {
  raios(c) { c.fillStyle = CORES.amarelo; c.fill(C('raios', RAIOS)); },
  suor(c, t) { for (const [x, y, s, f] of [[150, 230, 1.3, 0], [70, 340, 1, 0.4], [930, 190, 1.2, 0.7]]) { const k = (t * 1.3 + f) % 1; c.save(); c.globalAlpha *= 1 - k * 0.7; c.translate(x, y + k * 60 - 20); c.scale(s, s); c.beginPath(); c.moveTo(0, -40); c.bezierCurveTo(34, 6, 24, 34, 0, 34); c.bezierCurveTo(-24, 34, -34, 6, 0, -40); c.fillStyle = '#8fd3ff'; c.fill(); c.lineWidth = 11; c.strokeStyle = CORES.tinta; c.stroke(); c.restore(); } },
  raiva(c, t) { c.save(); c.translate(930, 160); const s = 1 + 0.08 * Math.sin(t * 12); c.scale(s, s); c.strokeStyle = CORES.laranja; c.lineWidth = 22; c.lineCap = 'round'; for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); c.beginPath(); c.moveTo(18, 58); c.quadraticCurveTo(18, 18, 58, 18); c.stroke(); } c.restore(); },
  pergunta(c, t) { c.save(); c.translate(985, 150 + 6 * Math.sin(t * 3)); c.rotate(0.08); const p = new Path2D('M0 -104C78 -104 122 -62 122 -6C122 52 74 88 8 88C-2 88 -14 87 -24 85L-72 122L-64 70C-104 50 -122 26 -122 -8C-122 -64 -78 -104 0 -104Z'); c.lineWidth = 30; c.lineJoin = 'round'; c.strokeStyle = CORES.tinta; c.stroke(p); c.fillStyle = CORES.amarelo; c.fill(p); c.strokeStyle = CORES.tinta; c.lineWidth = 27; c.lineCap = 'round'; c.beginPath(); c.moveTo(-36, -36); c.bezierCurveTo(-30, -78, 40, -76, 38, -34); c.bezierCurveTo(36, -8, 0, -8, 0, 18); c.stroke(); c.beginPath(); c.arc(0, 54, 16, 0, 7); c.fillStyle = CORES.tinta; c.fill(); c.restore(); },
  velocidade(c, t) { c.strokeStyle = CORES.amarelo; c.lineCap = 'round'; for (let i = 0; i < 4; i++) { const k = (t * 3 + i * 0.27) % 1; c.lineWidth = 18 - i * 2; c.globalAlpha = 1 - k; c.beginPath(); c.moveTo(60 - k * 90, 880 + i * 120); c.lineTo(-110 - k * 160, 880 + i * 120); c.stroke(); } c.globalAlpha = 1; },
};
function lupa(c, m) { c.save(); c.translate(m.x, m.y); c.rotate(rad(m.giro)); c.lineCap = 'round'; c.strokeStyle = CORES.tinta; c.lineWidth = 58; c.beginPath(); c.moveTo(-20, 0); c.lineTo(130, 0); c.stroke(); c.strokeStyle = CORES.laranja; c.lineWidth = 26; c.stroke(); c.beginPath(); c.arc(258, 0, 122, 0, 7); c.fillStyle = 'rgba(190,225,255,.28)'; c.fill(); c.strokeStyle = CORES.tinta; c.lineWidth = 50; c.stroke(); c.strokeStyle = CORES.amarelo; c.lineWidth = 18; c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 12; c.beginPath(); c.arc(258, 0, 82, 1.9, 2.8); c.stroke(); c.restore(); }

/** Desenha nas unidades do original (1080 de largura). Quem chama posiciona e dimensiona. */
export function desenhar(c, p, { t = 0, corpo = true, mancha = false, efeitos = true } = {}) {
  c.save(); if (mancha) { c.fillStyle = CORES.laranja; c.fill(C('mancha', MANCHA)); }
  if (efeitos && p.efeito) { c.save(); EFEITOS[p.efeito]?.(c, t); c.restore(); }
  const s = p.corpo.estica, M = new DOMMatrix().translate(0, p.corpo.y).translate(545, 1090).rotate(p.corpo.giro).scale(2 - s, s).translate(-545, -1090);
  const tp = (x, y) => { const q = M.transformPoint({ x, y }); return [q.x, q.y]; }, aplicar = (d) => { const q = new Path2D(); q.addPath(new Path2D(d), M); return q; };
  const gira = (x, y, g, f) => { c.save(); c.translate(x, y); c.rotate(rad(g)); c.translate(-x, -y); f(); c.restore(); };
  // braços presos ao tronco: acompanham a inclinação do corpo
  const bracos = [['E', p.maoE, -1, 446, 812], ['D', p.maoD, 1, 654, 814]].map(([l, m, sinal, ox, oy]) => { const [X, Y] = tp(ox, oy + (m.frente >= 0.5 ? 40 : 0)), [mx, my] = tp(m.x, m.y), n = { ...m, x: mx, y: my, giro: m.giro + p.corpo.giro }; return { m: n, b: membro(X, Y, n, 86), h: mao(n, sinal) }; });
  if (corpo) {
    const tras = bracos.filter((q) => q.m.frente < 0.5), tr = aplicar('M446 742C408 830 384 950 392 1046C430 1100 660 1100 706 1046C712 950 690 830 654 742Z'), [ax, ay] = tp(474, 1040), [bx, by] = tp(622, 1040);
    solda(c, [membro(ax, ay, { x: p.peE.x, y: p.peE.y - 26, dobra: 12 }, 94), membro(bx, by, { x: p.peD.x, y: p.peD.y - 26, dobra: -12 }, 94), ...tras.map((q) => q.b)], tras.map((q) => q.h), [tr, pe(p.peE, -1), pe(p.peD, 1)]);
    c.save(); c.clip(tr); c.fillStyle = CORES.sombra; const [sx, sy] = tp(560, 744); c.beginPath(); c.ellipse(sx, sy, 195, 72, 0.04, 0, 7); c.fill(); c.restore();
  }
  c.save(); c.transform(M.a, M.b, M.c, M.d, M.e, M.f);
  c.save(); c.translate(p.cabeca.x, p.cabeca.y);
  gira(545, 760, p.cabeca.giro, () => {
    const h = C('cab', CABECA); c.lineJoin = 'round'; c.strokeStyle = CORES.tinta; c.lineWidth = T * 2; c.stroke(h); c.fillStyle = CORES.sombra; c.fill(h);
    c.save(); c.clip(h); c.fillStyle = CORES.pele; c.fill(new Path2D('M0 0H1080V480C905 560 850 640 800 672C700 735 590 752 500 750C420 748 350 728 290 694L60 830L0 800Z')); c.restore();
    olho(c, p.olhoE, 'E'); olho(c, p.olhoD, 'D'); traco(c, p.sobE.p, p.sobE.w.map((w) => w * 1.2)); traco(c, p.sobD.p, p.sobD.w.map((w) => w * 1.18)); boca(c, p.boca);
    if (p.ruga > 0.4) { traco(c, [322, 576, 345, 584, 371, 586], [5, 9, 6]); traco(c, [759, 517, 782, 508, 801, 487], [6, 9, 4]); }
  });
  c.restore();
  c.restore();
  if (corpo) for (const q of bracos.filter((x) => x.m.frente >= 0.5)) { if (p.objeto === 'lupa' && q.m.forma === 'punho') lupa(c, q.m); solda(c, [q.b], [q.h]); }
  c.restore();
}
/** Encaixa o personagem em um retângulo da tela. */
export function encaixar(c, p, x, y, w, h, o = {}) { const B = o.caixa || CAIXA, e = Math.min(w / B.w, h / B.h); c.save(); c.translate(x + (w - B.w * e) / 2, y + (h - B.h * e)); c.scale(e, e); c.translate(-B.x, -B.y); desenhar(c, p, o); c.restore(); }
