// YouTube Shorts: título que abre a pergunta, descrição escrita para gente, metadados derivados do roteiro.
import { hashtags, titulosDe, semPonto, perguntaGenuina } from '../caption-engine/ativos.js';
import { semelhanca } from '../audience-intelligence/texto.js';
export const LIMITE_TAGS = 500;
export const plataforma = {
  id: 'youtube', nome: 'YouTube Shorts',
  objetivo: 'clique ou permanência no feed, busca e inscrição',
  comoDistribui: 'Conta para monetização a visualização em que a pessoa passa dos primeiros segundos. Repetições em laço não contam. As hashtags da descrição podem aparecer junto ao título (até três).',
  fontes: ['yppQualificadas', 'ytHashtags', 'yppPoliticas'],
  instrucao: `YOUTUBE (campos separados):
- "titulo": até 60 caracteres, desperta curiosidade verdadeira, contém o assunto e NÃO revela o desfecho.
- "alternativas": 3 títulos com ângulos realmente diferentes entre si (por exemplo: pergunta, cena concreta, contradição).
- "descricao": 60 a 140 palavras. As duas primeiras linhas acrescentam algo que não está no título. Complementa o vídeo com contexto, sem recontar tudo. Se o vídeo cita pesquisa, escreva "Fonte citada: [preencher]" em vez de inventar a referência.
- "palavrasChave": 5 a 8 expressões que uma pessoa digitaria. "tags": 8 a 15, somando menos de 450 caracteres. "hashtags": até 3.
- "comentarioFixado": um comentário que continua a conversa com um detalhe ou uma pergunta real.
- "inscricao": uma frase que explica o que a pessoa encontra ao se inscrever, ligada a este assunto. Deixe vazio se soar forçado.`,
  compor(a, { giro = 0, usadas = [] } = {}) {
    const opcoes = [];
    const por = (t) => { t = semPonto(t).trim(); if (t.length >= 14 && t.length <= 90 && !opcoes.some((o) => semelhanca(o, t, 2) > 0.45)) opcoes.push(t); };
    titulosDe(a).forEach(por);
    const g = opcoes.length ? giro % opcoes.length : 0, giradas = [...opcoes.slice(g), ...opcoes.slice(0, g)];
    const corpo = a.mecanismo.slice(0, 3).map((f) => f.texto);
    const cita = /pesquisador|estudo|cientista|universidade/i.test(a.texto) ? 'Fonte citada no vídeo: [preencha nome, ano e link]' : '';
    const tags = [...new Set([...a.termos.slice(0, 9), a.nicho.sub?.toLowerCase(), a.nicho.nome?.toLowerCase()].filter(Boolean))];
    const dominio = a.nicho.sub || a.nicho.nome;
    return {
      titulo: giradas[0] || semPonto(a.gancho), alternativas: giradas.slice(1, 4),
      descricao: [corpo.slice(0, 2).join(' '), corpo[2], cita, hashtags(a, 3).join(' ')].filter(Boolean).join('\n\n'),
      palavrasChave: a.termos.slice(0, 6), tags, hashtags: hashtags(a, 3), comentarioFixado: perguntaGenuina(a, usadas, giro + 1),
      inscricao: a.nicho.id ? `Aqui o assunto é ${dominio.toLowerCase()}, sempre pelo lado que quase ninguém repara.` : '',
    };
  },
};
