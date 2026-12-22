// Fatos de política com fonte e data. O que não foi lido na página oficial está marcado como "secundaria".
// Reconfira antes de tomar decisão: plataforma muda regra sem avisar.
export const CONFERIDO_EM = '2026-12-22';
export const FONTES = {
  ypp: { nome: 'YouTube: visão geral do Programa de Parcerias', url: 'https://support.google.com/youtube/answer/72851', tipo: 'oficial' },
  yppPoliticas: { nome: 'YouTube: políticas de monetização (conteúdo inautêntico e reutilizado)', url: 'https://support.google.com/youtube/answer/1311392', tipo: 'oficial' },
  yppShorts: { nome: 'YouTube: políticas de monetização do Shorts', url: 'https://support.google.com/youtube/answer/12504220', tipo: 'oficial' },
  yppQualificadas: { nome: 'Blog do YouTube: o que conta como visualização qualificada (ago/2026)', url: 'https://blog.youtube/news-and-events/youtube-monetization-qualified-watch-hours-shorts-views/', tipo: 'oficial' },
  ypp2027: { nome: 'Tubefilter: mudança de fevereiro de 2027', url: 'https://www.tubefilter.com/2026/08/10/youtube-partner-program-ad-eligibility-requirements-shorts/', tipo: 'secundaria' },
  ytIA: { nome: 'YouTube: declaração de uso de IA', url: 'https://support.google.com/youtube/answer/14328491', tipo: 'oficial' },
  ytAB: { nome: 'YouTube: teste A/B de títulos e miniaturas', url: 'https://support.google.com/youtube/answer/13861714', tipo: 'oficial' },
  ytHashtags: { nome: 'YouTube: uso de hashtags', url: 'https://support.google.com/youtube/answer/6390658', tipo: 'oficial' },
  tiktok: { nome: 'Creator Policy Log: TikTok Creator Rewards (cita a página do TikTok, dez/2026)', url: 'https://creatorpolicylog.com/platforms/tiktok/', tipo: 'secundaria' },
  meta: { nome: 'Creator Policy Log: Facebook e Instagram (cita a página da Meta, 11/12/2026)', url: 'https://creatorpolicylog.com/platforms/meta/', tipo: 'secundaria' },
  isca: { nome: 'Meta: isca de engajamento', url: 'https://transparency.meta.com/features/approach-to-ranking/content-distribution-guidelines/engagement-bait/', tipo: 'oficial' },
  igHashtags: { nome: 'Social Media Today: Instagram limita a 5 hashtags (dez/2025)', url: 'https://www.socialmediatoday.com/news/instagram-implements-new-limits-on-hashtag-use/808309/', tipo: 'secundaria' },
  berger: { nome: 'Berger e Milkman (2012), What Makes Online Content Viral?, Journal of Marketing Research 49(2)', url: 'https://faculty.wharton.upenn.edu/wp-content/uploads/2011/11/Virality.pdf', tipo: 'pesquisa' },
};

export const VIRADA_YPP = '2027-02-01';
/** Metas por programa. antes/depois da mudança do YouTube. */
export function metas(hoje = new Date()) {
  const novo = hoje >= new Date(`${VIRADA_YPP}T00:00:00`);
  return [
    { id: 'yt-shorts', plataforma: 'YouTube', nome: novo ? 'Entrar na receita de anúncios por Shorts' : 'Entrar na receita de anúncios por Shorts (regra atual)', fontes: novo ? ['ypp2027'] : ['ypp', 'ypp2027'],
      requisitos: [{ campo: 'ytInscritos', rotulo: 'inscritos', alvo: 1000 }, { campo: 'ytViews90', rotulo: 'visualizações qualificadas de Shorts em 90 dias', alvo: novo ? 20e6 : 10e6 }],
      nota: novo ? 'Além de entrar, para receber por anúncios em Shorts é preciso manter 10 milhões de visualizações qualificadas em 90 dias.' : 'Em 1º de fevereiro de 2027 a exigência passa para 20 milhões em 90 dias. Quem já for parceiro não perde a entrada, mas Shorts só rendem anúncio acima de 10 milhões em 90 dias.' },
    { id: 'yt-longo', plataforma: 'YouTube', nome: 'Entrar na receita de anúncios por vídeos longos', fontes: ['ypp', 'ypp2027'],
      requisitos: [{ campo: 'ytInscritos', rotulo: 'inscritos', alvo: 1000 }, { campo: 'ytHoras', rotulo: 'horas públicas em 12 meses', alvo: novo ? 8000 : 4000 }],
      nota: novo ? 'Horas vistas no feed de Shorts não contam.' : 'Sobe para 8.000 horas em 1º de fevereiro de 2027. Horas do feed de Shorts não contam.' },
    { id: 'yt-fas', plataforma: 'YouTube', nome: 'Liberar apoio de fãs e Shopping', fontes: ['ypp2027'],
      requisitos: [{ campo: 'ytInscritos', rotulo: 'inscritos', alvo: 500 }, { campo: 'ytUploads90', rotulo: 'vídeos públicos em 90 dias', alvo: 3 }, { campo: 'ytViews90', rotulo: 'visualizações de Shorts em 90 dias', alvo: 3e6 }],
      nota: 'Também vale com 3.000 horas em vídeos longos no ano. Segundo a fonte, este degrau não muda em 2027: é a porta mais próxima para quem está começando.' },
    { id: 'tiktok', plataforma: 'TikTok', nome: 'Creator Rewards', fontes: ['tiktok'],
      requisitos: [{ campo: 'ttSeguidores', rotulo: 'seguidores', alvo: 10000 }, { campo: 'ttViews30', rotulo: 'visualizações em 30 dias', alvo: 100000 }],
      nota: 'O Brasil participa. Só pagam vídeos originais com mais de 1 minuto e pelo menos 1.000 visualizações no Para Você. Conta pessoal, 18+.' },
    { id: 'facebook', plataforma: 'Facebook', nome: 'Monetização de Conteúdo', fontes: ['meta'], requisitos: [], nota: 'Entrada por convite. Reels precisam ter ao menos 10 segundos. Conteúdo não original pode ficar 90 dias sem monetizar.' },
    { id: 'instagram', plataforma: 'Instagram', nome: 'Assinaturas', fontes: ['meta'], requisitos: [{ campo: 'igSeguidores', rotulo: 'seguidores', alvo: 10000 }], nota: 'Exige conta profissional.' },
  ];
}
export function progresso(canal = {}, hoje = new Date()) {
  return metas(hoje).map((m) => ({ ...m, requisitos: m.requisitos.map((r) => {
    const v = canal[r.campo], temDado = Number.isFinite(v);
    return { ...r, valor: temDado ? v : null, fracao: temDado ? Math.min(1, v / r.alvo) : null, falta: temDado ? Math.max(0, r.alvo - v) : null };
  }) }));
}
export const diasParaVirada = (hoje = new Date()) => Math.max(0, Math.ceil((new Date(`${VIRADA_YPP}T00:00:00`) - hoje) / 864e5));
