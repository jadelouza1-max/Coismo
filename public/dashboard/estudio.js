// Estado do estúdio e serviços comuns às telas.
import { h, pintar, icone } from './ui.js';
import * as bd from '../analytics/armazem.js';
import { ponte, traduzir, baixar } from './ponte.js';
import { interpretar } from '../video-analyzer/analisar.js';
import { EXPRESSOES, poseDe, misturar, animar, desenhar } from '../characters/coisinho.js';
import { desenharPessoa, posePessoa } from '../characters/gente.js';
export { bd, ponte, traduzir };
export const st = { tela: 'inicio', id: null, tarefa: null, op: {} };
const $ = (i) => document.getElementById(i);
let telas = {}, desenharCasca = () => {};
export const registrar = (t, casca) => { telas = t; desenharCasca = casca; };

// ---------- projeto ----------
export const projeto = () => (st.id ? bd.obter('projetos', st.id) : null);
export const projetos = () => bd.listar('projetos');
export const nomeDe = (p) => p.nome || p.ideia || p.video?.nome || 'Sem nome';
export function novoProjeto(o = {}) { return { id: bd.novoId(), criado: Date.now(), nome: '', ideia: '', roteiro: '', trechos: [], contexto: { resumo: '', desfecho: '' }, video: { nome: '', duracao: 0, largura: 1080, altura: 1920 }, legendas: null, capas: null, direitos: {}, publicado: {}, ...o }; }
export async function salvarProjeto(p, { reler = false } = {}) { if (reler) recalcular(p); await bd.salvar('projetos', p); return bd.obter('projetos', p.id); }
export function recalcular(p) { interpretar(p, projetos().filter((x) => x.id !== p.id && x.trechos?.length).map((x) => ({ titulo: nomeDe(x), texto: x.trechos.map((t) => t.texto).join(' ') }))); return p; }
export const abrirProjeto = (id, tela) => { st.id = id; st.op = {}; bd.salvar('config', { id: 'ultimo', projeto: id }); ir(tela || st.tela); };
export const anterioresDe = (p) => projetos().filter((x) => x.id !== p?.id && x.legendas).flatMap((x) => Object.values(x.legendas).map((l) => l.texto || l.descricao).filter(Boolean)).slice(0, 30);
export const PASSOS = [
  ['ideia', 'Ideia', 'historias', (p) => !!(p.ideia || p.nome)], ['roteiro', 'Roteiro', 'historias', (p) => !!(p.roteiro || p.trechos.length)], ['producao', 'Animação', 'animacao', (p) => !!(p.filme || p.video.nome)], ['edicao', 'Vídeo pronto', 'lab', (p) => !!p.visual],
  ['capa', 'Capa', 'capas', (p) => !!p.capaEscolhida], ['legendas', 'Legendas', 'legendas', (p) => !!p.legendas], ['revisao', 'Revisão', 'monetizacao', (p) => ['musica', 'imagens', 'voz', 'semmarca'].every((k) => p.direitos?.[k])], ['publicacao', 'Publicação', 'legendas', (p) => Object.keys(p.publicado || {}).length > 0], ['analise', 'Aprendizado', 'metricas', (p) => bd.listar('resultados').some((r) => r.projeto === p.id)],
];
export const proximoPasso = (p) => PASSOS.find((x) => !x[3](p)) || PASSOS.at(-1);

// ---------- arquivos e imagens ----------
const imagens = new Map(), urls = new Map();
export const imagem = (id) => { if (!id) return null; if (imagens.has(id)) return imagens.get(id); imagens.set(id, null); bd.lerArquivo(id).then((b) => b && createImageBitmap(b)).then((i) => { if (i) { imagens.set(id, i); telas[st.tela]?.redesenhar?.(); } }).catch(() => {}); return null; };
export async function esperarImagens(ids) { for (const id of ids) if (id && !imagens.get(id)) { const b = await bd.lerArquivo(id); if (!b) throw new Error('Uma imagem deste projeto não está neste aparelho. Envie de novo.'); imagens.set(id, await createImageBitmap(b)); } }
export const urlDe = (id) => { if (urls.has(id)) return urls.get(id); urls.set(id, ''); bd.lerArquivo(id).then((b) => { if (b) { urls.set(id, URL.createObjectURL(b)); render(); } }); return ''; };
export async function guardarImagem(arquivo) { const b = await createImageBitmap(arquivo).catch(() => { throw new Error('Não consegui abrir a imagem. Use PNG, JPG ou WebP.'); }); const id = await bd.guardarArquivo(arquivo); imagens.set(id, b); return { id, w: b.width, h: b.height }; }

