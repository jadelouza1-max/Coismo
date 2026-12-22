// Leitura estrutural de atenção: gatilhos, gancho, viradas e trechos frágeis.
// Não é previsão de retenção. É um diagnóstico do que existe no vídeo, com o segundo em que acontece.
import { normalizar, frases } from './texto.js';

const GATILHOS = {
  curiosidade: { nome: 'Curiosidade', ativa: true, re: /\b(por que|porque sera|motivo|segredo|estranh\w+|ninguem (?:sabe|explica|percebe)|misteri\w+|descobr\w+|sabia|escondid\w+|por tras)\b/ },
  surpresa: { nome: 'Quebra de expectativa', ativa: true, re: /\b(na verdade|so que|parece\w* .* mas|nao foi feit\w|nao e (?:o que|por)|nao \w+ .* por|ao contrario|mas a parte|acontece que|vinganca)\b/ },
  ameaca: { nome: 'Perda ou ameaça', ativa: true, re: /\b(perd\w+|perigo\w*|golpe|engan\w+|truque|armadilha|cuidado|risco|medo|morr\w+|divida)\b/ },
  indignacao: { nome: 'Indignação', ativa: true, re: /\b(injust\w+|absurdo|explor\w+|abus\w+|mentira|manipul\w+|roub\w+)\b/ },
  admiracao: { nome: 'Admiração', ativa: true, re: /\b(impressionante|enorme|milhoes|bilhoes|maior do mundo|jamais|unico|genial|extraordinari\w+)\b/ },
  identificacao: { nome: 'Identificação pessoal', ativa: false, re: /\b(voce|voces|seu|sua|a gente|todo mundo ja)\b/ },
  ternura: { nome: 'Ternura', ativa: false, re: /\b(filhote|carinho|abraco|saudade|mae|filh[oa]s?|cuida\w*|amor)\b/ },
  humor: { nome: 'Humor', ativa: true, re: /\b(engracad\w+|rir|riu|piada|ridicul\w+|kkk+)\b/ },
};
const VIRADA = /^(mas|so que|porem|na verdade|acontece que|ate que|ai|entao|e ai|ou seja|o problema)\b/;
const ABRE = /\b(vem agora|tem outro motivo|ainda nao|espera|o pior|a parte estranha|mas tem|tem um detalhe|so que tem|voce vai entender)\b/;

const GANCHOS = [
  ['pergunta', 'Pergunta', (o) => /\?/.test(o)],
  ['contradicao', 'Contradição', (o, n) => /\bnao\b.*\b(foi feit\w|e |sao |por|porque|para)\b|\bparece\b|\bao contrario\b/.test(n)],
  ['numero', 'Número concreto', (o, n) => /\d|\b(milhoes|bilhoes|metade|dobro)\b/.test(n)],
  ['segunda-pessoa', 'Fala direto com a pessoa', (o, n) => /\b(voce|seu|sua|seus|suas)\b/.test(n)],
  ['cena', 'Cena em andamento', (o, n) => /\b(ele|ela|um homem|uma mulher|era|estava|em \d{4})\b/.test(n)],
];

export function lerGancho(trechos, serie = []) {
  const primeiro = trechos[0];
  if (!primeiro) return { nota: null, tipos: [], frase: '', observacoes: ['Sem fala transcrita nos primeiros segundos. O gancho precisa ser avaliado pela imagem.'] };
  const frase = frases(primeiro.texto)[0] || primeiro.texto, n = normalizar(frase);
  const tipos = GANCHOS.filter(([, , t]) => t(frase, n)).map(([id, nome]) => ({ id, nome }));
  const obs = [];
  let nota = 40 + Math.min(36, tipos.length * 14);
  const palavras = n.split(/\s+/).length;
  if (primeiro.ini > 0.8) { nota -= 15; obs.push(`A voz só entra em ${primeiro.ini.toFixed(1)} s. Corte o começo para a fala abrir junto com a imagem.`); }
  if (palavras > 16) { nota -= 12; obs.push(`A primeira frase tem ${palavras} palavras. Tente chegar ao conflito em até 12.`); }
  else if (palavras <= 12) nota += 8;
  if (/^(oi|ola|fala|bom dia|boa noite|e ai|bem-vind|hoje (?:eu )?v(?:ou|amos)|neste video|nesse video)/.test(n)) { nota -= 25; obs.push('Começa com saudação ou anúncio do vídeo. Isso gasta o único segundo garantido.'); }
  const inicio = serie.filter((s) => s.t <= 3);
  if (inicio.length > 2) {
    const mov = Math.max(...inicio.map((s) => s.mudanca));
    if (mov < 0.02) { nota -= 10; obs.push('A imagem quase não se move nos primeiros 3 s. Traga um movimento ou corte já no primeiro segundo.'); } else nota += 8;
  }
  if (!tipos.length) obs.push('A primeira frase não cria pergunta, contradição nem cena. Teste abrir por uma frase mais adiante do roteiro.');
  if (!obs.length) obs.push('Estrutura de abertura sólida: conflito cedo, frase curta e imagem em movimento.');
  return { nota: Math.max(5, Math.min(96, Math.round(nota))), tipos, frase, observacoes: obs };
}

export function lerGatilhos(trechos) {
  const saida = [];
  for (const [id, g] of Object.entries(GATILHOS)) {
    const achados = trechos.filter((t) => g.re.test(normalizar(t.texto)));
    if (achados.length) saida.push({ id, nome: g.nome, ativa: g.ativa, vezes: achados.length, exemplos: achados.slice(0, 2).map((t) => ({ t: t.ini, texto: t.texto })) });
  }
  return saida.sort((a, b) => b.vezes - a.vezes);
}

