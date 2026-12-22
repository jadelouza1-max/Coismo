// Palavras da capa: curtas, tiradas do roteiro, diferentes entre si e diferentes do título.
import { normalizar } from '../audience-intelligence/texto.js';
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export function textosDeCapa(ativos) {
  const c = [], por = (t, f) => { t = cap(t.trim()); const n = t.split(/\s+/).length; if (n <= 5 && t.length <= 34 && t.length >= 3 && !c.some((x) => normalizar(x.t) === normalizar(t))) c.push({ t, f }); };
  const inicio = ativos.fala.filter((f) => f.pos < 0.72).map((f) => f.texto).join(' ');
  for (const f of ativos.abertas) {
    let m; const s = f.texto.replace(/[.!…]+$/, '');
    if ((m = s.match(/não .* por (\p{L}+)$/u))) por(`Não foi ${m[1]}`, 5);
    if ((m = s.match(/não .*parecer (\p{L}+)$/u))) por(`Parece ${m[1]}?`, 5);
    if (/\?$/.test(s)) por(s, 4.5);
    if (s.split(/\s+/).length <= 5 && f.forca > -0.5) por(s, 3 + f.forca / 3);
    for (const p of s.split(/[,;:]\s*/)) if (p !== s && /^(?:o|a|os|as|seu|sua|você|ele|ela) /i.test(p) && p.split(' ').length <= 5) por(p.replace(/^(ele|ela) (?=\p{L}+$)/iu, (m) => `E ${m.toLowerCase()}`), 3.4);
  }
  const din = inicio.match(/R\$ \d[\d.,]*\d|R\$ \d/); if (din) por(`Por que ${din[0]}?`, 4.6);
  for (const t of ativos.termos.slice(0, 4)) por(t.includes(' ') ? `O ${t}`.replace(/^O (\S+a) /, 'A $1 ') : `E ${/(?:a|ade|agem|ção)$/.test(t) ? 'a' : 'o'} ${t}?`, t.includes(' ') ? 3.2 : 1.5);
  const r = c.sort((a, b) => b.f - a.f).map((x) => x.t);
  return r.length ? r : ['Olhe de novo'];
}
/** Confere a capa como peça de comunicação, não só como imagem. */
export function revisarTextoCapa(texto, titulo = '') {
  const p = [], n = texto.trim().split(/\s+/).filter(Boolean).length;
  if (n > 5) p.push({ nivel: 'aviso', texto: `${n} palavras. Até 5 se leem de relance na grade do perfil.` });
  if (/@\w/.test(texto)) p.push({ nivel: 'erro', texto: 'Nome de usuário não entra na arte.' });
  if (/#/.test(texto)) p.push({ nivel: 'erro', texto: 'Hashtag não entra na arte.' });
  if (titulo && normalizar(titulo).replace(/\W/g, '') === normalizar(texto).replace(/\W/g, '')) p.push({ nivel: 'aviso', texto: 'Repete o título. A capa rende mais quando completa a frase em vez de duplicá-la.' });
  return p;
}
