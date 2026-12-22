import { h, st, projeto, novoProjeto, salvarProjeto, abrirProjeto, mexer, gravarJa, recalcular, ir, copiar, tarefa, ponte, avisar, comemorar, render, bd } from '../estudio.js';
import { opcoes } from '../ui.js';
import { ESTRUTURAS, promptRoteiro, dividir, tempoDe, filmeDeRoteiro, escalar } from '../../stories/direcao.js';
import { escreverRoteiro } from '../ponte.js';
import { elenco, pessoaDe } from '../recursos.js';
import { ESTILOS_GENTE } from '../../characters/gente.js';
import { EXPRESSOES } from '../../characters/coisinho.js';
import { CENARIOS } from '../../animation/cenarios.js';
import { duracao, inicioDe } from '../../animation/cena.js';
/** O roteiro vira transcrição provisória: legendas, nicho e gancho já funcionam antes do vídeo existir. */
export function trechosDoFilme(p) { if (p.visual || !p.filme) return; p.trechos = p.filme.falas?.length ? p.filme.falas.map((x) => ({ ...x })) : p.filme.cenas.map((c, i) => ({ ini: inicioDe(p.filme, i), fim: inicioDe(p.filme, i) + c.dur, texto: c.legenda || '' })).filter((t) => t.texto); p.video = { ...p.video, duracao: duracao(p.filme) }; }
const ator = (c) => c.elementos.filter((e) => ['coisinho', 'pessoa'].includes(e.tipo)).at(-1), retrato = (c) => { const a = ator(c); return a.tipo === 'pessoa' ? h`data-pessoa="${JSON.stringify(pessoaDe(a.pessoa))}" data-exp="${a.expressao}"` : h`data-rosto="${a.expressao}"`; };
async function garantir() { if (projeto()) return projeto(); const p = await salvarProjeto(novoProjeto({ ideia: '' })); st.id = p.id; return p; }
export default {
  titulo: 'Coismo Stories', humor: 'pensativo',
  recado: (p) => (p?.roteiro ? 'Li o roteiro. Cada frase já tem cara, lugar e duração.' : 'Uma frase por linha. Eu escolho a expressão, o cenário e o ritmo de cada uma.'),
  tela(p) {
    const est = p?.estrutura || 'mito', E = ESTRUTURAS[est], previa = p?.roteiro?.trim() ? escalar(filmeDeRoteiro(p.roteiro, ''), elenco(), p) : null, pal = p?.roteiro?.trim() ? p.roteiro.trim().split(/\s+/).length : 0;
    return h`<div class="dois"><section class="quadro"><h2>Ideia e roteiro</h2><label for="i1">Ideia</label><textarea id="i1" rows="2" data-c="ideia">${p?.ideia || ''}</textarea>
    <label for="i2">Estrutura da história</label><select id="i2" data-c="estrutura">${opcoes(ESTRUTURAS, est)}</select><p class="nota">Serve para ${E.serve}. ${E.passos.join('. ')}.</p>
    <div class="campos"><div><label for="i4">Quem conta</label><select id="i4" data-c="quem">${opcoes({ coisinho: 'Coisinho', ...Object.fromEntries(elenco().map((g) => [g.id, g.nome])) }, p?.quem || 'coisinho')}</select></div><div><label for="i5">Estilo das pessoas</label><select id="i5" data-c="estilo">${opcoes(ESTILOS_GENTE, p?.estilo || 'desenho')}</select></div></div><p class="nota">Para diálogo, comece a linha com o nome: "${elenco()[0]?.nome || 'Nina'}: você jura?". <button class="bt p" data-a="ir" data-v="personagens">Criar personagens</button></p>
    <div class="linha">${ponte.sample ? h`<button class="bt f" data-a="escrever">Escrever com o Claude</button>` : ''}<button class="bt" data-a="prompt">Copiar pedido para ChatGPT, Claude ou Muse</button></div>
    <label for="i3">Roteiro, uma frase por linha</label><textarea id="i3" rows="12" data-c="roteiro" placeholder="Cole ou escreva aqui.">${p?.roteiro || ''}</textarea><p class="nota">${pal ? `${pal} palavras, cerca de ${Math.round(duracao(previa))} segundos.` : 'Entre 90 e 150 palavras rendem de 35 a 60 segundos.'} O pedido proíbe inventar fatos: o que faltar volta marcado como [conferir].</p>${/\[conferir/i.test(p?.roteiro || '') ? h`<p class="faixa">O roteiro tem trechos marcados com [conferir]. Resolva antes de animar.</p>` : ''}</section>
    <section class="quadro b c"><h2>Como eu enxergo a história</h2>${previa ? h`<ol class="l">${previa.cenas.map((c) => h`<li><div class="linha" style="flex-wrap:nowrap;align-items:flex-start"><canvas ${retrato(c)} data-busto style="width:74px;background:var(--azul);border-radius:12px 5px 13px 5px;flex:none"></canvas><div>${c.legenda}<br><span class="nota">${EXPRESSOES[ator(c).expressao].nome}, ${CENARIOS[c.cenario].nome}, ${c.dur.toLocaleString('pt-BR')} s</span></div></div></li>`)}</ol><button class="bt f" data-a="montar">${p.filme ? 'Refazer a animação com este roteiro' : 'Montar a animação'}</button>${p.filme ? h`<p class="nota">Refazer substitui as cenas que você já ajustou. <button class="bt p" data-a="ir" data-v="animacao">Abrir a animação atual</button></p>` : ''}` : h`<p>Quando houver roteiro, mostro aqui a interpretação de cada frase. Tudo pode ser mudado depois, no Animation.</p><button class="bt" data-a="exemplo">Usar um roteiro de exemplo</button>`}</section></div>`;
  },
  campos: { async ideia(v) { await garantir(); mexer((p) => { p.ideia = v; }); }, async roteiro(v) { await garantir(); mexer((p) => { p.roteiro = v; }); } },
  mudancas: { async quem(v) { await garantir(); mexer((p) => { p.quem = v; }, { tela: true }); }, async estilo(v) { await garantir(); mexer((p) => { p.estilo = v; }, { tela: true }); }, async estrutura(v) { await garantir(); mexer((p) => { p.estrutura = v; }, { tela: true }); }, roteiro: render },
  acoes: {
    async prompt() { const p = await garantir(); if (!p.ideia) { avisar('Escreva a ideia primeiro.'); return; } await copiar(promptRoteiro(p, p.estrutura || 'mito'), 'Pedido copiado. Cole no seu assistente e traga o roteiro de volta.'); },
    async escrever() { const p = await garantir(); if (!p.ideia) { avisar('Escreva a ideia primeiro.'); return; } const r = await tarefa('Escrevendo o roteiro', () => escreverRoteiro(promptRoteiro(p, p.estrutura || 'mito')), { expressao: 'pensativo' }); if (r) { mexer((q) => { q.roteiro = r; }, { tela: true }); comemorar('Roteiro na mesa. Confira os fatos antes de animar.'); } },
    async exemplo() { await garantir(); mexer((p) => { p.ideia ||= 'O preço que termina em 99'; p.roteiro = 'Você acha que R$ 99 é um preço?\nOlha de novo essa etiqueta.\nSeu cérebro lê o primeiro número e corre.\nSó que tem um detalhe escondido.\nA loja não quer que você economize um real.\nEla quer que você nunca pense em cem.\nParabéns, você acabou de comprar uma ideia.'; }, { tela: true }); },
    async montar() { const p = projeto(); p.filme = { ...escalar(filmeDeRoteiro(p.roteiro, p.ideia || p.nome), elenco(), p), ...(p.filme ? { formato: p.filme.formato } : {}) }; trechosDoFilme(p); await salvarProjeto(p, { reler: true }); st.op = {}; ir('animacao'); comemorar('Primeira versão montada. Aperte o play e depois mexa em tudo.'); },
  },
  saiu: gravarJa,
};
