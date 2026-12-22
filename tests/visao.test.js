import test from 'node:test';
import assert from 'node:assert/strict';
import { paleta, mudanca, interesse, mascara, contraste, deHex, medir } from '../public/video-analyzer/visao.js';
const W = 90, H = 160;
function img(fundo, pinta = () => null) { const d = new Uint8ClampedArray(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) d.set([...(pinta(x, y) || fundo), 255], (y * W + x) * 4); return { data: d, w: W, h: H }; }
const circulo = (cx, cy, r, cor) => (x, y) => (Math.hypot(x - cx, y - cy) < r ? cor : null);
test('paleta encontra as cores reais e é estável', () => {
  const im = img([8, 8, 8], circulo(45, 80, 25, [203, 25, 35])), p = paleta(im);
  assert.ok(p.some((c) => { const [r, g, b] = deHex(c.hex); return r > 180 && g < 60 && b < 70; }));
  assert.deepEqual(p, paleta(im));
});
test('foco de interesse vai para o objeto', () => { const f = interesse(img([240, 240, 230], circulo(65, 40, 14, [20, 40, 160]))).foco; assert.ok(f.x > 0.6 && f.y < 0.36, JSON.stringify(f)); });
test('recorte acha o objeto em fundo liso e se recusa em fundo ruidoso', () => {
  const m = mascara(img([240, 240, 230], circulo(45, 80, 25, [20, 40, 160])));
  assert.ok(m && Math.abs(m.caixa.w - 50 / 90) < 0.05);
  let s = 1; assert.equal(mascara(img([0, 0, 0], () => { s = (s * 16807) % 2147483647; return [s % 255, (s >> 8) % 255, (s >> 16) % 255]; })), null);
});
test('mudança é zero entre iguais e alta entre opostos', () => { const a = img([0, 0, 0]), b = img([255, 255, 255]); assert.equal(mudanca(a, a), 0); assert.equal(mudanca(a, b), 1); assert.ok(medir(a).liso === 1); });
test('contraste segue a fórmula da WCAG', () => assert.equal(Math.round(contraste([0, 0, 0], [255, 255, 255])), 21));
