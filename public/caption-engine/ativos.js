// Extrai do roteiro a matéria-prima das legendas. Tudo que sai daqui foi dito no vídeo.
import { frases, termosChave, normalizar, algarismos } from '../audience-intelligence/texto.js';
import { ETIQUETAS, ehTermoDeNicho } from '../audience-intelligence/nichos.js';

const CONECTOR = /^(?:mas|s[óo] que|por[ée]m|ent[ãa]o|ou seja|ent[ãa]o|e|a[íi]|na verdade|acontece que|isso porque)\s*[:,]?\s+/i;
const maiuscula = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const semPonto = (s) => s.replace(/[.…]+$/, '');
export const limpar = (s) => maiuscula(s.trim().replace(CONECTOR, '').trim());

export function extrairAtivos({ trechos, contexto = {}, nicho = {}, gancho = {} }) {
  const texto = algarismos(trechos.map((t) => t.texto).join(' '));
  const lista = frases(texto), n = lista.length;
  const fala = lista.map((f, i) => {
    const t = normalizar(f), tam = f.split(/\s+/).length, pos = n > 1 ? i / (n - 1) : 0;
    const depende = /^(?:ele|ela|eles|elas|isso|esse|essa|este|esta|ou seja|entao|se )/.test(t);
    let forca = 0;
    if (/\bnao\b/.test(t)) forca += 2;
    if (/\d|\b(?:pesquisadores|experimentos?|estudo)\b/.test(t)) forca += 1.2;
    if (/\b(?:voce|seu|sua)\b/.test(t)) forca += 1.2;
    if (/\b(?:parece|sensacao|truque|motivo|maldade|vinganca|segredo|medo|estranh\w)\b/.test(t)) forca += 1.6;
    if (tam > 18) forca -= 2; if (tam < 5) forca -= 1.5; if (depende) forca -= 1.2;
    if (/vem agora|tem outro motivo|vamos ver|calma/.test(t)) forca -= 3;
    return { i, texto: limpar(f), bruto: f, pos, tam, forca, depende };
  });
  const corte = n > 4 ? 0.72 : 1.1; // o terço final guarda o desfecho e não vai para títulos
  const abertas = fala.filter((f) => f.pos < corte).sort((a, b) => b.forca - a.forca || a.i - b.i);
  const utilidade = fala.find((f) => /\b(?:da proxima vez|para evitar|confira|leia|repare|lembre|observe)\b/.test(normalizar(f.texto)));
  const mecanismo = fala.filter((f) => f.pos > 0.12 && f.pos < corte && f.tam >= 7 && f.forca > -1).sort((a, b) => a.i - b.i);
  const fonte = [texto, contexto.resumo].filter(Boolean).join('. ');
  return { texto, fala, abertas, mecanismo, utilidade, desfecho: contexto.desfecho || (n > 4 ? lista.slice(-2).join(' ') : ''), termos: termosChave(fonte, 12).map((t) => t.termo), gancho: gancho.frase ? limpar(algarismos(gancho.frase)) : fala[0]?.texto || '', nicho };
}

/** Hashtags: primeiro o assunto do subnicho, depois substantivos do vídeo que pertencem a algum nicho. Verbo e palavra solta não entram. */
export function hashtags(ativos, max) {
  const doVideo = ativos.termos.filter((t) => !t.includes(' ') && ehTermoDeNicho(t)).slice(0, 2);
  const [a, ...resto] = ETIQUETAS[ativos.nicho.sub] || [];
  const vistos = new Set(), saida = [];
  for (const c of [a, ...doVideo, ...resto]) {
    if (!c) continue;
    const tag = c.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''), k = normalizar(tag).replace(/s$/, '');
    if (tag.length < 4 || vistos.has(k) || /^co+ismo/.test(k)) continue;
    vistos.add(k); saida.push(`#${tag}`);
    if (saida.length >= max) break;
  }
  return saida;
}

