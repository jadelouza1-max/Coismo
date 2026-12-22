// Facebook: conversa entre conhecidos. O texto conta uma pequena história e termina em pergunta de verdade.
import { perguntaGenuina, hashtags } from '../caption-engine/ativos.js';
export const plataforma = {
  id: 'facebook', nome: 'Facebook',
  objetivo: 'identificação, conversa nos comentários e compartilhamento espontâneo',
  comoDistribui: 'A Meta reduz o alcance de isca de engajamento (pedir curtida, voto, marcação) e de conteúdo não original.',
  fontes: ['isca', 'meta'],
  instrucao: `FACEBOOK (campo "texto"): 40 a 110 palavras. Conte uma microcena reconhecível ligada ao vídeo, no tom de quem relata algo para conhecidos. Parágrafos de 1 a 2 frases. Feche com UMA pergunta genuína, que só quem viveu consegue responder com uma história (nunca de sim ou não). Não peça curtida, marcação, compartilhamento nem palavra nos comentários. No máximo 1 hashtag, de preferência nenhuma.`,
  compor(a, { usadas = [], giro = 0 } = {}) {
    const corpo = a.mecanismo.filter((f) => f.texto !== a.gancho).slice(giro % 2, giro % 2 + 2).map((f) => f.texto);
    return { texto: [a.gancho, corpo.join(' '), perguntaGenuina(a, usadas, giro), giro % 3 === 0 ? hashtags(a, 1)[0] : ''].filter(Boolean).join('\n\n') };
  },
};
