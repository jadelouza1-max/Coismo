// Do roteiro à cena: divide em falas, escolhe expressão e cenário pelo que a frase diz, e monta o filme inicial.
import { normalizar, frases } from '../audience-intelligence/texto.js';
import { novaCena, novoElemento, novoFilme } from '../animation/cena.js';
const SENTE = [
  ['rindo', /\b(piada|kkk+|rir|riu|gargalh\w+|engracad\w+|ridicul\w+|hilari\w+)\b/], ['assustado', /\b(medo|perigo\w*|golpe|assassin\w+|monstro|panico|morr\w+|terror|susto)\b/], ['revoltado', /\b(absurdo|injust\w+|roub\w+|engan\w+|explor\w+|mentira|abuso|taxa)\b/],
  ['correndo', /\b(corre\w*|fug\w+|pressa|persegu\w+|rapido|atrasad\w+)\b/], ['investigativo', /\b(pista|investig\w+|detalhe|procur\w+|descobr\w+|segredo|escondid\w+|truque|pesquisador\w*|estudo)\b/], ['desconfiado', /\b(so que|parece\w*|estranh\w+|suspeit\w+|sera que|duvid\w+)\b/],
  ['surpreso', /!|\b(incrivel|de repente|milhoes|bilhoes|do nada|ninguem esperava)\b/], ['confuso', /\b(nao faz sentido|confus\w+|contradi\w+|como assim|nao entend\w+)\b/], ['apontando', /\b(olha|veja|repare|esse|essa|aqui|este|esta)\b/], ['ironico', /\b(claro que|obvio|coincidencia|parabens|genio)\b/],
];
export function expressaoPara(frase, i = 0, total = 1, usadas = []) {
  const n = normalizar(frase) + (/[!]/.test(frase) ? '!' : ''); const c = SENTE.filter(([, re]) => re.test(n)).map(([id]) => id); if (/\?\s*$/.test(frase)) c.unshift(/\bpor que\b|\bsera\b/.test(n) ? 'pensativo' : 'curioso');
  const livre = c.find((id) => id !== usadas.at(-1)); if (livre) return livre; const p = i === 0 ? 'curioso' : i === total - 1 ? 'ironico' : ['narrando', 'apontando', 'pensativo'][i % 3]; return p === usadas.at(-1) ? 'narrando' : p;
}
const LUGAR = [['noite', /\b(noite|escuro|misteri\w+|fantasma|castelo|lua|assombr\w+|lenda)\b/], ['deserto', /\b(egito|piramide\w*|farao|mumia|deserto|antig\w+|imperio)\b/], ['laboratorio', /\b(cientist\w+|ciencia|laboratorio|experimento\w*|quimic\w+|cerebro|corpo humano|virus|pesquisador\w*|remedio)\b/], ['rua', /\b(rua|cidade|loja|mercado|preco\w*|transito|carro|comprar|vitrine|banco)\b/], ['sala', /\b(casa|sofa|gato|cachorro|familia|namorad\w+|marido|esposa|mae|vizinh\w+)\b/], ['palco', /\b(quiz|alternativa|valendo|resposta certa|pergunta numero|adivinh\w+)\b/]];
export function cenarioPara(frase, anterior = 'marca') { const n = normalizar(frase); return (LUGAR.find(([, re]) => re.test(n)) || [anterior])[0]; }
export function dividir(roteiro) {
  const f = roteiro.split(/\n+/).flatMap((l) => frases(l.trim())).map((x) => x.trim()).filter(Boolean), r = [];
  for (const x of f) { const p = x.split(/\s+/).length, u = r.at(-1); if (u && p <= 3 && u.split(/\s+/).length <= 9) r[r.length - 1] = `${u} ${x}`; else r.push(x); } return r;
}
/** Tempo de fala natural: cerca de 2,6 palavras por segundo, com respiro. */
export const tempoDe = (f) => Math.max(1.4, +(f.split(/\s+/).length / 2.6 + 0.35).toFixed(1));
function destaque(frase) { const d = frase.match(/R\$ ?\d[\d.,]*\d|R\$ ?\d|\d+ ?%|\d{4}/); if (d) return d[0]; return frase.split(/\s+/).length <= 4 ? frase.replace(/[.]$/, '') : null; }
function cenaDe(frase, dur, i, total, mem) {
  const ex = expressaoPara(frase, i, total, mem.exp); mem.exp.push(ex); const lugar = cenarioPara(frase, mem.lugar), mudou = lugar !== mem.lugar; mem.lugar = lugar; const d = destaque(frase), lado = i % 3;
  const el = [novoElemento('coisinho', { expressao: ex, x: [0.5, 0.42, 0.57][lado], escala: [0.62, 0.7, 0.66][lado], entrada: i === 0 ? 'baixo' : mudou ? 'pulo' : 'nada' })];
  if (ex === 'correndo') Object.assign(el[0], { x: -0.25, entrada: 'nada', escala: 0.55, chaves: [{ t: +(dur * 0.95).toFixed(2), x: 1.25, y: 0.86, escala: 0.55, giro: 0, expressao: 'correndo', ritmo: 'reto' }] });
  if (d) el.push(novoElemento('texto', { texto: d, estilo: i % 2 ? 'faixa' : 'grito' }));
  return novaCena({ dur, cenario: lugar, transicao: i && mudou ? ['tinta', 'deslize', 'iris'][i % 3] : 'corte', som: i && mudou ? 'vush' : d ? 'pop' : '', legenda: frase, elementos: el });
}
/** Troca quem aparece. "Nina: frase" põe a pessoa daquele nome em cena e tira o nome da legenda. */
export function escalar(filme, elenco, { quem = 'coisinho', estilo = 'desenho' } = {}) {
  const achar = (n) => elenco.find((p) => normalizar(p.nome) === normalizar(n)), base = elenco.find((p) => p.id === quem); let falante = base, ultima = null;
  for (const c of filme.cenas) { const m = c.legenda.match(/^([\p{L} ]{2,20}):\s*(.+)$/u), g = m && achar(m[1].trim()), coisinho = m && normalizar(m[1].trim()) === 'coisinho'; if (g || coisinho) { c.legenda = m[2]; falante = g || null; } else if (!m || !base) falante = falante && m === null ? falante : base;
    if (!falante) { ultima = null; continue; } const i = c.elementos.findIndex((e) => e.tipo === 'coisinho'), e = c.elementos[i]; if (!e) continue; const nova = (p, o) => novoElemento('pessoa', { pessoa: p.id, estilo, escala: 0.82, y: 0.84, ...o });
    const novo = nova(falante, { x: e.x, expressao: e.expressao, entrada: e.entrada, chaves: e.chaves, mov: e.expressao === 'correndo' ? 'parado' : 'falando' }); if (e.expressao === 'correndo') novo.escala = 0.7; if (ultima && ultima !== falante && e.expressao !== 'correndo') { novo.x = 0.7; c.elementos.splice(i, 1, nova(ultima, { x: 0.28, escala: 0.74, expressao: 'desconfiado', entrada: 'nada', fala: false }), novo); } else c.elementos.splice(i, 1, novo); ultima = falante; }
  return filme;
}
export function filmeDeRoteiro(roteiro, nome) { const f = dividir(roteiro); if (!f.length) throw new Error('Escreva pelo menos uma frase de roteiro.'); const mem = { exp: [], lugar: 'marca' }, r = novoFilme(nome); r.cenas = f.map((x, i) => cenaDe(x, tempoDe(x), i, f.length, mem)); return r; }
/** Com narração transcrita: cada fala vira cena com a duração real da voz. */
export function filmeDeFalas(falas, durAudio, nome) {
  const g = []; for (const s of falas) { const u = g.at(-1); if (u && u.fim - u.ini < 1.5) { u.texto += ` ${s.texto}`; u.fim = s.fim; } else g.push({ ...s }); }
  const mem = { exp: [], lugar: 'marca' }, r = novoFilme(nome); r.cenas = g.map((s, i) => { const ini = i ? s.ini : 0, fim = g[i + 1]?.ini ?? Math.max(s.fim + 0.4, durAudio); return cenaDe(s.texto, +Math.max(0.6, fim - ini).toFixed(3), i, g.length, mem); }); r.falas = falas.map(({ ini, fim, texto }) => ({ ini, fim, texto })); return r;
}
export const ESTRUTURAS = {
  mito: { nome: 'Não é bem assim', serve: 'curiosidade, ciência, dinheiro', passos: ['Afirme o que todo mundo acredita', 'Mostre a cena em que isso falha', 'Explique o mecanismo escondido', 'Feche com a consequência no dia a dia'] },
  caso: { nome: 'O caso', serve: 'mistério, história real', passos: ['Comece no momento mais estranho', 'Diga quem, onde e quando', 'Apresente a pista que não encaixa', 'Revele, ou diga honestamente que ninguém sabe'] },
  esquete: { nome: 'Esquete', serve: 'humor, relacionamento, paródia', passos: ['Situação banal com um desejo claro', 'O plano absurdo', 'Dá errado de um jeito previsível', 'Dá errado de um jeito que ninguém previu'] },
  quiz: { nome: 'Valendo', serve: 'quiz e adivinhação', passos: ['Pergunta com resposta que parece óbvia', 'Três alternativas', 'Tempo para pensar', 'Resposta e o motivo do erro comum'] },
  bicho: { nome: 'A versão do bicho', serve: 'animais e comportamento', passos: ['A cena vista pelo dono', 'A mesma cena vista pelo animal', 'O que a ciência observou', 'O que muda para quem convive com ele'] },
};
export const promptRoteiro = (p, est) => `Você é roteirista da COISMO, marca brasileira de entretenimento animado: curiosidades, humor, histórias, quizzes. O personagem Coisinho é curioso, irônico, imprevisível e inteligente. Divertido sem ser infantil.
Escreva um roteiro de vídeo curto narrado (35 a 60 segundos, 90 a 150 palavras).
IDEIA: ${p.ideia || p.nome}
${p.publicoIdeia ? `PARA QUEM: ${p.publicoIdeia}\n` : ''}ESTRUTURA "${ESTRUTURAS[est].nome}": ${ESTRUTURAS[est].passos.join('; ')}.
REGRAS
- Uma frase por linha. Frases de até 14 palavras. A primeira já traz o conflito, sem saudação.
- Português do Brasil falado. Nada de "você sabia que", "descubra", "prepare-se", "neste vídeo", nem lição de moral.
- Não invente fatos, números, nomes ou estudos. Se precisar de um dado que não está na ideia, escreva [conferir: o que falta].
- Não peça curtida, comentário ou compartilhamento.
Responda somente com o roteiro, uma frase por linha.`;
