// Growth Intelligence. Cada recomendação carrega a origem da evidência, para você saber o peso que ela tem.
import { relogio } from './texto.js';
export const EVIDENCIA = { medido: 'Medido no vídeo', 'seus-dados': 'Seus resultados', regra: 'Regra da plataforma', pesquisa: 'Pesquisa publicada' };
export function montarEstrategia(p, { aprendizados = [], afiliados = { daVitrine: [], procurar: [] } } = {}) {
  const r = [], por = (peso, area, titulo, porque, evidencia, fonte) => r.push({ peso, area, titulo, porque, evidencia, fonte });
  const L = p.leitura || {}, pot = Object.fromEntries((L.potenciais || []).map((x) => [x.id, x])), seg = p.video?.duracao || 0, momentos = L.ritmo?.momentos || [], fraco = p.gancho?.nota != null && p.gancho.nota < 62;
  for (const e of p.elegibilidade || []) if (e.nivel === 'risco') por(100, 'Política', e.titulo, e.detalhe, 'regra', e.fonte);
  if (fraco) por(90, 'Gancho', 'Refaça os 3 primeiros segundos antes de publicar', p.gancho.observacoes[0], 'medido');
  const laco = momentos.find((m) => m.tipo === 'laco' || m.tipo === 'virada');
  if (fraco && laco) por(84, 'Gancho', `Teste abrir pela frase de ${relogio(laco.t)}`, `"${laco.texto}" já tem conflito. Ela pode ir para o segundo zero, e a explicação vem depois.`, 'medido');
  for (const m of momentos.filter((x) => x.tipo === 'fragil').slice(0, 2)) por(78, 'Retenção', `Mexa em ${relogio(m.t)}: ${m.titulo.toLowerCase()}`, m.texto, 'medido');
  if (p.trechos?.length && !momentos.some((m) => m.tipo !== 'fragil') && seg > 20) por(74, 'Retenção', 'Abra uma segunda pergunta no meio', 'Não encontrei virada nem laço aberto no roteiro. Uma frase como "só que tem um detalhe" precisa ser seguida de um detalhe de verdade.', 'medido');
  if (L.ritmo?.palavrasPorMinuto > 215) por(60, 'Retenção', 'Desacelere a fala', `${L.ritmo.palavrasPorMinuto} palavras por minuto. Quem assiste sem fone lê a legenda, e ela precisa caber no olho.`, 'medido');
  for (const a of aprendizados.filter((x) => x.diferenca > 0).slice(0, 3)) por(a.forca === 'consistente' ? 88 : 66, 'Aprendizado', `Repita o que já deu certo: ${a.grupo}`, `${a.frase}.${a.forca === 'inicial' ? ' Amostra ainda pequena: trate como pista.' : ''}`, 'seus-dados');
  if (pot.compartilhar?.nivel === 'fraco') por(58, 'Compartilhamento', 'Dê um motivo para alguém enviar a outra pessoa', 'No estudo de Berger e Milkman, conteúdos que despertam admiração, raiva ou ansiedade circularam mais; os que deixam triste, menos. O roteiro não ativa nenhuma emoção de alta energia.', 'pesquisa', 'berger');
  else if (pot.compartilhar?.nivel === 'forte') por(45, 'Compartilhamento', 'Aposte no envio privado', `${pot.compartilhar.porque} No Facebook e no Instagram, escreva para a pessoa que vai receber, não para quem envia.`, 'medido');
  if (pot.salvar?.nivel === 'fraco') por(40, 'Salvamento', 'Inclua um detalhe que valha rever', pot.salvar.porque, 'medido');
  if (seg && seg < 60 && pot.retencao && pot.retencao.nivel !== 'fraco') por(56, 'Monetização', 'Considere uma versão acima de 1 minuto para o TikTok', `Este corte tem ${Math.round(seg)} s. Só vale estender se houver uma segunda camada da história: alongar silêncio derruba a retenção.`, 'regra', 'tiktok');
  if (p.contexto?.desfecho) por(35, 'Embalagem', 'Mantenha o desfecho fora da capa e do título', 'O revisor vigia isso nas legendas. Na arte, confira com seus olhos.', 'medido');
  if (afiliados.daVitrine[0]) por(50, 'Afiliados', `Encaixe possível: ${afiliados.daVitrine[0].item.nome}`, `Combina com o roteiro em: ${afiliados.daVitrine[0].casa.join(', ')}. Só use se você indicaria sem comissão.`, 'medido');
  por(30, 'Teste', 'Mude uma coisa por vez', 'Shorts não tem teste A/B nativo. Publique grupos de vídeos parecidos variando só o gancho ou só a capa e registre os números em Métricas.', 'regra', 'ytAB');
  return r.sort((a, b) => b.peso - a.peso);
}
