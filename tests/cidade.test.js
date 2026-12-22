import test from 'node:test'; import assert from 'node:assert/strict';
globalThis.Path2D ??= class { constructor() { return new Proxy(this, { get: () => () => {} }); } };
const tela = (p) => new Proxy({}, { get: (o, k) => (k in o ? o[k] : /Gradient$/.test(k) ? () => ({ addColorStop() {} }) : k === 'measureText' ? () => ({ width: 10 }) : (...a) => { p.push([k, ...a.filter((x) => typeof x === 'number').map((x) => +x.toFixed(2))].join()); }), set: (o, k, v) => { o[k] = v; if (typeof v === 'string') p.push(v); return true; } });
test('a pele fica verde, a orelha escapa do pó e a chuva começa pela testa', async () => {
  const { tom, VERDE, PELES, novaPessoa, desenharPessoa, posePessoa } = await import('../public/characters/gente.js'), g = novaPessoa({ pele: 'p1' });
  assert.equal(tom(g), PELES.p1); assert.equal(tom({ ...g, verde: 1 }), VERDE); assert.notEqual(tom({ ...g, verde: 0.5 }), VERDE);
  assert.equal(tom({ ...g, escorre: 0.5 }, true), PELES.p1); assert.equal(tom({ ...g, escorre: 1 }, true), VERDE);
  const usa = (o) => { const p = []; desenharPessoa(tela(p), { ...g, ...o }, posePessoa('curioso', { t: 1 }), {}); return p.includes(VERDE); };
  assert.ok(!usa({})); assert.ok(usa({ orelha: 1 })); assert.ok(!usa({ orelha: 1, tapada: true })); assert.ok(usa({ escorre: 0.3 }));
});
test('valores da ficha mudam no tempo da cena', async () => { const { fichaEm } = await import('../public/animation/cena.js'), em = (t) => fichaEm({ verde: [0, 1, 1, 2] }, t).verde; assert.equal(em(0), 0); assert.equal(em(3), 1); assert.ok(em(1.5) > 0.3 && em(1.5) < 0.7); });
test('cenários da cidade obedecem à cena', async () => {
  const { CIDADE } = await import('../public/animation/cenarios-cidade.js'), des = (id, sala, t = 2) => { const p = [], c = tela(p), q = { t, dur: 4, sala }; CIDADE[id].desenhar(c, t, q); CIDADE[id].frente?.(c, t, q); return p.join('|'); };
  for (const id in CIDADE) { assert.ok(CIDADE[id].nome); assert.ok(des(id, {}).length > 100); assert.equal(des(id, {}), des(id, {})); }
  for (const [id, sala] of [['rua', { casa: 'rosa' }], ['rua', { aberta: 1 }], ['rua', { van: [0, 300, 0, 3] }], ['rua', { vento: 1 }], ['janela', { fecha: [3, 4] }], ['padaria', { gato: [9] }], ['portaTeo', { luz: [0, 1] }], ['mao', { dedo: [0, 1] }]]) assert.notEqual(des(id, sala), des(id, {}), id);
});
