// Revisor: nenhum texto sai do estúdio sem passar por aqui, venha do motor local, do Claude ou da sua mão.
import { normalizar, palavras, semelhanca } from '../audience-intelligence/texto.js';

const CLICHES = [
  'voce nao vai acreditar', 'prepare-se', 'mergulh[ea]\\w*', 'descubra', 'desvend\\w+', 'imperdivel', 'vai te surpreender', 'e se eu te dissesse', 'ja parou (?:para|pra) pensar',
  'no mundo de hoje', 'nos dias de hoje', 'neste video', 'nesse video', 'fique ate o final', 'assista ate o fim', 'o segredo que ninguem', 'ninguem te conta', 'a verdade sobre', 'chocante', 'explodir sua mente',
  'game changer', 'virada de chave', 'jornada', 'nao e so(?:bre)? .{2,40}, e sobre', 'incrivel', 'fascinante', 'revolucionari\\w+', 'embarque',
];
const ISCAS = [
  'marque? (?:um|uma|aquele|aquela|seu|sua|\\d) ?(?:amig|pesso|alguem)?\\w*', 'comente? ["“\']?(?:sim|eu|quero|amem|aqui|a palavra)\\b', 'digite? \\w+', 'curt[ae] se', 'deix[ae] (?:o|seu) like', 'compartilh[ae] se', 'compartilh[ae] com \\d+',
  'compartilh[ae] (?:agora|ja|muito)', 'segu[ea] (?:para|pra) (?:a )?parte', 'segu[ea] de volta', 'sdv', 'reaja com', 'vote? com', 'salv[ae] antes que', 'tag(?:a|ue)',
];
const PROMESSAS = ['garantid[oa]s?', '100%', 'fique rico', 'enriquec\\w+ rapido', 'ganhe r?\\$', 'dinheiro facil', 'sem esforco', 'cura (?:para|de|da|do)\\b', 'milagr\\w+', 'renda extra garantida', 'metodo infalivel'];
const EMOJI = /\p{Extended_Pictographic}/gu;

export const LIMITES = {
  facebook: { total: 2000, hashtags: 2, emojis: 1 },
  instagram: { total: 2200, hashtags: 5, emojis: 2 },
  tiktok: { total: 300, hashtags: 4, emojis: 1 },
  'youtube-titulo': { total: 100, ideal: 60, hashtags: 0, emojis: 0 },
  youtube: { total: 5000, hashtags: 3, emojis: 1 },
};

const achar = (lista, t) => lista.map((p) => t.match(new RegExp(`(?<![a-z0-9])(?:${p})`))?.[0]).filter(Boolean);
const EXTENSO = { um: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90, cem: 100, cento: 100, duzentos: 200, trezentos: 300, quinhentos: 500, mil: 1000 };

/** Números de um texto, inclusive por extenso ("noventa e nove", "dois mil e cinco"). */
export function numeros(texto) {
  const t = normalizar(texto), saida = new Set();
  for (const m of t.match(/\d+(?:[.,]\d+)*/g) || []) saida.add(Number(m.replace(/\.(?=\d{3}\b)/g, '').replace(',', '.')));
  let acc = null;
  const fechar = () => { if (acc !== null) saida.add(acc); acc = null; };
  const w = t.match(/[a-z]+|[^a-z\s]/g) || [];
  for (let i = 0; i < w.length; i++) {
    const v = EXTENSO[w[i]];
    if (v === undefined) { if (!(w[i] === 'e' && acc !== null && EXTENSO[w[i + 1]] !== undefined)) fechar(); }
    else if (v === 1000) acc = (acc || 1) * 1000; else acc = (acc || 0) + v;
  }
  fechar();
  return saida;
}

