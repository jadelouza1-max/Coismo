// Pequeno motor de tela: todo valor é escapado, a menos que venha de outro h``.
import { escapar } from '../audience-intelligence/texto.js';
class Html { constructor(s) { this.s = s; } toString() { return this.s; } }
const um = (v) => (v instanceof Html ? v.s : Array.isArray(v) ? v.map(um).join('') : v === null || v === undefined || v === false ? '' : escapar(v));
export const h = (p, ...v) => new Html(p.reduce((a, s, i) => a + um(v[i - 1]) + s));
export const nada = h``;
const DIGITA = (n) => n.localName === 'textarea' || (n.localName === 'input' && !/^(checkbox|radio|range|color|file|button)$/.test(n.type));
/** Ajusta a tela que já existe em vez de recriá-la: foco, teclado, rolagem, listas abertas e toques em andamento continuam vivos. */
function atributos(a, n) {
  const fixo = a.localName === 'canvas' ? ['width', 'height'] : a.localName === 'details' ? ['open'] : [];
  for (const { name } of [...a.attributes]) if (!n.hasAttribute(name) && !fixo.includes(name)) a.removeAttribute(name);
  for (const { name, value } of n.attributes) if (a.getAttribute(name) !== value && !(fixo.includes(name) && name === 'open')) a.setAttribute(name, value);
}
function valor(a, n) {
  const ativo = document.activeElement === a; if (a.localName === 'select') { if (!ativo || a.value !== n.value) a.value = n.value; return; }
  if (a.type === 'checkbox' || a.type === 'radio') { a.checked = n.checked; return; } if (a.type === 'file' || (ativo && a.type === 'number')) return;
  if (a.value !== n.value) { const s = ativo && DIGITA(a) ? [a.selectionStart, a.selectionEnd] : null; a.value = n.value; if (s) try { a.setSelectionRange(...s); } catch { /* campo sem seleção */ } }
}
const igual = (a, n) => a.nodeName === n.nodeName && (a.nodeType !== 1 || (a.id === n.id && a.type === n.type && a.dataset.ilha === n.dataset.ilha && a.dataset.a === n.dataset.a));
export function ajustar(el, novo) {
  let a = el.firstChild;
  for (const n of [...novo.childNodes]) {
    let q = a; while (q && !igual(q, n)) q = q.nextSibling;
    if (!q) { el.insertBefore(n, a); continue; } while (a !== q) { const x = a.nextSibling; a.remove(); a = x; } a = q.nextSibling;
    if (q.nodeType !== 1) { if (q.data !== n.data) q.data = n.data; continue; } atributos(q, n); if (q.dataset.ilha === undefined && q.dataset.proprio === undefined && q.localName !== 'textarea') ajustar(q, n); if (/^(input|select|textarea)$/.test(q.localName)) valor(q, n);
  }
  while (a) { const x = a.nextSibling; a.remove(); a = x; }
}
export function pintar(el, html, depois = () => {}) {
  const s = String(html); if (el._html === s) { depois(); return; }
  if (el._html == null) el.innerHTML = s; else { const m = document.createElement('template'); m.innerHTML = s; ajustar(el, m.content); } el._html = s; depois();
}
export const inteiro = (n) => (n === null || n === undefined ? 'sem dado' : Math.round(n).toLocaleString('pt-BR'));
export const curto = (n) => (n === null || n === undefined ? 'sem dado' : n.toLocaleString('pt-BR', { notation: 'compact', maximumFractionDigits: 1 }));
export const dataBr = (d) => (d ? d.split('-').reverse().join('/') : 'sem data');
export const hoje = () => { const d = new Date(), z = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; };
export const nomeArquivo = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'coismo';
// Ícones próprios, no traço grosso da marca. O segundo caminho é a cor.
const I = {
  inicio: ['M4 12L12 4L20 12V20H4Z', 'M10 20V14H14V20'], historias: ['M4 5C8 4 10 5 12 7C14 5 16 4 20 5V19C16 18 14 19 12 20C10 19 8 18 4 19Z', 'M12 7V20'], personagens: ['M5 16C2 10 6 4 13 4C19 4 22 9 20 13C18 17 13 18 9 17L4 20Z', 'M10 10V10.500M15 9V9.500'], animacao: ['M3 9H21V20H3ZM3 9L19 4L20.500 7.500', 'M10 12L15 14.500L10 17Z'], lab: ['M9 3H15M10 3V9L4 19C4 21 5 21 6 21H18C19 21 20 21 20 19L14 9V3', 'M7 16H17'], capas: ['M5 3H19V21H5Z', 'M8 16L11 11L13 14L15 12L17 16Z'], legendas: ['M3 5H21V17H11L6 21V17H3Z', 'M7 9H17M7 13H13'], crescimento: ['M4 20L10 13L14 16L21 6M21 6H15.500M21 6V11.500', ''], monetizacao: ['M12 3C17 3 21 7 21 12C21 17 17 21 12 21C7 21 3 17 3 12C3 7 7 3 12 3Z', 'M14.500 9C13 7.500 9.500 8 9.500 10C9.500 12.500 14.500 11.500 14.500 14C14.500 16.500 11 16.500 9.500 15M12 6.500V17.500'], metricas: ['M4 21V11H8V21ZM10 21V4H14V21ZM16 21V14H20V21Z', ''], biblioteca: ['M4 4H9V20H4ZM10 4H15V20H10Z', 'M16.500 5L20.500 4L23 19L19 20Z'], ajustes: ['M4 7H20M4 17H20', 'M9 4.500V9.500M15 14.500V19.500'], mais: ['M5 12H5.100M12 12H12.100M19 12H19.100', ''],
  ok: ['M4 13L9 18L20 6', ''], atencao: ['M12 3L22 20H2Z', 'M12 9V14M12 17V17.100'], risco: ['M6 6L18 18M18 6L6 18', ''], tocar: ['M7 4L20 12L7 20Z', ''], pausar: ['M7 4V20M17 4V20', ''], voltar: ['M9 5L4 10L9 15M4 10H14C18 10 20 13 20 18', ''],
};
export const icone = (n) => h`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[n][0]}"/><path class="d2" d="${I[n][1]}"/></svg>`;
export const nivel = (n) => h`<span class="nivel ${n}">${icone(n)}<span class="so-leitor">${{ ok: 'Em ordem', atencao: 'Atenção', risco: 'Risco' }[n]}: </span></span>`;
export const opcoes = (o, v) => Object.entries(o).map(([k, n]) => h`<option value="${k}" ${k === String(v ?? '') ? h`selected` : ''}>${n?.nome ?? n}</option>`);