// ---------- avisos e tarefas ----------
export function avisar(txt, erro = false) { const d = document.createElement('div'); d.className = `aviso${erro ? ' erro' : ''}`; d.textContent = txt; $('avisos').append(d); setTimeout(() => d.remove(), erro ? 7000 : 3200); }
export function falhou(e) { console.error(e); const m = traduzir(e); avisar(m, true); reagir('assustado', `${['Eita. Isso não saiu como eu imaginava.', 'Olhei duas vezes e continua dando errado.', 'Até eu me assustei.'][m.length % 3]} ${m}`, 9000); }
/** Executa algo demorado com progresso e cancelamento de verdade. */
export async function tarefa(nome, fn, { expressao = 'investigativo', cancelar } = {}) {
  if (st.tarefa) { avisar(`Espere terminar: ${st.tarefa.nome}.`, true); return undefined; }
  const c = new AbortController(); st.tarefa = { nome, f: null, cancelar: cancelar === false ? null : () => { c.abort(); cancelar?.(); } }; reagir(expressao); let trava; navigator.wakeLock?.request('screen').then((t) => { trava = t; }).catch(() => {}); mostrarTarefa(); render();
  try { return await fn((f, txt) => { if (!st.tarefa) return; st.tarefa.f = typeof f === 'number' ? f : null; if (txt) st.tarefa.nome = txt; mostrarTarefa(); }, c.signal); }
  catch (e) { if (c.signal.aborted) avisar('Cancelado.'); else falhou(e); return undefined; } finally { st.tarefa = null; trava?.release?.().catch(() => {}); if (ator.exp === expressao && !ator.ate) reagir(); mostrarTarefa(); render(); }
}
function mostrarTarefa() { const t = st.tarefa, el = $('tarefa'); el.hidden = !t; if (!t) { pintar(el, h``); return; } pintar(el, h`<div class="linha sep"><strong>${t.nome}${t.f !== null ? ` ${Math.round(t.f * 100)}%` : '...'}</strong>${t.cancelar ? h`<button class="bt p" data-a="cancelarTarefa">Cancelar</button>` : ''}</div>${t.f !== null ? h`<div class="barra"><i style="width:${Math.round(t.f * 100)}%"></i></div>` : ''}`); }
export async function copiar(txt, ok = 'Copiado.') { try { await navigator.clipboard.writeText(txt); } catch { const a = document.createElement('textarea'); a.value = txt; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); const foi = document.execCommand('copy'); a.remove(); if (!foi) { avisar('Não consegui copiar. Selecione o texto e copie manualmente.', true); return; } } avisar(ok); }
export async function salvarArquivo(nome, blob) { try { await baixar(nome, blob); avisar('Arquivo entregue ao seu aparelho.'); } catch (e) { falhou(e); } }

// ---------- Coisinho anfitrião ----------
const ator = { de: poseDe('curioso'), exp: 'curioso', t0: 0, ate: 0, base: 'curioso', visivel: true }; const parado = matchMedia('(prefers-reduced-motion:reduce)');
export function reagir(exp, recado, ms) { const T = telas[st.tela], alvo = exp || T?.humor || 'curioso'; if (alvo !== ator.exp) { ator.de = poseDe(ator.exp); ator.exp = alvo; ator.t0 = performance.now(); } ator.ate = ms ? performance.now() + ms : 0; $('recado').textContent = recado || (T?.recado?.(projeto()) ?? ''); if (parado.matches) quadroAtor(performance.now()); }
export const comemorar = (txt) => reagir('rindo', txt, 4200);
function quadroAtor(ms) { const cv = $('ator'), c = cv.getContext('2d'), k = parado.matches ? 1 : Math.min(1, (ms - ator.t0) / 320), t = ms / 1000; c.clearRect(0, 0, 300, 300); c.save(); c.translate(12, 14); c.scale(0.255, 0.255); const p = misturar(poseDe(ator.exp) && ator.de, poseDe(ator.exp), k * k * (3 - 2 * k)); desenhar(c, parado.matches ? p : animar(p, { t, expressao: ator.exp }), { t: parado.matches ? 0 : t }); c.restore(); }
let ult = 0; function vida(ms) { requestAnimationFrame(vida); if (ator.ate && ms > ator.ate) reagir(); if (parado.matches || document.hidden || !ator.visivel || ms - ult < 40) return; ult = ms; quadroAtor(ms); }
export function acordar() { new IntersectionObserver((e) => { ator.visivel = e[0].isIntersecting; }).observe($('ator')); requestAnimationFrame(vida); quadroAtor(performance.now()); }