export function hashtagsDe(texto) { return String(texto).match(/#[\p{L}\p{N}_]+/gu) || []; }

function hashtagPertence(tag, base) {
  const t = normalizar(tag.slice(1)).replace(/_/g, '');
  return base.some((w) => w.length > 3 && (t.includes(w.slice(0, Math.max(4, w.length - 2))) || w.includes(t)));
}

/**
 * @param destino chave de LIMITES
 * @param ctx { base: texto do vídeo + contexto, vocabulario: termos do nicho, desfecho, anteriores: [textos] }
 */
export function revisar(texto, destino, ctx = {}) {
  const p = [], t = normalizar(texto), lim = LIMITES[destino] || {}, por = (nivel, regra, trecho, conserto) => p.push({ nivel, regra, trecho, conserto });
  if (!String(texto).trim()) { por('erro', 'vazio', '', 'O texto está vazio.'); return { ok: false, problemas: p }; }
  const tags = hashtagsDe(texto);
  if (tags.some((h) => /^#co+i+smo/.test(normalizar(h)))) por('erro', 'hashtag-proibida', '#COISMO', 'Retire a hashtag #COISMO.');
  for (const c of achar(CLICHES, t)) por('erro', 'cliche', c, 'Troque por algo que só este vídeo poderia dizer.');
  for (const c of achar(ISCAS, t)) por('erro', 'isca', c, 'Pedido artificial de engajamento. A Meta reduz a distribuição de publicações assim.');
  for (const c of achar(PROMESSAS, t)) por('erro', 'promessa', c, 'Promessa que o vídeo não pode cumprir.');
  const emojis = String(texto).match(EMOJI) || [];
  if (emojis.length > (lim.emojis ?? 2)) por('erro', 'emojis', emojis.join(''), `Use no máximo ${lim.emojis ?? 2} emoji(s) aqui.`);
  if (lim.total && texto.length > lim.total) por('erro', 'tamanho', `${texto.length} caracteres`, `O limite aqui é ${lim.total}.`);
  if (lim.ideal && texto.length > lim.ideal) por('aviso', 'corte', `${texto.length} caracteres`, `Acima de ${lim.ideal} o título pode aparecer cortado no celular.`);
  if (lim.hashtags !== undefined && tags.length > lim.hashtags) por('erro', 'hashtags', tags.join(' '), `Use no máximo ${lim.hashtags} hashtag(s).`);
  if (ctx.base) {
    const base = [...new Set([...palavras(ctx.base), ...palavras(ctx.vocabulario || '')])];
    for (const h of tags) if (!hashtagPertence(h, base)) por('erro', 'hashtag-solta', h, 'Esta hashtag não tem relação com nada dito no vídeo.');
    const provas = numeros(ctx.base);
    for (const n of numeros(String(texto).replace(/#[\p{L}\p{N}_]+/gu, ''))) if (n > 2 && !provas.has(n)) por('erro', 'numero-sem-lastro', String(n), 'Este número não aparece no vídeo nem no contexto que você deu.');
  }
  const gritos = String(texto).match(/\b\p{Lu}{4,}\b/gu) || [];
  if (gritos.length > 1) por('aviso', 'caixa-alta', gritos.join(', '), 'Maiúsculas em excesso soam como anúncio.');
  if (/([!?])\1/.test(texto)) por('aviso', 'pontuacao', texto.match(/([!?])\1+/)[0], 'Um sinal basta.');
  if (ctx.desfecho && destino === 'youtube-titulo') {
    const d = palavras(ctx.desfecho).filter((w) => w.length > 4), iguais = d.filter((w) => palavras(texto).includes(w));
    if (d.length && iguais.length / d.length > 0.55) por('aviso', 'spoiler', iguais.join(', '), 'O título entrega o desfecho.');
  }
  for (const a of ctx.anteriores || []) if (semelhanca(texto, a) > 0.45) { por('erro', 'repeticao', a.slice(0, 60), 'Muito parecido com um texto que você já usou.'); break; }
  return { ok: !p.some((x) => x.nivel === 'erro'), problemas: p };
}
