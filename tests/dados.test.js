import test from 'node:test';
import assert from 'node:assert/strict';
import { aprender, testeAB, horarios, num, oQueFalta } from '../public/analytics/metricas.js';
import { importar, lerData } from '../public/analytics/importar.js';
import { progresso, diasParaVirada, FONTES, metas } from '../public/monetization-engine/politicas.js';
import { avaliarElegibilidade } from '../public/monetization-engine/elegibilidade.js';
import { rascunhar, interpretarResposta, PLATAFORMAS } from '../public/caption-engine/motor.js';
import { hashtagsDe, revisar } from '../public/quality-control/revisor.js';
import { reconhecerNicho } from '../public/audience-intelligence/nichos.js';
import { lerGancho } from '../public/audience-intelligence/atencao.js';
import { sugerirAfiliados } from '../public/affiliate-strategy/index.js';
import { validarTendencia, vencida } from '../public/trend-research/index.js';
import { promptLegendas, promptsCapa } from '../public/prompt-library/index.js';
import { propor, papeis, ajustar } from '../public/cover-engine/propostas.js';
import { textosDeCapa, revisarTextoCapa } from '../public/cover-engine/textos.js';
import { extrairAtivos } from '../public/caption-engine/ativos.js';
import { DIRECOES, FONTES as LETRAS } from '../public/art-direction/direcoes.js';
import { NICHOS } from '../public/audience-intelligence/nichos.js';
import { contraste, deHex } from '../public/video-analyzer/visao.js';
import { PRECO, GATO, trechosDe } from './amostras.js';
const projeto = (t) => { const trechos = trechosDe(t); return { trechos, contexto: {}, nicho: reconhecerNicho(t), gancho: lerGancho(trechos), video: { duracao: 36, largura: 1080, altura: 1920 }, visual: { paleta: [{ hex: '#080808', luz: 0.1, croma: 0, parte: 0.8 }, { hex: '#cb1923', luz: 0.5, croma: 0.2, parte: 0.1 }, { hex: '#d8d5cf', luz: 0.87, croma: 0.01, parte: 0.1 }] } }; };

