// Cruza o que foi medido no vídeo com as regras das plataformas. Separa fato medido de pergunta que só você responde.
import { normalizar, semelhanca } from '../audience-intelligence/texto.js';

export function avaliarElegibilidade({ duracao, largura, altura, cortes, movimentoMedio, texto, nicho, anteriores = [] }) {
  const r = [], por = (nivel, titulo, detalhe, fonte) => r.push({ nivel, titulo, detalhe, fonte });
  const prop = largura / altura;
  if (duracao < 60) por('atencao', 'TikTok: não entra no Creator Rewards', `O vídeo tem ${Math.round(duracao)} s e o programa só paga acima de 1 minuto. Uma versão estendida abriria essa porta.`, 'tiktok');
  else por('ok', 'TikTok: duração compatível com o Creator Rewards', `${Math.round(duracao)} s, acima do mínimo de 1 minuto.`, 'tiktok');
  if (duracao < 10) por('atencao', 'Facebook: curto demais para monetizar', 'Reels precisam de pelo menos 10 segundos.', 'meta');
  if (duracao > 180) por('atencao', 'YouTube: passa do tamanho de Shorts', 'Acima de 3 minutos ele é tratado como vídeo longo.', 'yppShorts');
  if (prop > 0.65) por('atencao', 'Formato não é vertical 9:16', `Proporção medida: ${largura}×${altura}. No feed vertical sobra tela vazia.`);
  if (Math.min(largura, altura) < 700) por('atencao', 'Resolução baixa', `${largura}×${altura}. Exporte com 1080×1920 para não perder nitidez.`);
  if (duracao > 8 && movimentoMedio < 0.006) por('risco', 'Parece apresentação de imagens', 'Quase não há mudança visual. O YouTube cita sequência de imagens com pouca narrativa entre os exemplos que não monetizam.', 'yppPoliticas');
  let gemeo = null;
  for (const a of anteriores) { const s = semelhanca(texto, a.texto, 4); if (s > 0.35 && s > (gemeo?.s || 0)) gemeo = { s, titulo: a.titulo }; }
  if (gemeo) por('risco', 'Roteiro muito parecido com outro seu', `Lembra "${gemeo.titulo}" (${Math.round(gemeo.s * 100)}% das sequências de palavras em comum). Vídeos intercambiáveis ferem a política de conteúdo inautêntico.`, 'yppPoliticas');
  else if (anteriores.length) por('ok', 'Roteiro diferente dos seus outros vídeos', `Comparado com ${anteriores.length} vídeo(s) da biblioteca.`, 'yppPoliticas');
  const t = normalizar(texto);
  if (['financas', 'medicina'].includes(nicho)) por('atencao', 'Assunto sensível com voz artificial', 'O YouTube restringe personas de IA que se apresentam como especialista em saúde, finanças ou direito. Explicar mecanismos com fonte é diferente de aconselhar: evite "faça", "invista", "tome".', 'yppPoliticas');
  if (/\b(invista|compre (?:acoes|bitcoin)|tome \w+|pare de tomar|rendimento garantido)\b/.test(t)) por('risco', 'Há tom de recomendação', 'O roteiro parece orientar uma decisão financeira ou de saúde. Reescreva como explicação e cite a fonte.', 'yppPoliticas');
  if (/\b(suicid\w+|estupr\w+|massacre|cadaver|esquartej\w+)\b/.test(t)) por('risco', 'Tema com restrição de anúncio', 'Palavras do roteiro costumam limitar anúncios e recomendação. Avalie suavizar.');
  if (/\b(pesquisador\w*|estudo|universidade|cientistas)\b/.test(t)) por('atencao', 'Cite a pesquisa mencionada', 'O roteiro fala em estudo ou pesquisadores. Coloque nome, ano e link na descrição do YouTube.');
  return r;
}
export const PERGUNTAS_DIREITOS = [
  { id: 'musica', texto: 'A música tem licença para uso comercial nas quatro plataformas', porque: 'Trilha liberada em uma rede pode ser bloqueada em outra. Shorts com mais de 1 minuto e conteúdo reivindicado são bloqueados.' },
  { id: 'imagens', texto: 'As imagens e animações foram criadas por mim ou têm licença', porque: 'Uso de conteúdo de terceiros sem transformação pesa sobre o canal inteiro.' },
  { id: 'voz', texto: 'Não imito a voz nem a aparência de uma pessoa real', porque: 'Conteúdo realista gerado ou alterado por IA precisa ser declarado no envio.' },
  { id: 'semmarca', texto: 'O arquivo não tem marca d’água de outro aplicativo', porque: 'Reaproveitar vídeo com marca de outra rede prejudica a recomendação.' },
];
export const NAO_VERIFICAVEL = 'O estúdio não reconhece músicas nem compara imagens com bancos de direitos autorais. Por isso as quatro confirmações abaixo são suas.';
