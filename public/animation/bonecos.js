// Personagens importados: imagens em camadas com ponto de giro e papel. O papel decide como cada peça se mexe.
export const PAPEIS = { corpo: 'Corpo', cabeca: 'Cabeça', olhosAbertos: 'Olhos abertos', olhosFechados: 'Olhos fechados', bocaFechada: 'Boca fechada', bocaAberta: 'Boca aberta', bracoE: 'Braço esquerdo', bracoD: 'Braço direito', pernaE: 'Perna esquerda', pernaD: 'Perna direita', acessorio: 'Acessório da cabeça' };
const DA_CABECA = new Set(['olhosAbertos', 'olhosFechados', 'bocaFechada', 'bocaAberta', 'acessorio']);
export const MOVIMENTOS = { parado: 'Respirando', falando: 'Gesticulando', acenando: 'Acenando', andando: 'Andando', pulando: 'Pulando', tremendo: 'Tremendo' };
const PIVO = { corpo: [0.5, 1], cabeca: [0.5, 0.92], bracoE: [0.8, 0.12], bracoD: [0.2, 0.12], pernaE: [0.5, 0.06], pernaD: [0.5, 0.06] };
const PALPITE = [['olhosFechados', /(olho|eye).*(fech|clos|pisc|blink)/], ['olhosAbertos', /olho|eye/], ['bocaAberta', /(boca|mouth).*(abert|open|fala|a\b)/], ['bocaFechada', /boca|mouth/], ['bracoE', /(bra[cç]o|m[aã]o|arm|hand).*(esq|left|_e|_l)/], ['bracoD', /bra[cç]o|m[aã]o|arm|hand/], ['pernaE', /(perna|p[eé]|leg|foot).*(esq|left|_e|_l)/], ['pernaD', /perna|leg|foot/], ['cabeca', /cabe[cç]a|head|rosto|face/], ['corpo', /corpo|body|tronco|torso/]];
/** Adivinha o papel pelo nome do arquivo; a pessoa confirma na tela. */
export const papelDe = (nome) => (PALPITE.find(([, re]) => re.test(nome.toLowerCase())) || ['corpo'])[0];
export const novaCamada = (nome, rec, w, h) => { const papel = papelDe(nome), [px, py] = PIVO[papel] || [0.5, 0.5]; return { id: Math.random().toString(36).slice(2, 9), nome, papel, rec, w, h, x: 0, y: 0, escala: 1, giro: 0, px, py, visivel: true }; };

export function movimento(papel, mov, t) {
  const s = Math.sin, r = { g: 0, x: 0, y: 0, e: 1 };
  if (papel === 'corpo') r.e = 1 + 0.012 * s(t * 2.2);
  if (papel === 'cabeca') { r.g = 1.6 * s(t * 1.4); r.y = 4 * s(t * 2.2); }
  const lado = papel.endsWith('E') ? 1 : -1;
  if (/^braco/.test(papel)) r.g = 3 * s(t * 1.7 + lado);
  if (mov === 'falando') { if (/^braco/.test(papel)) r.g = lado * (14 + 12 * s(t * 4.2 + lado)); if (papel === 'cabeca') r.g = 4 * s(t * 3.1); }
  if (mov === 'acenando' && papel === 'bracoD') r.g = -128 + 20 * s(t * 9);
  if (mov === 'andando') { if (/^perna/.test(papel)) r.g = lado * 26 * s(t * 7); if (/^braco/.test(papel)) r.g = -lado * 20 * s(t * 7); r.y -= 12 * Math.abs(s(t * 7)); }
  if (mov === 'pulando') { const k = Math.abs(s(t * 4)); r.y -= 150 * k; if (/^braco/.test(papel)) r.g = lado * 70 * k; }
  if (mov === 'tremendo') r.x = 7 * s(t * 47);
  return r;
}
/** Unidades: a origem é o ponto dos pés/base; as camadas guardam x,y do seu centro em relação a ela. */
export function desenharBoneco(c, b, recurso, { t = 0, fala = 0, mov = 'parado', marcar = null } = {}) {
  const pisca = (t % 3.4) < 0.13, cab = b.camadas.find((l) => l.papel === 'cabeca'), tem = (p) => b.camadas.some((l) => l.papel === p);
  const girar = (l, m) => { const X = l.x + (l.px - 0.5) * l.w * l.escala, Y = l.y + (l.py - 0.5) * l.h * l.escala; c.translate(X + m.x, Y + m.y); c.rotate((m.g * Math.PI) / 180); c.scale(1, m.e); c.translate(-X, -Y); };
  for (const l of b.camadas) {
    if (!l.visivel || (l.papel === 'olhosFechados' && !pisca) || (l.papel === 'olhosAbertos' && pisca && tem('olhosFechados')) || (l.papel === 'bocaAberta' && fala < 0.16) || (l.papel === 'bocaFechada' && fala >= 0.16 && tem('bocaAberta'))) continue;
    const img = recurso(l.rec); if (!img) continue;
    c.save(); if (cab && DA_CABECA.has(l.papel)) girar(cab, movimento('cabeca', mov, t)); else girar(l, movimento(l.papel, mov, t));
    c.translate(l.x, l.y); c.rotate((l.giro * Math.PI) / 180); c.scale(l.escala, l.escala * (l.papel === 'bocaAberta' ? 0.7 + fala * 0.5 : 1)); c.drawImage(img, -l.w / 2, -l.h / 2, l.w, l.h);
    if (marcar === l.id) { c.lineWidth = 6 / l.escala; c.strokeStyle = '#fd6b20'; c.setLineDash([18, 12]); c.strokeRect(-l.w / 2, -l.h / 2, l.w, l.h); c.setLineDash([]); c.fillStyle = '#fd6b20'; c.beginPath(); c.arc((l.px - 0.5) * l.w, (l.py - 0.5) * l.h, 14 / l.escala, 0, 7); c.fill(); }
    c.restore();
  }
}
