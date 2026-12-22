// Orquestra as quatro plataformas. Dois modos: rascunho local (frases do seu roteiro) e redação com Claude.
import { plataforma as facebook } from '../facebook-growth/index.js';
import { plataforma as instagram } from '../instagram-growth/index.js';
import { plataforma as tiktok } from '../tiktok-growth/index.js';
import { plataforma as youtube, LIMITE_TAGS } from '../youtube-seo/index.js';
import { extrairAtivos } from './ativos.js';
import { revisar } from '../quality-control/revisor.js';
import { vocabularioDe } from '../audience-intelligence/nichos.js';

export const PLATAFORMAS = [youtube, tiktok, instagram, facebook];
export const porId = Object.fromEntries(PLATAFORMAS.map((p) => [p.id, p]));

export function contextoRevisao(projeto, anteriores = []) {
  const nicho = projeto.nicho || {};
  return { base: [projeto.trechos.map((t) => t.texto).join(' '), projeto.contexto?.resumo, projeto.contexto?.desfecho].filter(Boolean).join(' '), vocabulario: vocabularioDe(nicho.id, nicho.sub), desfecho: projeto.contexto?.desfecho || '', anteriores };
}

export function revisarPlataforma(id, l, ctx) {
  if (id !== 'youtube') return revisar(l?.texto, id, ctx).problemas;
  const p = [];
  const em = (campo, lista) => p.push(...lista.map((x) => ({ ...x, campo })));
  em('titulo', revisar(l.titulo, 'youtube-titulo', ctx).problemas);
  (l.alternativas || []).forEach((t, i) => em(`alternativa ${i + 1}`, revisar(t, 'youtube-titulo', ctx).problemas));
  em('descrição', revisar(l.descricao, 'youtube', { ...ctx, desfecho: '' }).problemas);
  em('comentário', revisar(l.comentarioFixado, 'youtube', { ...ctx, desfecho: '' }).problemas);
  if ((l.tags || []).join(',').length > LIMITE_TAGS) p.push({ campo: 'tags', nivel: 'erro', regra: 'tamanho', trecho: '', conserto: `As tags passam de ${LIMITE_TAGS} caracteres.` });
  return p;
}

/** Rascunho local: tenta variações até o revisor aprovar. Se nenhuma passar, entrega a melhor com os avisos à vista. */
export function rascunhar(projeto, { anteriores = [], giro = 0 } = {}) {
  const falado = projeto.trechos.map((t) => t.texto).join(' ').trim();
  if (falado.split(/\s+/).length < 12) throw new Error('Preciso de pelo menos uma ou duas frases do que o vídeo diz. Complete a transcrição ou o resumo.');
  const a = extrairAtivos(projeto), ctx = contextoRevisao(projeto, anteriores), saida = {};
  for (const pl of PLATAFORMAS) {
    let melhor;
    for (let g = giro; g < giro + 4; g++) {
      const l = pl.compor(a, { giro: g, usadas: anteriores }), problemas = revisarPlataforma(pl.id, l, ctx), erros = problemas.filter((x) => x.nivel === 'erro').length;
      if (!melhor || erros < melhor.erros) melhor = { ...l, problemas, erros };
      if (!erros) break;
    }
    delete melhor.erros;
    saida[pl.id] = { ...melhor, origem: 'local' };
  }
  return saida;
}

const texto = (v) => (typeof v === 'string' ? v.trim() : '');
const lista = (v, max) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string' && x.trim()).map((x) => x.trim()).slice(0, max) : []);
/** Aceita só o formato esperado. Resposta de IA é dado externo: nada entra sem conferência. */
export function interpretarResposta(bruto) {
  let o = bruto;
  if (typeof bruto === 'string') {
    const ini = bruto.indexOf('{'), fim = bruto.lastIndexOf('}');
    if (ini < 0 || fim <= ini) throw new Error('Não encontrei o bloco de resposta. Copie a resposta inteira, das chaves de abertura às de fechamento.');
    try { o = JSON.parse(bruto.slice(ini, fim + 1)); } catch { throw new Error('A resposta veio incompleta ou com formato quebrado. Peça para gerar de novo e cole tudo.'); }
  }
  const saida = {};
  for (const id of ['facebook', 'instagram', 'tiktok']) { const t = texto(o?.[id]?.texto ?? o?.[id]); if (t) saida[id] = { texto: t }; }
  const y = o?.youtube;
  if (y && texto(y.titulo)) saida.youtube = { titulo: texto(y.titulo), alternativas: lista(y.alternativas, 3), descricao: texto(y.descricao), palavrasChave: lista(y.palavrasChave, 10), tags: lista(y.tags, 20), hashtags: lista(y.hashtags, 3), comentarioFixado: texto(y.comentarioFixado), inscricao: texto(y.inscricao) };
  if (!Object.keys(saida).length) throw new Error('A resposta não traz nenhuma legenda reconhecível.');
  const capas = Array.isArray(o.capas) ? o.capas.filter((c) => c && texto(c.texto)).slice(0, 3).map((c) => ({ texto: texto(c.texto).slice(0, 48), ideia: texto(c.ideia), prompt: texto(c.prompt) })) : [];
  return { legendas: saida, capas };
}
