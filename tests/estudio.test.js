import test from 'node:test'; import assert from 'node:assert/strict';
globalThis.Path2D ??= class { constructor() {} moveTo() {} lineTo() {} closePath() {} arc() {} ellipse() {} roundRect() {} };
globalThis.addEventListener ??= () => {};
const { dividir, filmeDeRoteiro, filmeDeFalas, escalar, promptRoteiro, tempoDe } = await import('../public/stories/direcao.js');
const { curva, estado, novoElemento, novoFilme, novaCena, cenaEm, duracao, legendaEm, palavraForte } = await import('../public/animation/cena.js');
const { EXPRESSOES, poseDe, misturar, NEUTRO } = await import('../public/characters/coisinho.js');
const { INICIAIS, posePessoa, rosto, novaPessoa } = await import('../public/characters/gente.js');
const { lerConversa } = await import('../public/animation/conversa.js');
const { h } = await import('../public/dashboard/ui.js');
test('Coisinho tem as 14 expressões pedidas', () => { for (const e of ['curioso', 'assustado', 'desconfiado', 'ironico', 'confuso', 'investigativo', 'surpreso', 'pensativo', 'revoltado', 'rindo', 'narrando', 'apontando', 'correndo', 'reagindo']) { assert.ok(EXPRESSOES[e]?.nome, e); assert.ok(poseDe(e)); } });
test('mistura de poses não produz número inválido', () => { const p = misturar(poseDe('curioso'), poseDe('assustado'), 0.5); for (const v of Object.values(p)) if (typeof v === 'number') assert.ok(Number.isFinite(v)); assert.ok(NEUTRO); });
test('roteiro vira cenas com duração de fala', () => { const f = filmeDeRoteiro('Você acha que R$ 99 é um preço?\nA loja quer que você nunca pense em cem reais.', 'x'); assert.equal(f.cenas.length, 2); assert.ok(f.cenas[0].dur >= 1.4); assert.equal(f.cenas[0].elementos[1].texto, 'R$ 99'); assert.throws(() => filmeDeRoteiro('  ', 'x')); });
test('diálogo põe a pessoa certa em cena e limpa a legenda', () => { const f = escalar(filmeDeRoteiro('Nina: Você leu a mensagem que mandei ontem?\nBeto: Que mensagem, eu nem vi o celular.\nCoisinho: Ele viu sim, eu estava olhando.', 'x'), INICIAIS(), { estilo: 'blocos' }); const quem = f.cenas.map((c) => c.elementos.filter((e) => e.tipo === 'pessoa' || e.tipo === 'coisinho').at(-1)); assert.equal(quem[0].pessoa, 'nina'); assert.equal(quem[1].pessoa, 'beto'); assert.equal(quem[2].tipo, 'coisinho'); assert.equal(quem[0].estilo, 'blocos'); assert.ok(!f.cenas.some((c) => /^(Nina|Beto|Coisinho):/.test(c.legenda))); assert.equal(f.cenas[1].elementos.filter((e) => e.tipo === 'pessoa').length, 2); });
test('sem nome no roteiro, quem conta é o escolhido', () => { const t = 'A geladeira abre sozinha de noite.\nNinguém na casa admite que comeu o pudim.'; assert.ok(escalar(filmeDeRoteiro(t, 'x'), INICIAIS(), { quem: 'tuca' }).cenas.every((c) => c.elementos.some((e) => e.pessoa === 'tuca'))); assert.ok(escalar(filmeDeRoteiro(t, 'x'), INICIAIS(), {}).cenas.every((c) => c.elementos[0].tipo === 'coisinho')); });
test('narração transcrita manda no tempo das cenas', () => { const f = filmeDeFalas([{ ini: 0.2, fim: 2.4, texto: 'Primeira fala longa aqui' }, { ini: 2.6, fim: 5, texto: 'Segunda fala longa aqui' }], 5.5, 'x'); assert.ok(Math.abs(duracao(f) - 5.5) < 0.05); assert.equal(legendaEm(f, f.cenas[0], 0, 0.5, 0.5).startsWith('Primeira'), true); });
test('quadros-chave interpolam posição e chegam ao fim', () => { const e = novoElemento('coisinho', { x: 0, chaves: [{ t: 1, x: 1, y: 0.8, escala: 1, giro: 0, expressao: 'rindo', ritmo: 'reto' }] }); assert.ok(Math.abs(estado(e, 0.5).x - 0.5) < 1e-6); assert.equal(estado(e, 2).x, 1); assert.equal(estado(e, 2).expressao, 'rindo'); for (const t of ['suave', 'elastico', 'reto', 'seco']) { assert.equal(curva(0, t), 0); assert.equal(curva(1, t), 1); } });
test('cena no tempo respeita as bordas', () => { const f = novoFilme(); f.cenas = [novaCena({ dur: 2 }), novaCena({ dur: 3 })]; assert.equal(cenaEm(f, 1.99).i, 0); assert.equal(cenaEm(f, 2).i, 1); assert.equal(cenaEm(f, 99).i, 1); });
test('poses do elenco são finitas em todos os movimentos', () => { for (const m of ['parado', 'falando', 'andando', 'acenando', 'dancando', 'pulando', 'celular']) for (const e of Object.keys(EXPRESSOES)) for (const v of Object.values(posePessoa(e, { t: 1.37, mov: m, fala: 0.4 }))) assert.ok(Number.isFinite(v)); assert.ok(rosto('nao-existe').ab); assert.notEqual(novaPessoa().id, novaPessoa().id); });
test('conversa separa quem fala, resposta e aviso', () => { const l = lerConversa('Ana: oi\neu: oi: tudo?\nsábado'); assert.deepEqual(l.map((x) => [!!x.eu, !!x.aviso, x.txt]), [[false, false, 'oi'], [true, false, 'oi: tudo?'], [false, true, 'sábado']]); });
test('destaque prefere número e ignora palavra vazia', () => { assert.equal(palavraForte('custa R$ 99 hoje'), 'R$ 99'); assert.equal(palavraForte('ela escondeu tudo'), 'escondeu'); assert.equal(palavraForte('eu vi um pé'), null); });
test('a tela escapa qualquer texto digitado', () => { assert.equal(String(h`<b>${'<img src=x onerror=1>'}</b>`).includes('<img'), false); });
test('pedido de roteiro proíbe inventar e não usa a hashtag da marca', () => { const s = promptRoteiro({ ideia: 'x' }, 'mito'); assert.match(s, /Não invente fatos/); assert.doesNotMatch(s, /#coismo/i); assert.ok(dividir('Uma frase boa. Outra frase boa aqui.').length >= 1); assert.ok(tempoDe('a') >= 1.4); });

test('roupas novas desenham em todas as expressões e fichas antigas continuam valendo', async () => {
  const { novaPessoa, posePessoa, desenharPessoa, ROUPAS, CALCAS, TENIS } = await import('../public/characters/gente.js'); const { EXPRESSOES } = await import('../public/characters/coisinho.js');
  const c = new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
  for (const roupa in ROUPAS) for (const calca in CALCAS) for (const tenis in TENIS) for (const e in EXPRESSOES) desenharPessoa(c, novaPessoa({ roupa, calca, tenis }), posePessoa(e, { t: 0.7 }), {});
  const velha = novaPessoa(); delete velha.calca; delete velha.tenis; desenharPessoa(c, velha, posePessoa('curioso'), {});
});
test('guarda-chuva cobre quem está embaixo, acompanha o espelho e a chuva tem opções na tela', async () => {
  const { abrigo, choveEm, CLIMAS } = await import('../public/animation/clima.js'), el = novoElemento('pessoa', { mov: 'guardachuva', guarda: { dx: 150, tam: 1 } }), s = { x: 0.34, y: 0.9 };
  const a = abrigo(el, s, 1080, 1920, 0.8), b = abrigo({ ...el, espelho: true }, s, 1080, 1920, 0.8); assert.ok(a.x > 0.34 * 1080 && b.x < 0.34 * 1080); assert.ok(a.x - a.r > 0.34 * 1080 - 104 * 0.8, 'o ombro de fora fica na chuva'); assert.ok(a.y < 0.9 * 1920 - 700);
  assert.ok(choveEm({ clima: 'chuva' }) && !choveEm({})); assert.ok(Object.keys(CLIMAS).length >= 4); assert.equal(posePessoa('narrando', { mov: 'guardachuva' }).cD, 130);
});
test('trilha e chuva entram na mixagem mesmo sem narração', async () => { const { temAmbiente } = await import('../public/animation/som.js'), f = novoFilme(); assert.equal(temAmbiente(f), false); f.trilha = 'leve'; assert.ok(temAmbiente(f)); f.trilha = ''; f.cenas[0].clima = 'chuva'; assert.ok(temAmbiente(f)); });
test('cenários de percepção desenham, têm frente quando precisam e os efeitos marcados entram na mixagem', async () => {
  const { CENARIOS } = await import('../public/animation/cenarios.js'), { SISTEMA } = await import('../public/animation/cenarios-sistema.js'), { efeitosDe, SONS, TRILHAS } = await import('../public/animation/som.js');
  const c = new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
  for (const k in SISTEMA) { assert.ok(CENARIOS[k]?.nome); CENARIOS[k].desenhar(c, 1.3); CENARIOS[k].frente?.(c, 1.3); } assert.ok(CENARIOS.jantar.frente);
  assert.deepEqual(efeitosDe({ som: 'grave', sons: [[1, 'falha']] }), [[0.01, 'grave'], [1, 'falha']]); assert.deepEqual(efeitosDe({ som: '' }), []); assert.ok(SONS.falha && TRILHAS.sistema);
});
test('fone de ouvido desenha nos ouvidos e no pescoço, e os sons novos existem', async () => {
  const { desenharPessoa, posePessoa, novaPessoa, FONES } = await import('../public/characters/gente.js'), { SONS } = await import('../public/animation/som.js');
  const conta = (fone) => { let n = 0; const c = new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => { if (k === 'stroke') n++; }), set: (o, k, v) => { o[k] = v; return true; } }); desenharPessoa(c, novaPessoa({ fone }), posePessoa('rindo', { t: 1 }), {}); return n; };
  for (const k of ['posto', 'pescoco']) { assert.ok(FONES[k]); assert.ok(conta(k) > conta('')); }
  for (const k of ['coracao', 'rebobina', 'estatica']) assert.ok(SONS[k]);
});
test('a sala de espera muda só o que a cena manda e o relógio anda para trás', async () => {
  const { SISTEMA } = await import('../public/animation/cenarios-sistema.js');
  const grava = (g, cena) => { const p = []; const c = new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : (...a) => { p.push([k, ...a.filter((x) => typeof x === 'number').map((x) => +x.toFixed(2))].join()); }), set: (o, k, v) => { o[k] = v; if (k === 'fillStyle' && typeof v === 'string') p.push(v); return true; } }); SISTEMA.espera.desenhar(c, g, cena); SISTEMA.espera.frente(c, g, cena); return p; };
  const base = grava(1, { t: 1, dur: 4 }); assert.deepEqual(base, grava(1, { t: 1, dur: 4, sala: {} }));
  for (const sala of [{ quadro: 1 }, { sofa: '#22b573' }, { noite: 1 }, { peixe: 1 }, { porta: 1 }, { pisca: [1] }]) assert.notDeepEqual(grava(1, { t: 1, dur: 4, sala }), base, JSON.stringify(sala));
  assert.notDeepEqual(grava(9, { t: 1, dur: 4 }), base);
});
