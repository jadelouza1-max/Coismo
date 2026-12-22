// Decide as três propostas: o que muda entre elas é conceito, quadro, tratamento, composição e letra, não só a cor.
import { direcaoDe } from '../art-direction/direcoes.js';
import { sorteador } from '../audience-intelligence/texto.js';
import { oklab, deOklab, deHex, hex, contraste } from '../video-analyzer/visao.js';

const girar = (h, graus, L, C) => { const [l, a, b] = oklab(...deHex(h)), c = C ?? Math.max(0.1, Math.hypot(a, b)), t = Math.atan2(b, a) + (graus * Math.PI) / 180; return hex(deOklab(L ?? l, Math.cos(t) * c, Math.sin(t) * c)); };
/** Papéis de cor a partir da paleta medida no vídeo. */
export function papeis(pal) {
  const p = pal.length ? pal : [{ hex: '#1a1a1a', luz: 0.2, croma: 0, parte: 1 }, { hex: '#e8e4da', luz: 0.9, croma: 0, parte: 0.3 }];
  const escura = p.reduce((m, c) => (c.luz < m.luz ? c : m)), clara = p.reduce((m, c) => (c.luz > m.luz ? c : m)), viva = [...p].sort((a, b) => b.croma * Math.sqrt(b.parte + 0.02) - a.croma * Math.sqrt(a.parte + 0.02))[0];
  const cEsc = escura.luz > 0.32 ? girar(escura.hex, 0, 0.2, 0.03) : escura.hex, cCla = clara.luz < 0.78 ? girar(clara.hex, 0, 0.94, 0.02) : clara.hex;
  return { fundo: p[0].hex, escura: cEsc, clara: cCla, viva: viva.croma > 0.05 ? viva.hex : girar(viva.hex, 30, 0.6, 0.15), temCor: viva.croma > 0.05 };
}
/** Aproxima ou afasta a luz de uma cor até o contraste com a outra ficar confortável, preservando o matiz. */
export function ajustar(cor, contra, min = 4.6) {
  let [L, a, b] = oklab(...deHex(cor)); const dir = oklab(...deHex(contra))[0] > L ? -1 : 1; let h = cor;
  for (let i = 0; i < 40 && contraste(deHex(h), deHex(contra)) < min; i++) { L += dir * 0.012; if (L < 0.05 || L > 0.98) break; h = hex(deOklab(L, a, b)); }
  return h;
}
const legivel = (fundo, ...cand) => cand.map((c) => ({ c, k: contraste(deHex(fundo), deHex(c)) })).sort((a, b) => b.k - a.k)[0].c;

export function propor({ quadros, pal, nichoId, semente, textos, giro = 0, recentes = [] }) {
  const d = direcaoDe(nichoId), r = sorteador(`${semente}|${giro}`), c = papeis(pal), fixo = sorteador(semente);
  // Evita repetir a combinação das últimas capas: a grade do perfil não pode parecer molde.
  const usados = (k) => recentes.slice(-4).map((x) => x[k]);
  const rodar = (lista, k, passo) => { const g = [...lista.slice((giro + passo) % lista.length), ...lista.slice(0, (giro + passo) % lista.length)], u = usados(k); return g.sort((a, b) => u.includes(a) - u.includes(b)); };
  const base = Math.floor(fixo() * 3), fontes = rodar(d.fontes, 'fonte', base), autorais = rodar(d.autorais, 'tratamento', base), enigmas = rodar(d.enigmas, 'tratamento', base);
  const ordem = quadros.map((q, i) => ({ q, i })), porNota = [...ordem].sort((a, b) => b.q.nota - a.q.nota), g = (l, k) => l[(k + giro) % l.length].i;
  const recort = porNota.filter((x) => x.q.recortavel && x.q.area > 0.05);
  let autoral = autorais[0]; if (autoral === 'recorte' && !recort.length) autoral = autorais[1];
  let enigma = enigmas[0]; if (enigma === 'intruso' && !recort.length) enigma = enigmas[1];
  const q0 = g(porNota, 0), livre = (l, fora) => (l.find((x) => !fora.includes(x.i)) || l[0]).i;
  const precisa = (t) => (t === 'recorte' || t === 'intruso' ? recort : porNota), q1 = livre(precisa(autoral).slice(giro % precisa(autoral).length).concat(precisa(autoral)), [q0]), q2 = livre(precisa(enigma), [q0, q1]);
  const inesperada = girar(c.viva, [165, -120, 90][Math.floor(r() * 3)], 0.78, 0.13);
  const T = (k) => textos[(k + giro) % textos.length];
  const campo0 = autoral === 'recorte' ? [c.viva, inesperada, c.clara][Math.floor(r() * 3)] : c.viva;
  const tintaCampo = legivel(campo0, c.escura, c.clara), campo = ajustar(campo0, tintaCampo), tintaTarja = legivel(c.viva, c.clara, c.escura), viva = enigma === 'tarja' ? ajustar(c.viva, tintaTarja) : c.viva;
  return [
    { id: 'fiel', nome: 'Fiel ao vídeo', porque: 'Mantém fundo, cores e traço do original. Quem clica encontra exatamente o que a capa prometeu.', tratamento: 'respiro', quadro: q0, fonte: fontes[0], texto: T(0), cores: { fundo: c.fundo, tinta: legivel(c.fundo, c.clara, c.escura), acento: c.viva }, posicao: 'auto' },
    { id: 'autoral', nome: 'Direção autoral', porque: `${d.nome}: ${d.conceito}`, tratamento: autoral, quadro: q1, fonte: fontes[1 % fontes.length], texto: T(1), cores: { fundo: campo, tinta: tintaCampo, acento: campo0 === c.viva ? c.clara : c.viva }, posicao: 'topo' },
    { id: 'experimental', nome: 'Curiosidade visual', porque: { tarja: 'Esconde justamente o que a pessoa quer ver.', lupa: 'Amplia um detalhe que passou despercebido.', fatias: 'Desalinha a imagem e obriga o olho a remontar.', espelho: 'O reflexo não confere com a cena.', intruso: 'Um elemento da repetição se comporta diferente.' }[enigma], tratamento: enigma, quadro: q2, fonte: fontes[2 % fontes.length], texto: T(2), cores: { fundo: c.escura, tinta: c.clara, acento: viva }, posicao: 'auto' },
  ].map((x) => ({ ...x, cores: { ...x.cores, clara: c.clara, escura: c.escura }, escala: 1, semente: Math.floor(r() * 1e9) }));
}
export const TRATAMENTOS = { respiro: 'Cena original com respiro', recorte: 'Recorte sobre cor', 'corte-diagonal': 'Corte diagonal', reticula: 'Retícula impressa', dueto: 'Duas tintas', tarja: 'Tarja', lupa: 'Lupa', fatias: 'Fatias', espelho: 'Reflexo falso', intruso: 'O intruso' };
