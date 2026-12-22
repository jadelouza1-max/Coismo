// Tendências: o estúdio não adivinha o que está em alta. Ele abre as fontes certas e guarda só o que tem link e data.
const q = encodeURIComponent;
export function atalhos(termo) {
  return [
    { nome: 'Google Trends: interesse no Brasil', porque: 'Compara o termo com outro jeito de dizer a mesma coisa', url: `https://trends.google.com/trends/explore?date=today%201-m&geo=BR&q=${q(termo)}` },
    { nome: 'Google Trends: busca dentro do YouTube', porque: 'Mostra se o assunto é procurado em vídeo', url: `https://trends.google.com/trends/explore?date=today%203-m&geo=BR&gprop=youtube&q=${q(termo)}` },
    { nome: 'YouTube: resultados para o termo', porque: 'Veja quais títulos já ocupam esse espaço', url: `https://www.youtube.com/results?search_query=${q(termo)}` },
    { nome: 'TikTok: resultados para o termo', porque: 'Leia os comentários: perguntas repetidas viram pauta', url: `https://www.tiktok.com/search?q=${q(termo)}` },
    { nome: 'TikTok Creative Center', porque: 'Painel gratuito do próprio TikTok com músicas e hashtags em alta', url: 'https://ads.tiktok.com/business/creativecenter/inspiration/popular/hashtag/pc/pt' },
    { nome: 'Google Notícias', porque: 'Fatos da semana que dão pauta verificável', url: `https://news.google.com/search?q=${q(`${termo} when:14d`)}&hl=pt-BR&gl=BR&ceid=BR:pt-419` },
  ];
}
export function validarTendencia(t, hoje = new Date()) {
  let url; try { url = new URL(t.url); } catch { return 'Informe o link da fonte.'; }
  if (url.protocol !== 'https:') return 'Use um link https.';
  const d = new Date(`${t.data}T12:00:00`);
  if (!t.assunto?.trim()) return 'Dê um nome ao assunto.';
  if (Number.isNaN(+d) || d > new Date(+hoje + 864e5)) return 'Informe a data da fonte.';
  return null;
}
export const vencida = (t, hoje = new Date()) => (hoje - new Date(`${t.data}T12:00:00`)) / 864e5 > 14;
