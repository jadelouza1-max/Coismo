// Ferramentas de português usadas por todos os módulos.
export const normalizar = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const palavras = (s) => normalizar(s).match(/[a-z0-9]+(?:-[a-z0-9]+)*/g) || [];
export const escapar = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const VAZIAS = new Set(palavras(`a o as os um uma uns umas de do da dos das em no na nos nas por pelo pela pelos pelas para pra pro com sem sob sobre entre ate
e ou mas nem que se como quando onde porque pois porem contudo entao logo assim tambem ja ainda so apenas mais menos muito muita muitos muitas pouco tao tanto
eu tu ele ela eles elas nos voce voces me te lhe seu sua seus suas meu minha meus minhas nosso nossa isso isto esse essa esses essas este esta estes estas aquele aquela aquilo
ser e sao foi era eram foram seria sendo sido estar esta estao estava estavam ter tem tinha tinham ter teve tido haver ha havia fazer faz fez feito fazem ir vai vao foi ia vem vir
poder pode podem podia dever deve devem querer quer dizer diz disse ver ve viu dar da deu ficar fica ficou nao sim aqui ali la agora depois antes hoje ontem amanha sempre nunca
qual quais quem cujo todo toda todos todas cada outro outra outros outras mesmo mesma algo alguem nada tudo coisa coisas vez vezes parte ainda proprio propria tras frente aos ao à às num numa dele dela deles delas
comeca comecam comecou parece parecem parecer aprendeu quase bem mal gente ne tipo la enquanto desde durante contra segundo primeiro dois duas tres`));

const LIGA = new Set(['de', 'do', 'da', 'dos', 'das', 'em', 'no', 'na']);
const VERBAL = /(?:ando|endo|indo|aram|eram|iram|ou|ava|avam|ei|asse|esse|ar|er|ir)$/;

