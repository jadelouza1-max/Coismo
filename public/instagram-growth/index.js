// Instagram: a primeira linha decide o "mais"; o restante precisa valer um salvamento ou um envio.
import { hashtags, semPonto } from '../caption-engine/ativos.js';
const VOLTAR = {
  financas: 'Guarde para reler na próxima compra que parecer boa demais.', psicologia: 'Guarde para o dia em que isso acontecer de novo.', animais: 'Mande para quem divide a casa com um desses.',
  medicina: 'Guarde a explicação para levar à sua próxima consulta.', relacionamentos: 'Se lembrou de uma conversa específica, talvez ela mereça este vídeo.', quiz: 'Mande para quem você tem certeza de que erra a terceira.',
  misterios: 'Guarde e reveja o começo depois de saber o fim.', historias: 'Mande para quem gosta de história que não termina onde parece.', curiosidades: 'Guarde para a próxima mesa em que o assunto acabar.', humor: 'Você já sabe para quem mandar.', tecnologia: 'Guarde para quando for mexer nessa configuração.',
};
export const plataforma = {
  id: 'instagram', nome: 'Instagram',
  objetivo: 'envio por mensagem, salvamento e visita ao perfil',
  comoDistribui: 'O Instagram passou a aceitar no máximo 5 hashtags por publicação. Palavras do assunto escritas na própria frase ajudam a pessoa e a busca.',
  fontes: ['igHashtags', 'meta'],
  instrucao: `INSTAGRAM (campo "texto"): a primeira linha tem até 90 caracteres, funciona sozinha antes do "mais" e contém a tensão central. Depois, 3 a 5 linhas curtas com o mecanismo explicado de um jeito que valha guardar. Use naturalmente 2 ou 3 palavras que alguém buscaria. Feche com um convite contextual (para qual momento guardar, ou para que tipo de pessoa enviar), sem imperativo vazio. De 3 a 5 hashtags específicas do assunto na última linha.`,
  compor(a, { giro = 0 } = {}) {
    const primeira = a.abertas.filter((f) => f.texto.length <= 90)[giro % 2] || a.abertas[0];
    const corpo = a.mecanismo.filter((f) => f !== primeira).slice(0, 3).map((f) => f.texto);
    return { texto: [semPonto(primeira?.texto || a.gancho) + '.', corpo.join('\n'), VOLTAR[a.nicho.id] || '', hashtags(a, 4).join(' ')].filter(Boolean).join('\n\n') };
  },
};
