// TikTok: legenda é complemento de busca e segundo gancho. Curta e com o assunto dito com todas as letras.
import { hashtags, semPonto } from '../caption-engine/ativos.js';
import { palavras } from '../audience-intelligence/texto.js';
import { ehTermoDeNicho } from '../audience-intelligence/nichos.js';
export const plataforma = {
  id: 'tiktok', nome: 'TikTok',
  objetivo: 'busca, curiosidade e tempo assistido',
  comoDistribui: 'A legenda diz sobre o que é o vídeo para quem pesquisa. O Creator Rewards só remunera vídeos originais com mais de 1 minuto.',
  fontes: ['tiktok'],
  instrucao: `TIKTOK (campo "texto"): até 150 caracteres antes das hashtags. Escreva como alguém comentaria o vídeo com uma amiga, incluindo a expressão que uma pessoa digitaria na busca para achar este assunto. Abra uma lacuna que o vídeo responde. De 2 a 4 hashtags específicas, nada de #fyp, #viral ou #foryou.`,
  compor(a, { giro = 0 } = {}) {
    const curtas = a.abertas.filter((f) => f.texto.length <= 110 && !f.depende), f = curtas[(giro + 1) % Math.max(1, Math.min(3, curtas.length))] || a.abertas[0];
    let txt = semPonto(f?.texto || a.gancho);
    const termo = a.termos.find((t) => ehTermoDeNicho(t.split(' ')[0]));
    if (termo && !palavras(txt).some((w) => palavras(termo).includes(w))) txt = `${termo.charAt(0).toUpperCase() + termo.slice(1)}: ${txt.charAt(0).toLowerCase() + txt.slice(1)}`;
    return { texto: `${txt}\n\n${hashtags(a, 3).join(' ')}`.trim() };
  },
};
