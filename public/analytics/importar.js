// Importa planilhas exportadas das próprias plataformas (CSV/TSV). Só lê colunas que reconhece e mostra o que ignorou.
import { normalizar } from '../audience-intelligence/texto.js';
import { num } from './metricas.js';
const COL = [
  ['titulo', /^(titulo|title|video title|titulo do video|video|descricao|description|caption|legenda|conteudo|content)$/], ['data', /(data de publicacao|publish(ed)? ?(time|date)?|post time|horario de publicacao|^data$|^date$|time published|data e hora)/],
  ['views', /^(visualizacoes|views|video views|plays|reproducoes|impressoes de video|total views|visualizacoes do video)$/], ['retencao', /(porcentagem visualizada media|average percentage viewed|retencao|percentual medio|average view percentage)/], ['compartilhamentos', /(compartilhamentos|shares)/], ['salvamentos', /(salvamentos|saves|favoritos|favorites|saved)/],
  ['comentarios', /(comentarios|comments)/], ['seguidores', /(inscritos|subscribers|novos seguidores|new followers|seguidores (ganhos|conquistados)|follows)/], ['receita', /(receita|revenue|earnings|ganhos)/], ['duracao', /^(duracao|duration)/],
];
export function lerTabela(txt) {
  const t = txt.replace(/^\ufeff/, ''), l1 = t.slice(0, t.indexOf('\n') < 0 ? undefined : t.indexOf('\n')), sep = ['\t', ';', ','].sort((a, b) => l1.split(b).length - l1.split(a).length)[0], linhas = [[]]; let campo = '', asp = false;
  for (let i = 0; i < t.length; i++) { const c = t[i]; if (asp) { if (c === '"' && t[i + 1] === '"') { campo += '"'; i++; } else if (c === '"') asp = false; else campo += c; } else if (c === '"') asp = true; else if (c === sep) { linhas.at(-1).push(campo); campo = ''; } else if (c === '\n') { linhas.at(-1).push(campo.replace(/\r$/, '')); campo = ''; linhas.push([]); } else campo += c; }
  linhas.at(-1).push(campo); return linhas.filter((l) => l.some((c) => c.trim()));
}
const MES = { jan: 1, fev: 2, feb: 2, mar: 3, abr: 4, apr: 4, mai: 5, may: 5, jun: 6, jul: 7, ago: 8, aug: 8, set: 9, sep: 9, out: 10, oct: 10, nov: 11, dez: 12, dec: 12 };
export function lerData(v, mesPrimeiro = false) {
  const s = normalizar(v); let m, y, mo, d;
  if ((m = s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/))) [, y, mo, d] = m; else if ((m = s.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/))) { [, d, mo, y] = m; if (mesPrimeiro || +mo > 12) [d, mo] = [mo, d]; }
  else if ((m = s.match(/(\d{1,2}) (?:de )?([a-z]{3})[a-z.]* (?:de )?(\d{4})/))) { d = m[1]; mo = MES[m[2]]; y = m[3]; } else if ((m = s.match(/([a-z]{3})[a-z]* (\d{1,2}),? (\d{4})/))) { mo = MES[m[1]]; d = m[2]; y = m[3]; }
  if (!y || !mo || mo > 12 || d > 31) return {}; const h = s.match(/(\d{1,2}):(\d{2})(?::\d{2})?\s*(am|pm)?/), z = (n) => String(n).padStart(2, '0'); let hora = ''; if (h) { let H = +h[1]; if (h[3] === 'pm' && H < 12) H += 12; if (h[3] === 'am' && H === 12) H = 0; hora = `${z(H)}:${h[2]}`; }
  return { data: `${y}-${z(mo)}-${z(d)}`, hora };
}
export function importar(txt, plataforma) {
  const [cab, ...corpo] = lerTabela(txt); if (!cab || !corpo.length) throw new Error('O arquivo está vazio ou não é uma tabela CSV.');
  const mapa = {}, ignoradas = []; cab.forEach((c, i) => { const n = normalizar(c).replace(/\(.*?\)/g, '').trim(), a = COL.find(([k, re]) => mapa[k] === undefined && re.test(n)); if (a) mapa[a[0]] = i; else ignoradas.push(c.trim()); });
  if (mapa.views === undefined) throw new Error(`Não achei a coluna de visualizações. Colunas do arquivo: ${cab.join(', ')}.`);
  // Planilha em inglês com barra costuma usar mês/dia; se alguma linha provar o contrário, respeita.
  const datas = mapa.data === undefined ? [] : corpo.map((l) => l[mapa.data] || ''), ingles = /[a-z]/.test(cab.join('')) && /views|publish|time/i.test(cab.join(' ')) && !datas.some((d) => +(d.match(/^(\d{1,2})\//)?.[1] || 0) > 12);
  const posts = corpo.filter((l) => !/^(total|totais)$/i.test((l[0] || '').trim())).map((l) => { const g = (k) => (mapa[k] === undefined ? null : l[mapa[k]]), dur = String(g('duracao') || '').match(/^(\d+):(\d{2})$/); return { plataforma, titulo: (g('titulo') || 'Sem título').slice(0, 160), ...lerData(g('data') || '', ingles), views: num(g('views')), retencao: num(g('retencao')), compartilhamentos: num(g('compartilhamentos')), salvamentos: num(g('salvamentos')), comentarios: num(g('comentarios')), seguidores: num(g('seguidores')), receita: num(g('receita')), duracao: dur ? +dur[1] * 60 + +dur[2] : num(g('duracao')), fonte: 'planilha' }; }).filter((p) => p.views !== null);
  return { posts, reconhecidas: Object.keys(mapa), ignoradas };
}
