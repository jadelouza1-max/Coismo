// Assinatura editorial da COISMO sobre a capa pronta. Sempre opcional: a capa continua mandando no layout.
import { poseDe, desenhar, CORES } from '../characters/coisinho.js';
import { W, H, SEGURA } from './desenho.js';
export const ASSINATURAS = { nenhuma: 'Sem assinatura', coisinho: 'Coisinho espiando', moldura: 'Moldura de quadrinho' };
export function assinar(canvas, { assinatura = 'nenhuma', expressao = 'curioso', lado = 'direita' }, laudo) {
  const c = canvas.getContext('2d');
  if (assinatura === 'moldura') { c.save(); c.lineJoin = 'round'; c.strokeStyle = CORES.tinta; c.lineWidth = 56; c.strokeRect(0, 0, W, H); c.strokeStyle = CORES.amarelo; c.lineWidth = 12; c.strokeRect(40, 40, W - 80, H - 80); c.restore(); }
  if (assinatura === 'coisinho') { // entra no canto oposto ao texto, dentro da área que nenhuma rede cobre
    const topo = (laudo?.y ?? SEGURA.y) < H * 0.45, e = 0.5, dir = lado === 'direita', chao = topo ? SEGURA.y + SEGURA.h : SEGURA.y + 560;
    c.save(); c.translate(dir ? W - 1080 * e + 10 : -10, chao - 1010 * e); c.scale(e, e); if (!dir) { c.translate(1080, 0); c.scale(-1, 1); } c.beginPath(); c.rect(-300, -300, 1700, 1310); c.clip(); desenhar(c, poseDe(expressao), { t: 0.5, efeitos: ['curioso', 'surpreso', 'rindo'].includes(expressao) }); c.restore();
  }
}