/** Títulos por transformação gramatical das próprias frases. Se o roteiro render poucos, devolve poucos. */
export function titulosDe(ativos) {
  const saida = [];
  const por = (t, forca) => { t = limpar(semPonto(String(t).trim()).replace(/[,;:]$/, '')); if (t.length >= 16 && t.length <= 78 && !/\b(?:isso|esse|essa)\b/i.test(t)) saida.push({ t, forca: forca - (t.length > 60 ? 1.5 : 0) }); };
  for (const f of ativos.abertas) {
    if (f.forca < -0.5) continue;
    const s = semPonto(f.texto); let m;
    if ((m = s.match(/^(.{4,40}?) não (\p{L}+) (.{3,40}?) por (\p{L}+)$/u))) por(`Por que ${m[1].charAt(0).toLowerCase()}${m[1].slice(1)} ${m[2]} ${m[3]}? Não é ${m[4]}`, f.forca + 2);
    if ((m = s.match(/^(.{4,45}?) não (foi feit[oa]|serve|existe) para (.+)$/u))) por(`${m[1]} ${m[2]} para quê?`, f.forca + 2);
    if ((m = s.match(/^Quando (.{8,50}?), (.+)$/u))) por(`O que acontece quando ${m[1]}`, f.forca + 1);
    if ((m = s.match(/^(.{12,}?), e (.{16,})$/u))) por(m[2], f.forca);
    if ((m = s.match(/^.{4,}?: (.{16,})$/u)) && !/^(?:ele|ela) /i.test(m[1])) por(m[1], f.forca);
    if (!f.depende) por(s, f.forca);
  }
  return saida.sort((a, b) => b.forca - a.forca).map((x) => x.t);
}

// Perguntas que só fazem sentido para quem viveu a situação. Uma por vídeo, sem repetir as recentes.
const PERGUNTAS = {
  financas: ['Qual foi a última compra em que você só fez a conta depois de pagar?', 'Em que loja isso acontece mais com você?', 'Você lembra de um preço que mudou sua decisão na hora do caixa?', 'Quem na sua casa percebe esse tipo de coisa primeiro?', 'Você já desistiu de algo no caixa por causa disso?'],
  psicologia: ['Em que situação você percebe isso em si mesma?', 'Você notou isso sozinha ou alguém precisou apontar?', 'Quando foi a última vez que sua cabeça fez isso com você?', 'Isso aparece mais no trabalho ou em casa?'],
  historias: ['O que você teria feito no lugar dessa pessoa?', 'Em que momento você começou a desconfiar?', 'Alguém da sua família tem uma história parecida?', 'Qual detalhe ficou na sua cabeça?'],
  curiosidades: ['Você conhecia essa explicação ou aprendeu outra?', 'Quem te ensinou o contrário?', 'Que outra coisa comum você nunca entendeu por que é assim?', 'Isso é diferente na sua cidade?'],
  medicina: ['Alguém já tinha te explicado isso em uma consulta?', 'Você associava isso a outra causa?', 'Que dúvida sobre isso você nunca teve coragem de perguntar?'],
  animais: ['O seu faz isso olhando para você ou finge que não foi ele?', 'Qual foi a coisa mais cara que o seu já derrubou?', 'O seu tem um horário certo para aprontar?', 'Quem na casa ele escolhe para provocar?'],
  humor: ['Quem da sua família faz exatamente isso?', 'Isso já aconteceu com você em público?', 'Você seria qual dos dois?'],
  misterios: ['Qual é a sua teoria?', 'Que detalhe não fecha para você?', 'Você acredita na versão oficial?'],
  quiz: ['Em qual você travou?', 'Quantas você acertou sem voltar o vídeo?', 'Qual resposta você ainda acha que está errada?'],
  relacionamentos: ['Você já esteve de qual lado dessa situação?', 'Quanto tempo você levou para perceber?', 'O que você diria hoje para quem está passando por isso?', 'Isso era comum na casa em que você cresceu?'],
  tecnologia: ['Você já tinha reparado nisso no seu celular?', 'Você mudaria essa configuração hoje?', 'Quem na sua família precisa saber disso?'],
  geral: ['O que nessa história é diferente com você?', 'Em que momento você percebeu isso na sua vida?', 'Qual parte você explicaria de outro jeito?'],
};
export function perguntaGenuina(ativos, usadas = [], giro = 0) {
  const lista = PERGUNTAS[ativos.nicho.id] || PERGUNTAS.geral;
  const livres = lista.filter((p) => !usadas.some((u) => u.includes(p)));
  const fonte = livres.length ? livres : lista;
  return fonte[giro % fonte.length];
}
