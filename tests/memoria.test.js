import test from 'node:test'; import assert from 'node:assert/strict';
globalThis.Path2D ??= class { constructor() { return new Proxy(this, { get: () => () => {} }); } };
const tela = (p) => new Proxy({}, { get: (o, k) => (k in o ? o[k] : /Gradient$/.test(k) ? () => ({ addColorStop() {} }) : k === 'measureText' ? () => ({ width: 10 }) : (...a) => { p.push([k, ...a.filter((x) => typeof x !== 'object').map((x) => (typeof x === 'number' ? +x.toFixed(2) : x))].join()); }), set: (o, k, v) => { o[k] = v; if (typeof v === 'string' || k === 'globalAlpha') p.push(v); return true; } });
const { MEMORIA } = await import('../public/animation/cenarios-memoria.js');
const des = (id, sala, t = 2) => { const p = [], c = tela(p), q = { t, dur: 4, sala }; MEMORIA[id].desenhar(c, t, q); MEMORIA[id].frente?.(c, t, q); return p; };
test('cenários da memória são estáveis e respondem à cena', () => {
  for (const id in MEMORIA) { assert.ok(MEMORIA[id].nome); assert.ok(des(id, {}).length > 3, `${id} vazio`); assert.deepEqual(des(id, {}), des(id, {})); }
  for (const [id, sala] of [['almoco', { frio: 1 }], ['album', { fecha: [0, 1] }], ['album', { buraco: 1 }], ['palcoMemoria', { falta: 1 }], ['vidro', { some: [0] }], ['suspeito', { luz: [0] }], ['suspeito', { dedo: [0] }]]) assert.notDeepEqual(des(id, sala), des(id, {}), id);
});
test('o guarda-sol é azul na lembrança e só fica vermelho quando o narrador engana', () => {
  const tem = (sala, cor, t) => des('praiaMemoria', sala, t).includes(cor); assert.ok(tem({}, '#2f7be0')); assert.ok(!tem({}, '#e5484d')); assert.ok(tem({ sol: 'vermelho' }, '#e5484d')); assert.ok(tem({ muda: [1] }, '#e5484d', 0.5)); assert.ok(!tem({ muda: [1] }, '#e5484d', 2));
});
test('a pesquisa mostra os números publicados: 7 e 16 de 50', () => { const p = des('cinquenta', { conta: [0, 0] }, 3); assert.ok(p.some((x) => String(x).startsWith('fillText,7,'))); assert.ok(p.some((x) => String(x).startsWith('fillText,16,'))); });
