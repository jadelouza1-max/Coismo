// Ponte opcional com o Claude, disponível quando o estúdio é aberto dentro do claude.ai.
// Fora dele tudo continua funcionando, com rascunho local e o caminho de copiar e colar.
import { promptLegendas, promptCorrecao, promptTranscricao, promptOlhar, promptTendencias } from '../prompt-library/index.js';
import { interpretarResposta, contextoRevisao, revisarPlataforma, porId } from '../caption-engine/motor.js';
import { validarTendencia } from '../trend-research/index.js';
export const ponte = { sample: null, imagens: false, busca: false, salvar: null };
export function ligar({ aoMudar, aoTerBanco }) {
  const c = globalThis.claude; if (!c?.use) return;
  c.use('sample').then(async (s) => { if (!s) return; ponte.sample = s; const l = await s.limits().catch(() => ({})); ponte.imagens = !!l.images; ponte.busca = !!l.webSearch; aoMudar(); }).catch(() => {});
  c.use('downloads').then((d) => { ponte.salvar = d; aoMudar(); }).catch(() => {});
  c.use('db').then((d) => { if (d) aoTerBanco(d); }).catch(() => {});
}
export function traduzir(e) {
  return { not_granted: 'Você não autorizou o Claude nesta página. Siga com o rascunho local ou com copiar e colar.', rate_limited: 'Seu limite de uso do Claude acabou por agora. Tente mais tarde ou use o rascunho local.' }[e?.code] || e?.message || 'Não deu certo. Tente de novo.';
}
const imagens = (quadros, n) => (ponte.imagens && quadros?.length ? { images: [...quadros].sort((a, b) => a.t - b.t).slice(0, n).map((q) => q.blob) } : {});
export async function escrever(p, quadros, { aprendizados, anteriores }, aviso) {
  const base = promptLegendas(p, { aprendizados, anteriores }); aviso('Escrevendo as quatro versões');
  let r = interpretarResposta(await ponte.sample.json(base, imagens(quadros, 4)));
  const ctx = contextoRevisao(p, anteriores), erros = (x) => Object.entries(x.legendas).flatMap(([id, l]) => revisarPlataforma(id, l, ctx).filter((e) => e.nivel === 'erro').map((e) => ({ ...e, plataforma: porId[id].nome }))), antes = erros(r);
  if (antes.length) {
    aviso(`O revisor achou ${antes.length} ponto(s). Pedindo a correção`);
    try { const n = interpretarResposta(await ponte.sample.json([{ role: 'user', content: base }, { role: 'assistant', content: JSON.stringify({ ...r.legendas, capas: r.capas }) }, { role: 'user', content: promptCorrecao(antes) }])); n.legendas = { ...r.legendas, ...n.legendas }; if (erros(n).length < antes.length) r = { legendas: n.legendas, capas: n.capas.length ? n.capas : r.capas }; } catch { /* a primeira versão continua valendo, com os avisos à vista */ }
  }
  return r;
}
export async function corrigirFala(trechos) {
  const l = (await ponte.sample.json(promptTranscricao(trechos)))?.linhas;
  if (!Array.isArray(l) || l.length !== trechos.length || l.some((x) => typeof x !== 'string')) throw new Error('A correção voltou com outro número de linhas. Mantive a transcrição como estava.');
  return trechos.map((t, i) => ({ ...t, texto: l[i].trim() || t.texto }));
}
export async function olhar(p, quadros) {
  if (!ponte.imagens) throw new Error('Esta conta não permite enviar imagens ao Claude por aqui.');
  const r = await ponte.sample.json(promptOlhar(p), imagens(quadros, 6)), s = (v, n = 400) => (typeof v === 'string' && v !== 'null' ? v.slice(0, n) : '');
  if (!s(r?.descricao)) throw new Error('A leitura da imagem voltou vazia. Tente de novo.');
  return { descricao: s(r.descricao), estilo: s(r.estilo, 160), personagens: (Array.isArray(r.personagens) ? r.personagens : []).slice(0, 5).map((x) => ({ quem: s(x?.quem, 80), aparencia: s(x?.aparencia, 200) })).filter((x) => x.quem), emocao: s(r.emocao, 120), riscosVisiveis: (Array.isArray(r.riscosVisiveis) ? r.riscosVisiveis : []).map((x) => s(x, 160)).filter(Boolean).slice(0, 5) };
}
export async function buscarTendencias(nicho, termos) {
  const r = await ponte.sample.json(promptTendencias(nicho, termos), { webSearch: true });
  return (Array.isArray(r?.itens) ? r.itens : []).slice(0, 8).map((t) => ({ assunto: String(t.assunto || '').slice(0, 140), resumo: String(t.resumo || '').slice(0, 400), data: String(t.data || ''), url: String(t.url || ''), ligacao: String(t.ligacao || '').slice(0, 400) })).filter((t) => !validarTendencia(t));
}
export const escreverRoteiro = async (prompt) => { const r = await ponte.sample(prompt); if (!r?.text?.trim()) throw new Error('O roteiro voltou vazio. Tente de novo.'); return r.text.trim(); };
export async function baixar(nome, blob) {
  if (ponte.salvar) { try { await ponte.salvar.save({ filename: nome, data: blob }); } catch (e) { throw new Error(e?.code === 'declined' || /declin|cancel/i.test(e?.message || '') ? 'Download cancelado.' : `Não consegui salvar: ${e?.message || 'tente de novo'}.`); } return; }
  if (globalThis.claude?.use) throw new Error('O download ainda está sendo liberado nesta página. Espere alguns segundos e toque de novo.');
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
