import test from 'node:test';
import assert from 'node:assert/strict';
import { termosChave, frases, semelhanca } from '../public/audience-intelligence/texto.js';
import { reconhecerNicho } from '../public/audience-intelligence/nichos.js';
import { lerGancho, lerGatilhos, lerRitmo, lerPotenciais } from '../public/audience-intelligence/atencao.js';
import { revisar, numeros } from '../public/quality-control/revisor.js';
import { PRECO, GATO, trechosDe } from './amostras.js';

test('termos-chave saem do próprio roteiro', () => {
  const t = termosChave(PRECO, 8).map((x) => x.chave);
  assert.ok(t.some((x) => x.includes('preco')), t.join('|'));
  assert.ok(t.includes('digito da esquerda'), t.join('|'));
});
test('separa frases', () => assert.equal(frases('Um. Dois? Três!').length, 3));
test('reconhece nicho com evidência', () => {
  const p = reconhecerNicho(PRECO), g = reconhecerNicho(GATO);
  assert.equal(p.id, 'financas'); assert.equal(p.sub, 'Psicologia do consumo');
  assert.equal(g.id, 'animais'); assert.equal(g.sub, 'Gatos');
  assert.ok(g.ranking[0].evidencias.includes('gato'));
});
test('não inventa nicho quando falta texto', () => {
  assert.equal(reconhecerNicho('olha só isso aqui').id, null);
  assert.equal(reconhecerNicho('').confianca, 'insuficiente');
});
test('gancho por contradição é reconhecido e saudação é penalizada', () => {
  const bom = lerGancho(trechosDe(PRECO)), ruim = lerGancho([{ ini: 1.5, fim: 4, texto: 'Oi gente, hoje eu vou falar de um assunto que muita gente pediu aqui nos comentários do canal.' }]);
  assert.ok(bom.tipos.some((t) => t.id === 'contradicao')); assert.ok(bom.nota > ruim.nota + 25);
});
test('sem fala, a nota do gancho é nula e não inventada', () => assert.equal(lerGancho([]).nota, null));
test('viradas, laços e silêncios são localizados', () => {
  const tr = trechosDe(PRECO); tr.at(-1).ini += 3; tr.at(-1).fim += 3;
  const r = lerRitmo(tr, [], [], 45);
  assert.ok(r.momentos.some((m) => m.tipo === 'laco')); assert.ok(r.momentos.some((m) => m.titulo === 'Silêncio'));
  assert.equal(r.curva.length, 45);
  assert.equal(lerPotenciais({ trechos: tr, gatilhos: lerGatilhos(tr), gancho: lerGancho(tr), ritmo: r, nicho: reconhecerNicho(PRECO), duracao: 45 }).length, 5);
});
test('lê números por extenso', () => {
  assert.deepEqual([...numeros('noventa e nove reais em dois mil e cinco')], [99, 2005]);
  assert.ok(numeros('1.250,50').has(1250.5));
});
const ctx = { base: PRECO, vocabulario: 'dinheiro consumo' };
const regras = (t, d = 'instagram', c = ctx) => revisar(t, d, c).problemas.map((p) => p.regra);
test('revisor barra o que foi proibido', () => {
  assert.ok(regras('Olha isso #COISMO').includes('hashtag-proibida'));
  assert.ok(regras('Olha isso #Coísmo').includes('hashtag-proibida'));
  assert.ok(regras('Preço estranho #fyp').includes('hashtag-solta'));
  assert.ok(regras('Você não vai acreditar nesse preço').includes('cliche'));
  assert.ok(regras('Marque um amigo que compra assim').includes('isca'));
  assert.ok(regras('Comente SIM se concorda').includes('isca'));
  assert.ok(regras('Método infalível para economizar').includes('promessa'));
  assert.ok(regras('Preço 😀😀😀').includes('emojis'));
  assert.ok(regras('87% das pessoas caem no preço').includes('numero-sem-lastro'));
  assert.ok(regras('Preço #preco #consumo #compras #valor #dinheiro #leitura').includes('hashtags'));
});
test('revisor aceita texto legítimo', () => {
  assert.deepEqual(regras('O preço de R$ 99 mira o seu primeiro olhar. Em qual compra você só percebeu depois? #preços #consumo'), []);
});
test('repetição entre vídeos é barrada', () => {
  assert.ok(semelhanca(PRECO, PRECO) === 1);
  assert.ok(regras('O preço foi feito para o seu olho parar', 'tiktok', { ...ctx, anteriores: ['O preço foi feito para o seu olho parar aqui'] }).includes('repeticao'));
});