export function frases(texto) {
  return String(texto ?? '').replace(/\s+/g, ' ').split(/(?<=[.!?…])\s+(?=["“A-ZÀ-Ú0-9])/).map((s) => s.trim()).filter(Boolean);
}

export const NUMERAIS = { zero: 0, um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, treze: 13, quatorze: 14, catorze: 14, quinze: 15, dezesseis: 16, dezessete: 17, dezoito: 18, dezenove: 19, vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90, cem: 100, cento: 100, duzentos: 200, trezentos: 300, quatrocentos: 400, quinhentos: 500, seiscentos: 600, setecentos: 700, oitocentos: 800, novecentos: 900, mil: 1000 };

/** "noventa e nove reais" vira "R$ 99"; "dois mil e cinco" vira "2005". Números de uma palavra até dez ficam por extenso. */
export function algarismos(texto) {
  const partes = String(texto ?? '').split(/(\s+)/), saida = [];
  for (let i = 0; i < partes.length; i++) {
    const val = (k) => { const w = normalizar(partes[k] || '').replace(/[.,;:!?]+$/, ''); return Object.hasOwn(NUMERAIS, w) ? NUMERAIS[w] : undefined; };
    if (val(i) === undefined) { saida.push(partes[i]); continue; }
    let j = i, soma = 0, qtd = 0, fim = i;
    for (;;) {
      const v = val(j); if (v === undefined) break;
      soma = v === 1000 ? (soma || 1) * 1000 : soma + v; qtd++; fim = j;
      if (/[.,;:!?]$/.test(partes[j])) break;
      j += 2; if (normalizar(partes[j]) === 'e' && val(j + 2) !== undefined) j += 2;
    }
    const pont = (partes[fim].match(/[.,;:!?]+$/) || [''])[0], moeda = !pont && /^reais\b/i.test(partes[fim + 2] || '');
    if (qtd === 1 && soma <= 10 && !moeda) { saida.push(partes[i]); continue; }
    if (moeda) { saida.push(`R$ ${soma}${partes[fim + 2].replace(/^reais/i, '')}`); i = fim + 2; } else { saida.push(`${soma}${pont}`); i = fim; }
  }
  return saida.join('');
}

const ANTES_DE_VERBO = new Set(['nao', 'ele', 'ela', 'eles', 'elas', 'voce', 'voces', 'eu', 'se', 'ja', 'a gente', 'nunca', 'sempre', 'quem']);
const ANTES_DE_NOME = new Set(['o', 'a', 'os', 'as', 'um', 'uma', 'do', 'da', 'dos', 'das', 'no', 'na', 'seu', 'sua', 'seus', 'suas', 'de', 'por', 'pelo', 'pela', 'ao', 'cada', 'esse', 'essa', 'este', 'esta']);
const ARTIGO = new Set(['o', 'a', 'os', 'as', 'um', 'uma', 'isso', 'para']);
const GENERICOS = new Set(palavras('esquerda direita cima baixo lado numero numeros motivo diferenca funciona objeto valor jeito forma maneira pessoa pessoas exemplo caso pesquisadores leitura proxima proximo parte estranha viva vivo espera'));
const NOMES_EM_R = new Set(palavras('mulher lugar celular prazer poder mar luar colher amor calor mulheres bar par ar altar jantar'));

/** Termos-chave do próprio texto. Uma noção leve de gramática separa nomes (assunto) de verbos (ação). */
export function termosChave(texto, n = 10) {
  const originais = String(texto ?? '').match(/[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*|[.,;:!?…]/gu) || [];
  const norm = originais.map(normalizar), total = norm.length || 1, conta = new Map();
  const somar = (ini, fim, pontos) => {
    const chave = norm.slice(ini, fim).join(' '), item = conta.get(chave) || { termo: originais.slice(ini, fim).join(' ').toLowerCase(), chave, vezes: 0, pontos: 0 };
    item.vezes++; item.pontos += pontos * (1.25 - 0.5 * (ini / total)); conta.set(chave, item);
  };
  const boa = (w) => w && /^[a-z]/.test(w) && w.length > 2 && !VAZIAS.has(w) && !Object.hasOwn(NUMERAIS, w);
  for (let i = 0; i < norm.length; i++) {
    const w = norm[i];
    if (!boa(w) || (/(?:ar|er|ir)$/.test(w) && !NOMES_EM_R.has(w))) continue;
    const ant = norm[i - 1], prox = norm[i + 1];
    const nome = ANTES_DE_NOME.has(ant), verbo = !nome && ((VERBAL.test(w) && w.length > 4) || ANTES_DE_VERBO.has(ant) || ARTIGO.has(prox) || !ant || /[.,;:!?]/.test(ant));
    somar(i, i + 1, (nome ? 1.35 : verbo ? 0.15 : 0.7) * Math.min(1.4, w.length / 6) * (GENERICOS.has(w) ? 0.3 : 1));
    if (nome && LIGA.has(prox) && boa(norm[i + 2]) && !VERBAL.test(norm[i + 2])) somar(i, i + 3, 1.9);
  }
  const saida = [];
  for (const t of [...conta.values()].filter((x) => x.pontos > 0.3).sort((a, b) => b.pontos - a.pontos || a.chave.localeCompare(b.chave))) {
    const raiz = t.chave.replace(/s$/, '');
    if (saida.some((s) => s.chave.split(' ').includes(t.chave) || s.chave.replace(/s$/, '') === raiz)) continue;
    saida.push(t);
    if (saida.length >= n) break;
  }
  return saida;
}

/** Semelhança entre dois textos (0 a 1) por trincas de palavras. */
export function semelhanca(a, b, tam = 3) {
  const conj = (t) => {
    const p = palavras(t), k = Math.min(tam, Math.max(1, p.length));
    return new Set(p.map((_, i) => p.slice(i, i + k).join(' ')).slice(0, p.length - k + 1));
  };
  const A = conj(a), B = conj(b);
  if (!A.size || !B.size) return 0;
  let comum = 0;
  for (const x of A) if (B.has(x)) comum++;
  return comum / (A.size + B.size - comum);
}

export function semente(txt) {
  let h = 2166136261;
  for (const c of String(txt)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function sorteador(seed) {
  let s = (typeof seed === 'number' ? seed : semente(seed)) >>> 0;
  return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const relogio = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