/** Miniatura de uma pessoa do elenco: <canvas data-pessoa='{ficha}' data-exp="curioso"> */
export function pintarGente(raiz) { for (const cv of raiz.querySelectorAll('canvas[data-pessoa]')) { const k = cv.dataset.pessoa + cv.dataset.exp; if (cv._feito === k) continue; cv._feito = k; const busto = cv.dataset.busto !== undefined; cv.width = busto ? 160 : 300; cv.height = busto ? 150 : 350; const c = cv.getContext('2d'); c.translate(cv.width / 2, busto ? 252 : 334); const e = busto ? 0.26 : 0.31; c.scale(e, e); desenharPessoa(c, JSON.parse(cv.dataset.pessoa), posePessoa(cv.dataset.exp || 'curioso', { t: 0.5 })); } }
/** Miniaturas estáticas do personagem: <canvas data-rosto="curioso"> */
export function pintarRostos(raiz) { for (const cv of raiz.querySelectorAll('canvas[data-rosto]')) { if (cv._feito === cv.dataset.rosto) continue; cv._feito = cv.dataset.rosto; const busto = cv.dataset.busto !== undefined, W = (cv.width = busto ? 160 : 300), H = (cv.height = busto ? 150 : 350), c = cv.getContext('2d'), e = busto ? 0.142 : 0.238; c.translate(busto ? 6 : 17, busto ? 6 : 10); c.scale(e, e); desenhar(c, poseDe(cv.dataset.rosto), { t: 0.5, efeitos: true }); } }

// ---------- desenho das telas ----------
export const ilhas = new Map(); // elementos vivos (vídeo, canvas) que sobrevivem ao redesenho
export const ilha = (id, criar) => { if (!ilhas.has(id)) ilhas.set(id, criar()); return ilhas.get(id); };
const encaixarIlhas = (el) => { for (const d of el.querySelectorAll('[data-ilha]')) { const n = ilhas.get(d.dataset.ilha); if (n && n.parentNode !== d) d.replaceChildren(n); } };
let pedido = 0, passoVisto = '';
const mostrarPasso = () => { const b = $('trilha').querySelector('.aqui'); if (!b || passoVisto === st.tela) return; passoVisto = st.tela; $('trilha').scrollLeft = Math.max(0, b.offsetLeft - $('trilha').offsetLeft - 60); };
export function render() { if (pedido) return; pedido = requestAnimationFrame(() => { pedido = 0; const T = telas[st.tela]; desenharCasca(); mostrarPasso(); $('titulo').textContent = T.titulo; pintar($('tela'), T.tela(projeto()), () => { const el = $('tela'); encaixarIlhas(el); pintarRostos(el); pintarGente(el); T.depois?.(projeto()); encaixarIlhas(el); }); }); }
export function ir(tela) { if (!telas[tela]) tela = 'inicio'; const mudou = st.tela !== tela; if (mudou) telas[st.tela]?.saiu?.(); st.tela = tela; $('tela')._html = null; if (location.hash.slice(1) !== tela) history.replaceState(null, '', `#${tela}`); telas[tela].entrou?.(projeto()); reagir(); render(); if (mudou) { scrollTo(0, 0); $('tela').focus({ preventScroll: true }); } }
export const semProjeto = (txt) => h`<section class="quadro"><h2>Escolha com qual vídeo trabalhar</h2><p>${txt}</p>${projetos().length ? h`<ul class="l">${projetos().slice(0, 8).map((p) => h`<li class="linha sep"><strong>${nomeDe(p)}</strong><button class="bt p" data-a="abrir" data-v="${p.id}">Usar este</button></li>`)}</ul>` : ''}<div class="linha"><button class="bt f" data-a="ir" data-v="historias">Começar por uma ideia</button><button class="bt" data-a="ir" data-v="lab">Já tenho um vídeo</button></div></section>`;
export { h, icone, EXPRESSOES };
let relogioSalvar; 
/** Muda o projeto aberto e salva quando a pessoa para de digitar. */
export function mexer(fn, { reler = false, tela = false } = {}) { const p = projeto(); if (!p) return; fn(p); p._reler ||= reler; clearTimeout(relogioSalvar); relogioSalvar = setTimeout(gravarJa, 500); if (tela) render(); }
export async function gravarJa() { clearTimeout(relogioSalvar); const p = projeto(); if (!p) return; const r = p._reler; delete p._reler; await salvarProjeto(p, { reler: r }); }
addEventListener('pagehide', gravarJa); document.addEventListener('visibilitychange', () => { if (document.hidden) gravarJa(); });
