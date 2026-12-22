// Visão computacional escrita em JavaScript puro: cor, nitidez, movimento, foco de interesse e recorte.
// Todas as funções recebem { data: RGBA, w, h } e funcionam no navegador e no Node.
const lin = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
export function oklab(r, g, b) {
  const R = lin[r], G = lin[g], B = lin[b];
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B), m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B), s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
export function deOklab(L, a, b) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const g = (c) => { c = Math.max(0, Math.min(1, c)); return Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)); };
  return [g(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), g(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), g(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)];
}
export const hex = ([r, g, b]) => `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
export const deHex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const luminancia = ([r, g, b]) => 0.2126 * lin[r] + 0.7152 * lin[g] + 0.0722 * lin[b];
export const contraste = (a, b) => { const x = luminancia(a), y = luminancia(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Paleta por k-means em OKLab, com início determinístico (mesma imagem, mesma paleta). */
export function paleta(imagens, k = 6) {
  const pts = [];
  for (const im of [].concat(imagens)) { const passo = Math.max(1, Math.floor((im.w * im.h) / 1500)) * 4; for (let i = 0; i < im.data.length; i += passo) pts.push(oklab(im.data[i], im.data[i + 1], im.data[i + 2])); }
  if (!pts.length) return [];
  const centros = [pts.reduce((m, p) => (p[0] < m[0] ? p : m))];
  while (centros.length < k) { let melhor = null, d = 0.05; for (const p of pts) { const x = Math.min(...centros.map((c) => dist(c, p))); if (x > d) { d = x; melhor = p; } } if (!melhor) break; centros.push(melhor); }
  let grupos;
  for (let it = 0; it < 8; it++) {
    grupos = centros.map(() => [0, 0, 0, 0]);
    for (const p of pts) { let j = 0, d = Infinity; for (let c = 0; c < centros.length; c++) { const x = dist(centros[c], p); if (x < d) { d = x; j = c; } } const g = grupos[j]; g[0] += p[0]; g[1] += p[1]; g[2] += p[2]; g[3]++; }
    grupos.forEach((g, c) => { if (g[3]) centros[c] = [g[0] / g[3], g[1] / g[3], g[2] / g[3]]; });
  }
  return centros.map((c, i) => ({ hex: hex(deOklab(...c)), parte: grupos[i][3] / pts.length, luz: c[0], croma: Math.hypot(c[1], c[2]), matiz: (Math.atan2(c[2], c[1]) * 180) / Math.PI })).filter((c) => c.parte > 0.004).sort((a, b) => b.parte - a.parte);
}

const cinza = (im) => { const g = new Float32Array(im.w * im.h); for (let i = 0, j = 0; j < g.length; i += 4, j++) g[j] = (0.299 * im.data[i] + 0.587 * im.data[i + 1] + 0.114 * im.data[i + 2]) / 255; return g; };
/** Mudança entre quadros de 0 a 1. */
export function mudanca(a, b) { let s = 0; for (let i = 0; i < a.data.length; i += 4) s += Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2]); return s / (a.w * a.h * 765); }

export function medir(im) {
  const { w, h } = im, g = cinza(im), n = w * h;
  let soma = 0, q = 0, lap = 0, lap2 = 0, lisos = 0, internos = 0;
  for (let i = 0; i < n; i++) { soma += g[i]; q += g[i] * g[i]; }
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, l = 4 * g[i] - g[i - 1] - g[i + 1] - g[i - w] - g[i + w]; lap += l; lap2 += l * l; internos++; if (Math.abs(g[i] - g[i + 1]) + Math.abs(g[i] - g[i + w]) < 0.008) lisos++; }
  const media = soma / n;
  return { brilho: media, contraste: Math.sqrt(Math.max(0, q / n - media * media)), nitidez: lap2 / internos - (lap / internos) ** 2, liso: lisos / internos };
}

/** Mapa de interesse: contraste centro-entorno em cor e luz, com leve preferência pelo centro. Grade gw × gh. */
export function interesse(im, gw = 18, gh = 32) {
  const cel = Array.from({ length: gw * gh }, () => [0, 0, 0, 0]);
  for (let y = 0; y < im.h; y++) for (let x = 0; x < im.w; x++) { const i = (y * im.w + x) * 4, c = cel[Math.min(gh - 1, ((y * gh) / im.h) | 0) * gw + Math.min(gw - 1, ((x * gw) / im.w) | 0)], p = oklab(im.data[i], im.data[i + 1], im.data[i + 2]); c[0] += p[0]; c[1] += p[1]; c[2] += p[2]; c[3]++; }
  const med = cel.map((c) => [c[0] / c[3], c[1] / c[3], c[2] / c[3]]), borda = fundo(im).cor;
  const mapa = med.map((c, i) => {
    const x = i % gw, y = (i / gw) | 0; let viz = 0, n = 0;
    for (const r of [1, 3]) for (const [dx, dy] of [[r, 0], [-r, 0], [0, r], [0, -r]]) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < gw && Y < gh) { viz += dist(c, med[Y * gw + X]); n++; } }
    return (viz / n + 0.7 * dist(c, borda)) * (1 - 0.35 * Math.hypot((x - gw / 2) / gw, (y - gh / 2) / gh));
  });
  const max = Math.max(...mapa, 1e-6), v = mapa.map((m) => m / max); let sx = 0, sy = 0, st = 0;
  v.forEach((p, i) => { const q = p ** 3; sx += q * ((i % gw) + 0.5); sy += q * (((i / gw) | 0) + 0.5); st += q; });
  const linhas = Array.from({ length: gh }, (_, y) => v.slice(y * gw, (y + 1) * gw).reduce((a, b) => a + b, 0) / gw);
  return { gw, gh, mapa: v, foco: { x: sx / st / gw, y: sy / st / gh }, linhas, concentracao: 1 - v.reduce((a, b) => a + b, 0) / v.length };
}

/** Cor da borda e quanto ela é uniforme (animação de fundo liso tem uniformidade alta). */
export function fundo(im) {
  const b = [], por = (x, y) => { const i = (y * im.w + x) * 4; b.push(oklab(im.data[i], im.data[i + 1], im.data[i + 2])); };
  for (let x = 0; x < im.w; x += 2) { por(x, 1); por(x, im.h - 2); } for (let y = 0; y < im.h; y += 2) { por(1, y); por(im.w - 2, y); }
  const med = [0, 1, 2].map((k) => b.map((p) => p[k]).sort((x, y) => x - y)[b.length >> 1]);
  return { cor: med, uniforme: b.filter((p) => dist(p, med) < 0.07).length / b.length };
}

/** Recorte do assunto por diferença de cor com o fundo. Só vale quando o fundo é liso; senão devolve null. */
export function mascara(im) {
  const f = fundo(im); if (f.uniforme < 0.55) return null;
  const { w, h } = im, bruto = new Uint8Array(w * h); let n = 0;
  for (let i = 0; i < w * h; i++) if (dist(oklab(im.data[i * 4], im.data[i * 4 + 1], im.data[i * 4 + 2]), f.cor) > 0.11) { bruto[i] = 1; n++; }
  if (n < w * h * 0.03 || n > w * h * 0.75) return null;
  // Fica com os corpos grandes: remove sujeira e preenche buracos fechados (olhos, furos).
  const rot = new Int32Array(w * h), tam = [0]; let id = 0;
  const encher = (s, val) => { id++; let c = 0; const p = [s]; rot[s] = id; let toca = false; while (p.length) { const i = p.pop(), x = i % w, y = (i / w) | 0; c++; if (!x || !y || x === w - 1 || y === h - 1) toca = true; for (const j of [x && i - 1, x < w - 1 && i + 1, y && i - w, y < h - 1 && i + w]) if (j !== false && j !== 0 && !rot[j] && bruto[j] === val) { rot[j] = id; p.push(j); } } tam[id] = { c, toca, val }; };
  for (let i = 0; i < w * h; i++) if (!rot[i]) encher(i, bruto[i]);
  const maior = Math.max(...tam.slice(1).filter((t) => t.val).map((t) => t.c)), alfa = new Uint8ClampedArray(w * h); let x0 = w, y0 = h, x1 = 0, y1 = 0, area = 0;
  for (let i = 0; i < w * h; i++) { const t = tam[rot[i]]; if ((t.val && t.c > maior * 0.12) || (!t.val && !t.toca)) { alfa[i] = 255; area++; const x = i % w, y = (i / w) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
  return { w, h, alfa, caixa: { x: x0 / w, y: y0 / h, w: (x1 - x0 + 1) / w, h: (y1 - y0 + 1) / h }, area: area / (w * h), tocaBorda: x0 < 2 || x1 > w - 3 };
}

/** Estilo visual por medida, sem IA. Só afirma o que os números sustentam. */
export function estiloMedido(medidas, pal) {
  const liso = medidas.reduce((s, m) => s + m.liso, 0) / medidas.length, cores = pal.filter((c) => c.parte > 0.03).length;
  if (liso > 0.86 && cores <= 6) return { nome: 'Animação ou arte gráfica de cor chapada', base: `${Math.round(liso * 100)}% da imagem é lisa, com ${cores} cor(es) dominante(s)`, confianca: 'média' };
  if (liso < 0.45) return { nome: 'Imagem com textura (filmagem, pintura ou 3D detalhado)', base: `Só ${Math.round(liso * 100)}% da imagem é lisa`, confianca: 'baixa' };
  return { nome: 'Misto: áreas lisas com sombreamento', base: `${Math.round(liso * 100)}% da imagem é lisa`, confianca: 'baixa' };
}

/** Classificação com vetores do CLIP: média entre quadros, só devolve o que se destaca do restante. */
export function classificar(vetores, rotulos) {
  const dec = (b64) => { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); const v = new Int16Array(u.buffer), n = Math.hypot(...v); return Array.from(v, (x) => x / n); };
  const saida = {};
  for (const [g, itens] of Object.entries(rotulos)) {
    const sim = itens.map((it) => { const t = dec(it.v); return vetores.map((v) => v.reduce((s, x, i) => s + x * t[i], 0)); });
    const prob = vetores.map((_, k) => { const e = sim.map((s) => Math.exp(100 * s[k])), t = e.reduce((a, b) => a + b, 0); return e.map((x) => x / t); });
    saida[g] = itens.map((it, i) => ({ nome: it.nome, nicho: it.nicho, media: prob.reduce((s, p) => s + p[i], 0) / vetores.length, pico: Math.max(...prob.map((p) => p[i])) })).sort((a, b) => b.media - a.media);
  }
  return saida;
}
