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
const MARCA = ['marca', 'raios', 'pagina'];
const LUGAR = [['restaurante', /\b(restaurante|pizza\w*|garcom|cardapio|jant\w+|almoc\w+|lanch\w+|cafeteria|bar|mesas?|banheiro)\b/], ['quarto', /\b(mensage\w+|celular|visualiz\w+|whats\w*|cama|dorm\w+|sono|madrugada|insonia)\b/], ['chuva', /\b(chuva|chor\w+|trist\w+|saudade\w*|solidao|sumiu|abandon\w+)\b/], ['parque', /\b(parque|passe\w+|amigas?|amigos?|amizade|namorar|brinc\w+)\b/], ['noite', /\b(noite|escuro|misteri\w+|fantasma|castelo|lua|assombr\w+|lenda)\b/], ['deserto', /\b(egito|piramide\w*|farao|mumia|deserto|antig\w+|imperio)\b/], ['laboratorio', /\b(cientist\w+|ciencia|laboratorio|experimento\w*|quimic\w+|cerebro|corpo humano|virus|pesquisador\w*|remedio)\b/], ['rua', /\b(rua|cidade|loja|mercado|preco\w*|transito|carro|comprar|vitrine|banco)\b/], ['sala', /\b(casa|sofa|gato|cachorro|familia|namorad\w+|marido|esposa|mae|vizinh\w+)\b/], ['palco', /\b(quiz|alternativa|valendo|resposta certa|pergunta numero|adivinh\w+)\b/]];
export function cenarioPara(frase, anterior = 'marca') { const n = normalizar(frase); return (LUGAR.find(([, re]) => re.test(n)) || [anterior])[0]; }
const NOME = /^([\p{Lu}][\p{L}]*(?: [\p{L}]+){0,2}):\s*(.+)$/u, tam = (x) => x.split(/\s+/).length;
/** Frase corrida longa demais vira duas ou mais, de preferência antes de uma ligação ("aí", "mas", "que"). */
function repartir(x) {
  const p = x.split(/\s+/); if (p.length <= 16) return [x]; let k = -1; for (let i = 6; i <= Math.min(14, p.length - 4); i++) if (/[,;:]$/.test(p[i - 1]) || /^(e|mas|ai|entao|que|porque|quando|depois|dps|so|ate|enquanto)$/.test(normalizar(p[i]))) if (k < 0 || Math.abs(i - 10) < Math.abs(k - 10)) k = i;
  if (k < 0) k = Math.min(12, p.length - 4); return [p.slice(0, k).join(' '), ...repartir(p.slice(k).join(' '))];
}
/** Cada linha do roteiro é respeitada: só frases curtas da mesma linha se juntam, e quem fala nunca se mistura. */
export function dividir(roteiro) {
  return roteiro.split(/\n+/).flatMap((linha) => {
    const m = linha.trim().match(NOME), quem = m && tam(m[1]) === 1 ? `${m[1]}: ` : '', r = [];
    for (const x of frases(quem ? m[2] : linha)) { if (!/[\p{L}\d]/u.test(x)) continue; const u = r.at(-1); if (u && (tam(x) <= 3 || tam(u) <= 2) && tam(u) + tam(x) <= 12) r[r.length - 1] = `${u} ${x}`; else r.push(x); }
    return r.flatMap(repartir).map((x) => quem + x);
  });
}
/** Tempo de fala natural: cerca de 2,6 palavras por segundo, com respiro. */
export const tempoDe = (f) => Math.max(1.4, +(f.split(/\s+/).length / 2.6 + 0.35).toFixed(1));
const destaque = (frase) => frase.match(/R\$ ?\d[\d.,]*\d|R\$ ?\d|\d+ ?%|\b\d{4}\b/)?.[0] || null;
const FALA_CEL = /\b(mensage\w+|visualiz\w+|whats\w*|celular|direct|print|ligou|ligacao|respond\w+)\b/;
function cenaDe(frase, dur, i, total, mem) {
  const limpa = frase.replace(NOME, (tudo, n, resto) => (tam(n) === 1 ? resto : tudo)), ex = expressaoPara(limpa, i, total, mem.exp); mem.exp.push(ex);
  let lugar = cenarioPara(limpa, ''); if (!lugar) lugar = mem.vezes < 2 && !MARCA.includes(mem.lugar) ? mem.lugar : MARCA[mem.troca++ % MARCA.length];
  const mudou = lugar !== mem.lugar; mem.vezes = mudou ? 1 : mem.vezes + 1; mem.lugar = lugar; const d = destaque(limpa), perto = i % 3 === 1 && !d && ex !== 'correndo';
  const el = [novoElemento('coisinho', { expressao: ex, x: perto ? 0.5 : [0.5, 0.42, 0.57][i % 3], y: perto ? 1.0 : 0.88, escala: perto ? 0.84 : 0.7, entrada: i && mudou ? 'pulo' : 'nada' })];
  if (ex === 'correndo') Object.assign(el[0], { x: -0.25, entrada: 'nada', escala: 0.55, chaves: [{ t: +(dur * 0.95).toFixed(2), x: 1.25, y: 0.88, escala: 0.55, giro: 0, expressao: 'correndo', ritmo: 'reto' }] });
  if (d) el.push(novoElemento('texto', { texto: d, estilo: i % 2 ? 'faixa' : 'grito' }));
  return novaCena({ dur, cenario: lugar, camera: ['aproxima', 'parada', 'afasta'][i % 3], transicao: i && mudou ? ['corte', 'tinta', 'deslize', 'corte', 'iris'][i % 5] : 'corte', som: i && mudou ? 'vush' : d ? 'pop' : '', legenda: frase, elementos: el });
}
/** Troca quem aparece. "Nina: frase" põe a pessoa daquele nome em cena e tira o nome da legenda. "ela" e "ele" trazem os coadjuvantes. */
export function escalar(filme, elenco, { quem = 'coisinho', estilo = 'desenho', ela, ele } = {}) {
  const base = elenco.find((p) => p.id === quem) || null, nomeEm = (c) => { const m = c.legenda.match(NOME); return m && tam(m[1]) === 1 ? { nome: normalizar(m[1]), resto: m[2] } : null; }, vezes = {}; for (const c of filme.cenas) { const n = nomeEm(c)?.nome; if (n) vezes[n] = (vezes[n] || 0) + 1; }
  const papel = new Map(elenco.map((p) => [normalizar(p.nome), p])), usados = new Set([base?.id, ...elenco.filter((p) => vezes[normalizar(p.nome)]).map((p) => p.id)]);
  for (const n in vezes) if (!papel.has(n) && n !== 'coisinho' && vezes[n] > 1) { const g = elenco.find((p) => !usados.has(p.id)); if (g) { papel.set(n, g); usados.add(g.id); } else papel.set(n, base); }
  const [dela, dele] = coadjuvantes(elenco, { quem, ela, ele }); let ultima = null, k = 0;
  for (const c of filme.cenas) {
    const n = nomeEm(c), dialogo = n && (n.nome === 'coisinho' || papel.has(n.nome)); if (dialogo) c.legenda = n.resto; const falante = dialogo ? papel.get(n.nome) || null : base, i = c.elementos.findIndex((e) => e.tipo === 'coisinho'), e = c.elementos[i]; if (!e) continue;
    const frase = normalizar(c.legenda), corre = e.expressao === 'correndo', outros = []; if (dialogo) { if (ultima && ultima !== falante) outros.push(ultima); ultima = falante; } else { ultima = null; if (dela && /\b(ela|elas|dela|amiga|amigas|namorada|irma|mae)\b/.test(frase)) outros.push(dela); if (dele && /\b(ele|eles|dele|amigo|namorado|garcom|desconhecido|irmao|pai|date|(?:um|o|esse|aquele|outro) cara)\b/.test(frase)) outros.push(dele); }
    const lado = [...new Set(outros)].filter((p) => p && p !== falante), sozinho = !lado.length || corre, perto = sozinho && e.escala > 0.8;
    const faz = (p, o) => novoElemento('pessoa', { pessoa: p.id, estilo, y: 0.9, escala: 0.9, ...o }); const principal = falante ? faz(falante, { x: e.x, expressao: e.expressao, entrada: e.entrada, chaves: e.chaves, escala: corre ? 0.75 : perto ? 1.2 : 0.95, y: perto ? 1.04 : 0.9, mov: corre ? 'parado' : FALA_CEL.test(frase) ? 'celular' : 'falando' }) : e;
    if (!sozinho) { Object.assign(principal, { x: lado.length > 1 ? 0.5 : 0.71, y: 0.9, escala: falante ? 0.8 : 0.58 }); }
    const extras = sozinho ? [] : lado.slice(0, 2).map((p, j) => faz(p, { x: j ? 0.8 : lado.length > 1 ? 0.2 : 0.28, y: lado.length > 1 ? 0.86 : 0.9, escala: lado.length > 1 ? 0.66 : 0.78, espelho: false, expressao: ['ironico', 'desconfiado', 'curioso', 'surpreso'][k++ % 4], entrada: e.entrada === 'nada' ? 'nada' : 'baixo', fala: false }));
    c.elementos.splice(i, 1, ...extras, principal);
  }
  return filme;
}
/** Quem é "ela" e "ele" na história. Vazio tira de cena; sem escolha, o estúdio usa quem sobrou do elenco. */
export function coadjuvantes(elenco, { quem = 'coisinho', ela, ele } = {}) {
  const livre = elenco.filter((p) => p.id !== quem), auto = quem !== 'coisinho', acha = (v, pref, fora) => (v === '' ? null : v ? elenco.find((p) => p.id === v && p.id !== quem) || null : auto ? livre.find((p) => p.id === pref && p !== fora) || livre.find((p) => p !== fora) || null : null);
  const a = acha(ela, 'tuca'); return [a, acha(ele, 'beto', a)];
}
const receita = (p) => JSON.stringify([p.roteiro, p.quem || 'coisinho', p.estilo || 'desenho', p.ela ?? null, p.ele ?? null]);
export function montarFilme(p, elenco) { const f = escalar(filmeDeRoteiro(p.roteiro, p.ideia || p.nome), elenco, p); f.base = receita(p); if (p.filme?.formato) f.formato = p.filme.formato; if (p.filme?.posLegenda) f.posLegenda = p.filme.posLegenda; return f; }
/** O roteiro mudou depois que a animação foi montada? */
export function desatualizado(p, elenco) {
  if (!p?.filme || p.filme.falas?.length || !dividir(p.roteiro || '').length) return false; if (p.filme.base) return p.filme.base !== receita(p);
  const l = (f) => normalizar(f.cenas.map((c) => c.legenda).join(' ')); return l(p.filme) !== l(montarFilme(p, elenco));
}
export function filmeDeRoteiro(roteiro, nome) { const f = dividir(roteiro); if (!f.length) throw new Error('Escreva pelo menos uma frase de roteiro.'); const mem = { exp: [], lugar: 'marca', vezes: 0, troca: 0 }, r = novoFilme(nome); r.cenas = f.map((x, i) => cenaDe(x, tempoDe(x), i, f.length, mem)); return r; }
/** Com narração transcrita: cada fala vira cena com a duração real da voz. */
export function filmeDeFalas(falas, durAudio, nome) {
  const g = []; for (const s of falas) { const u = g.at(-1); if (u && u.fim - u.ini < 1.5) { u.texto += ` ${s.texto}`; u.fim = s.fim; } else g.push({ ...s }); }
  const mem = { exp: [], lugar: 'marca', vezes: 0, troca: 0 }, r = novoFilme(nome); r.cenas = g.map((s, i) => { const ini = i ? s.ini : 0, fim = g[i + 1]?.ini ?? Math.max(s.fim + 0.4, durAudio); return cenaDe(s.texto, +Math.max(0.6, fim - ini).toFixed(3), i, g.length, mem); }); r.falas = falas.map(({ ini, fim, texto }) => ({ ini, fim, texto })); return r;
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