/** Curva por segundo + momentos anotados. serie: [{t, mudanca 0..1}], volume: [{t, rms}] */
export function lerRitmo(trechos, serie, volume, duracao) {
  const n = Math.max(1, Math.ceil(duracao)), curva = [], momentos = [];
  for (let s = 0; s < n; s++) {
    const fala = trechos.find((t) => t.ini <= s + 0.5 && t.fim >= s);
    const mov = serie.filter((x) => x.t >= s - 0.5 && x.t < s + 1.5).reduce((m, x) => Math.max(m, x.mudanca), 0);
    const nt = fala ? normalizar(fala.texto) : '';
    let v = 30 + Math.min(28, mov * 220);
    if (fala) { v += 14; if (VIRADA.test(nt)) v += 14; if (ABRE.test(nt)) v += 12; if (GATILHOS.surpresa.re.test(nt) || GATILHOS.curiosidade.re.test(nt)) v += 8; }
    if (s < 3) v += 6;
    curva.push(Math.min(100, Math.round(v)));
  }
  for (const [i, t] of trechos.entries()) {
    const nt = normalizar(t.texto);
    if (ABRE.test(nt)) momentos.push({ t: t.ini, tipo: 'laco', titulo: 'Laço aberto', texto: t.texto });
    else if (i && VIRADA.test(nt)) momentos.push({ t: t.ini, tipo: 'virada', titulo: 'Virada', texto: t.texto });
    const prox = trechos[i + 1];
    if (prox && prox.ini - t.fim > 1.4) momentos.push({ t: t.fim, tipo: 'fragil', titulo: 'Silêncio', texto: `${(prox.ini - t.fim).toFixed(1)} s sem fala. Se não for pausa dramática, corte.` });
  }
  let parado = null;
  for (const s of [...serie, { t: duracao, mudanca: 1 }]) {
    if (s.mudanca < 0.008) parado ??= s.t;
    else { if (parado !== null && s.t - parado > 3.5) momentos.push({ t: parado, tipo: 'fragil', titulo: 'Imagem parada', texto: `${(s.t - parado).toFixed(1)} s praticamente sem mudança visual.` }); parado = null; }
  }
  const palavras = trechos.reduce((a, t) => a + t.texto.split(/\s+/).length, 0);
  const falado = trechos.reduce((a, t) => a + Math.max(0, t.fim - t.ini), 0);
  return { curva, momentos: momentos.sort((a, b) => a.t - b.t), palavrasPorMinuto: falado > 3 ? Math.round((palavras / falado) * 60) : null };
}

/** Potenciais com justificativa. Escala em palavras, porque um número aqui fingiria precisão. */
export function lerPotenciais({ trechos, gatilhos, gancho, ritmo, nicho, duracao }) {
  const txt = normalizar(trechos.map((t) => t.texto).join(' ')), tem = (id) => gatilhos.some((g) => g.id === id);
  if (!trechos.length) return [];
  const nivel = (p) => (p >= 3 ? 'forte' : p >= 2 ? 'moderado' : 'fraco');
  const ativos = gatilhos.filter((g) => g.ativa).length;
  const util = /\b(da proxima vez|passo|como (?:fazer|evitar|saber)|leia|evite|confira|lembre|regra|dica)\b/.test(txt);
  const lacos = ritmo.momentos.filter((m) => m.tipo !== 'fragil').length, frageis = ritmo.momentos.length - lacos;
  const nominal = /\b(mae|pai|amig\w+|namorad\w+|marido|esposa|chefe|gato|cachorro|irma\w*|dono)\b/.test(txt);
  const novo = /\b(pesquisador\w*|estudo|experimento\w*|descobr\w+|cientist\w+|em \d{4}|ninguem)\b/.test(txt);
  return [
    { id: 'retencao', nome: 'Retenção', nivel: nivel((gancho.nota >= 65 ? 1.5 : gancho.nota >= 50 ? 1 : 0) + Math.min(2, lacos * 0.7) - (frageis > 1 ? 1 : 0)), porque: `${lacos} virada(s) ou laço(s) aberto(s) e ${frageis} trecho(s) frágil(eis).` },
    { id: 'compartilhar', nome: 'Compartilhamento', nivel: nivel(Math.min(2, ativos * 0.8) + (nominal ? 1 : 0)), porque: `${ativos ? `Ativa ${gatilhos.filter((g) => g.ativa).map((g) => g.nome.toLowerCase()).slice(0, 3).join(', ')}` : 'Não ativa emoção de alta energia'}${nominal ? ' e fala de alguém que a pessoa conhece' : ''}.` },
    { id: 'salvar', nome: 'Salvamento', nivel: nivel((util ? 2 : 0) + (novo ? 1 : 0)), porque: util ? 'Entrega algo para usar depois.' : 'Não há instrução ou referência que faça a pessoa querer voltar.' },
    { id: 'busca', nome: 'Busca', nivel: nivel((nicho.confianca === 'alta' ? 2 : nicho.confianca === 'média' ? 1.5 : 0) + (novo ? 0.6 : 0)), porque: nicho.id ? `Assunto reconhecível (${nicho.sub || nicho.nome}).` : 'O assunto não aparece com nome claro na fala.' },
    { id: 'seguir', nome: 'Virar seguidor', nivel: nivel((tem('identificacao') ? 1 : 0) + (lacos ? 1 : 0) + (nicho.confianca === 'alta' ? 1 : 0)), porque: duracao < 20 ? 'Vídeo curto demais para fixar quem você é. A capa e a primeira linha precisam fazer isso.' : 'Depende de a pessoa perceber que há mais do mesmo ângulo no seu perfil.' },
  ];
}