test('rascunho local: quatro textos diferentes, aprovados pelo revisor e sem #COISMO', () => {
  for (const t of [PRECO, GATO]) {
    const r = rascunhar(projeto(t)), txt = [r.facebook.texto, r.instagram.texto, r.tiktok.texto, r.youtube.titulo]; assert.equal(new Set(txt).size, 4);
    for (const p of PLATAFORMAS) assert.deepEqual(r[p.id].problemas.filter((x) => x.nivel === 'erro'), [], p.id);
    assert.ok(!/coismo/i.test(JSON.stringify(r))); assert.ok(r.youtube.alternativas.length >= 2); assert.ok(r.youtube.titulo.length <= 100);
  }
});
test('hashtags têm relação com o assunto e não escorregam para política', () => { const h = hashtagsDe(rascunhar(projeto(PRECO)).instagram.texto).join(' '); assert.ok(!/#esquerda|#cinco/.test(h), h); assert.match(h, /consumo/); });
test('sem conteúdo suficiente, o motor recusa em vez de inventar', () => assert.throws(() => rascunhar({ ...projeto(PRECO), trechos: [{ ini: 0, fim: 1, texto: 'Olha.' }] }), /Preciso de/));
test('segunda rodada muda o texto', () => assert.notEqual(rascunhar(projeto(PRECO), { giro: 1 }).youtube.titulo, rascunhar(projeto(PRECO)).youtube.titulo));
test('resposta externa é validada', () => {
  assert.throws(() => interpretarResposta('desculpe')); assert.throws(() => interpretarResposta('{"x":1}')); assert.throws(() => interpretarResposta('{"youtube":{"titulo":"a"'));
  const r = interpretarResposta('Aqui: ```json\n{"tiktok":{"texto":"oi"},"youtube":{"titulo":"T","tags":["a",3,null]}}\n```'); assert.equal(r.legendas.tiktok.texto, 'oi'); assert.deepEqual(r.legendas.youtube.tags, ['a']);
});
test('prompt leva regras, roteiro e formato', () => { const p = promptLegendas(projeto(PRECO), { aprendizados: ['x'] }); for (const s of ['#COISMO', '<roteiro>', 'JSON', 'YOUTUBE', 'TIKTOK']) assert.ok(p.includes(s)); const c = promptsCapa(projeto(PRECO), ['A', 'B', 'C']); assert.equal(new Set(c).size, 3); });
test('três capas diferentes em conceito, letra e texto; variação muda', () => {
  const a = extrairAtivos(projeto(PRECO)), base = { quadros: [0, 1, 2, 3].map((i) => ({ nota: 1 - i / 10, recortavel: true, area: 0.2 })), pal: projeto(PRECO).visual.paleta, nichoId: 'financas', semente: 'x', textos: textosDeCapa(a) }, p = propor(base), q = propor({ ...base, giro: 1 });
  for (const k of ['tratamento', 'fonte', 'texto', 'quadro']) assert.equal(new Set(p.map((x) => x[k])).size, 3, k); assert.notEqual(p[1].tratamento, q[1].tratamento);
  const rec = propor({ ...base, recentes: [p[1]] }); assert.notEqual(rec[1].tratamento, p[1].tratamento);
  assert.ok(contraste(deHex(ajustar('#cb1923', '#080808')), deHex('#080808')) >= 4.5); assert.ok(papeis([]).fundo);
});
test('todo nicho tem direção de arte própria e fontes válidas', () => { for (const id of Object.keys(NICHOS)) { assert.ok(DIRECOES[id], id); assert.equal(new Set(DIRECOES[id].fontes).size, 3); DIRECOES[id].fontes.forEach((f) => assert.ok(LETRAS[f], f)); } assert.equal(new Set(Object.values(DIRECOES).map((d) => d.fontes.join())).size, Object.keys(DIRECOES).length); });
test('texto de capa rejeita usuário e hashtag', () => assert.equal(revisarTextoCapa('@coismo #x').filter((p) => p.nivel === 'erro').length, 2));

const post = (i, o) => ({ id: String(i), plataforma: 'tiktok', data: '2026-11-0' + ((i % 7) + 1), hora: '19:00', views: 1000 + i, ...o });
test('sem amostra mínima não há aprendizado', () => { const l = [1, 2, 3].map((i) => post(i, { gancho: 'pergunta' })); assert.deepEqual(aprender(l), []); assert.equal(oQueFalta(l)[0].falta, 5); assert.equal(horarios(l, 'tiktok').pronto, false); });
test('padrão real é encontrado e ruído não', () => {
  const l = Array.from({ length: 16 }, (_, i) => post(i, { gancho: i % 2 ? 'pergunta' : 'cena', views: (i % 2 ? 5000 : 1000) + i * 13 })), a = aprender(l); assert.ok(a.some((x) => x.grupo === 'pergunta' && x.diferenca > 2 && x.forca === 'consistente'));
  assert.equal(aprender(Array.from({ length: 16 }, (_, i) => post(i, { gancho: i % 2 ? 'a' : 'b', views: 1000 }))).length, 0);
});
test('teste A/B', () => { assert.match(testeAB({ aTotal: 5000, aSim: 200, bTotal: 5000, bSim: 300 }).veredito, /B venceu/); assert.match(testeAB({ aTotal: 5000, aSim: 200, bTotal: 5000, bSim: 205 }).veredito, /Empate/); assert.ok(testeAB({ aTotal: 50, aSim: 2, bTotal: 50, bSim: 9 }).pouco); assert.ok(testeAB({ aTotal: 5, aSim: 9, bTotal: 5, bSim: 1 }).erro); });
test('números brasileiros e americanos', () => { assert.equal(num('1.234'), 1234); assert.equal(num('1.234,56'), 1234.56); assert.equal(num('1,234'), 1234); assert.equal(num('45,2%'), 45.2); assert.equal(num(''), null); assert.equal(num('abc'), null); });
test('importa CSV em português e em inglês', () => {
  const a = importar('Título do vídeo;Data de publicação;Visualizações;Compartilhamentos;Coisa\n"Preço; 99";12/11/2026 19:30;1.200;30;x\nTotal;;9999;;', 'youtube'); assert.equal(a.posts.length, 1); assert.equal(a.posts[0].titulo, 'Preço; 99'); assert.equal(a.posts[0].data, '2026-11-12'); assert.equal(a.posts[0].views, 1200); assert.deepEqual(a.ignoradas, ['Coisa']);
  assert.equal(importar('Video title,Video publish time,Views\nX,"Nov 3, 2026",10', 'youtube').posts[0].data, '2026-11-03'); assert.throws(() => importar('a,b\n1,2', 'youtube'), /visualizações/); assert.equal(lerData('99/99/2026').data, undefined);
});
test('metas mudam na data certa e não inventam progresso', () => {
  const alvo = (d) => metas(new Date(d)).find((m) => m.id === 'yt-shorts').requisitos[1].alvo; assert.equal(alvo('2027-01-31T12:00:00'), 10e6); assert.equal(alvo('2027-02-01T12:00:00'), 20e6);
  assert.equal(progresso({})[0].requisitos[0].valor, null); assert.equal(progresso({ ytInscritos: 500 })[0].requisitos[0].fracao, 0.5); assert.ok(diasParaVirada(new Date('2026-12-22T12:00:00')) >= 40);
  for (const m of metas()) for (const f of m.fontes) assert.ok(FONTES[f]?.url.startsWith('https://'), f);
});
test('elegibilidade aponta duração, repetição e assunto sensível', () => {
  const b = { duracao: 36, largura: 1080, altura: 1920, cortes: [], movimentoMedio: 0.03, texto: PRECO, nicho: 'financas' }, r = avaliarElegibilidade({ ...b, anteriores: [{ titulo: 'Clone', texto: PRECO }] }); assert.ok(r.some((x) => x.nivel === 'risco' && /Clone/.test(x.detalhe))); assert.ok(r.some((x) => /Creator Rewards/.test(x.titulo) && x.nivel === 'atencao')); assert.ok(r.some((x) => /sensível/.test(x.titulo)));
  assert.ok(avaliarElegibilidade({ ...b, movimentoMedio: 0.001 }).some((x) => /apresentação de imagens/.test(x.titulo)));
});
test('afiliado só quando combina', () => { const v = [{ nome: 'Arranhador para gato' }, { nome: 'Batom vermelho' }], r = sugerirAfiliados(GATO, v); assert.deepEqual(r.daVitrine.map((x) => x.item.nome), ['Arranhador para gato']); assert.equal(sugerirAfiliados('Um rei perdeu a coroa.', v).daVitrine.length, 0); });
test('tendência exige fonte e data', () => { assert.ok(validarTendencia({ assunto: 'x', url: 'nada', data: '2026-12-01' })); assert.ok(validarTendencia({ assunto: 'x', url: 'javascript:alert(1)', data: '2026-12-01' })); assert.equal(validarTendencia({ assunto: 'x', url: 'https://g1.globo.com/a', data: '2026-12-01' }, new Date('2026-12-22')), null); assert.ok(vencida({ data: '2026-11-01' }, new Date('2026-12-22'))); });
test('limites por plataforma', () => assert.ok(revisar('a'.repeat(101), 'youtube-titulo').problemas.some((p) => p.regra === 'tamanho')));
