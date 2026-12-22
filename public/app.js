// Porta de entrada: monta a casca, liga os eventos e abre a última tela.
import { st, bd, ponte, registrar, projeto, projetos, nomeDe, PASSOS, abrirProjeto, ir, render, acordar, avisar, falhou, h, icone } from './dashboard/estudio.js';
import { pintar, opcoes } from './dashboard/ui.js';
import { ligar } from './dashboard/ponte.js';
import inicio from './dashboard/telas/inicio.js';
import historias from './dashboard/telas/historias.js';
import personagens from './dashboard/telas/personagens.js';
import animacao from './dashboard/telas/animacao.js';
import lab from './dashboard/telas/lab.js';
import capas from './dashboard/telas/capas.js';
import legendas from './dashboard/telas/legendas.js';
import crescimento from './dashboard/telas/crescimento.js';
import monetizacao from './dashboard/telas/monetizacao.js';
import metricas from './dashboard/telas/metricas.js';
import biblioteca from './dashboard/telas/biblioteca.js';
import oficina from './dashboard/telas/oficina.js';
import mais from './dashboard/telas/mais.js';

const T = { inicio, historias, personagens, animacao, lab, capas, legendas, crescimento, monetizacao, metricas, biblioteca, oficina, mais }, $ = (i) => document.getElementById(i);
const MENU = [['inicio', 'Home'], ['historias', 'Stories'], ['personagens', 'Characters'], ['animacao', 'Animation'], ['lab', 'Video Lab'], ['capas', 'Cover Studio'], ['legendas', 'Captions'], ['crescimento', 'Growth'], ['monetizacao', 'Monetization'], ['metricas', 'Analytics'], ['biblioteca', 'Library'], ['mais', 'Mais']];
const IC = { mais: 'mais' };
const botao = ([id, nome]) => h`<button data-a="ir" data-v="${id}" ${st.tela === id ? h`aria-current="page"` : ''}>${icone(IC[id] || id)}<span>${nome}</span></button>`;
registrar(T, () => {
  pintar($('trilho'), h`<img src="assets/oficial/letreiro.webp" alt="COISMO. O mundo é uma coisa curiosa." width="176" height="63">${MENU.map(botao)}`);
  const principais = ['inicio', 'historias', 'animacao', 'lab']; pintar($('barra'), h`${MENU.filter(([i]) => principais.includes(i)).map(botao)}<button data-a="ir" data-v="mais" ${principais.includes(st.tela) ? '' : h`aria-current="page"`}>${icone('mais')}<span>Mais</span></button>`);
  const p = projeto(), mostra = !['inicio', 'personagens', 'biblioteca', 'oficina', 'mais'].includes(st.tela);
  pintar($('trilha'), p && mostra ? h`<ol class="passos">${PASSOS.map(([id, nome, tela, ok], i) => h`<li><button class="${ok(p) ? 'feito' : ''} ${tela === st.tela ? 'aqui' : ''}" data-a="ir" data-v="${tela}"><i>${ok(p) ? '✓' : i + 1}</i>${nome}</button></li>`)}</ol>` : h``);
});

const GERAIS = { ir, abrir: (id) => abrirProjeto(id), cancelarTarefa: () => st.tarefa?.cancelar?.() };
const rodar = async (f, ...a) => { try { await f(...a); } catch (e) { falhou(e); } };
document.addEventListener('click', (ev) => { const b = ev.target.closest('[data-a]'); if (!b || b.disabled) return; const f = T[st.tela].acoes?.[b.dataset.a] || GERAIS[b.dataset.a]; if (f) rodar(f.bind(T[st.tela].acoes?.[b.dataset.a] ? T[st.tela].acoes : GERAIS), b.dataset.v, b, ev); });
for (const tipo of ['input', 'change']) document.addEventListener(tipo, (ev) => {
  const e = ev.target; if (e.type === 'file') { if (tipo === 'change' && e.files.length) { const l = [...e.files], f = T[st.tela].arquivos?.[e.dataset.f]; e.value = ''; if (f) rodar(f, l, e); } return; }
  const n = e.dataset?.c; if (!n) return; const f = T[st.tela][tipo === 'input' ? 'campos' : 'mudancas']?.[n]; if (f) rodar(f, e.type === 'checkbox' ? e.checked : e.value, e);
});
for (const t of ['dragover', 'drop']) document.addEventListener(t, (ev) => { const alvo = ev.target.closest?.('.arq'); if (!alvo && t === 'dragover') return; ev.preventDefault(); if (t === 'drop' && alvo) { const e = alvo.querySelector('input'), f = T[st.tela].arquivos?.[e.dataset.f]; if (f && ev.dataTransfer.files.length) rodar(f, [...ev.dataTransfer.files], e); } });
addEventListener('hashchange', () => { const v = location.hash.slice(1); if (T[v] && v !== st.tela) ir(v); });
addEventListener('error', (e) => { if (e.message && !/ResizeObserver/.test(e.message)) avisar(`Algo falhou: ${e.message}`, true); });

await bd.abrir(() => { if (bd.situacao.erro) { avisar(bd.situacao.erro, true); bd.situacao.erro = null; } render(); });
const tema = bd.obter('config', 'tema')?.valor; if (tema && !document.documentElement.dataset.theme) document.documentElement.dataset.theme = tema;
const ult = bd.obter('config', 'ultimo')?.projeto; if (ult && bd.obter('projetos', ult)) st.id = ult;
acordar(); ir(location.hash.slice(1) || 'inicio');
document.fonts?.load?.('italic 900 60px Nunito').then(() => T[st.tela].redesenhar?.()).catch(() => {});
ligar({ aoMudar: render, aoTerBanco: async (db) => { await bd.ligarNuvem(db); if (!st.id) { const u = bd.obter('config', 'ultimo')?.projeto; if (u && bd.obter('projetos', u)) st.id = u; } render(); } });
globalThis.claude?.hot?.ready?.();
