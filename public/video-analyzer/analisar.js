// Maestro da análise: junta imagem, som, fala e leitura de público em um único projeto.
import { abrirVideo, lerQuadros, lerAudio, pixelsDe } from './quadros.js';
import { classificar } from './visao.js';
import { reconhecerNicho } from '../audience-intelligence/nichos.js';
import { lerGancho, lerGatilhos, lerRitmo, lerPotenciais } from '../audience-intelligence/atencao.js';
import { avaliarElegibilidade } from '../monetization-engine/elegibilidade.js';

let trabalhador, conta = 0; const espera = new Map();
function ia(acao, dados, aviso, transferir = []) {
  if (!trabalhador) {
    trabalhador = new Worker(new URL('./ia.worker.js', import.meta.url), { type: 'module' });
    trabalhador.onmessage = ({ data }) => { if (data.tipo === 'progresso') { for (const e of espera.values()) e.aviso(data); return; } const e = espera.get(data.id); if (!e) return; espera.delete(data.id); if (data.tipo === 'fim') e.ok(data.valor); else e.ruim(new Error(data.mensagem)); };
    trabalhador.onerror = (ev) => { for (const e of espera.values()) e.ruim(new Error(ev.message || 'O motor de IA local não abriu neste navegador.')); espera.clear(); trabalhador = null; };
  }
  return new Promise((ok, ruim) => { const id = ++conta; espera.set(id, { ok, ruim, aviso }); trabalhador.postMessage({ id, acao, ...dados }, transferir); });
}
export function cancelarIA() { trabalhador?.terminate(); trabalhador = null; for (const e of espera.values()) e.ruim(new Error('Cancelado.')); espera.clear(); }
export const transcrever = (pcm, aviso) => { const audio = new Float32Array(pcm); return ia('transcrever', { audio }, aviso, [audio.buffer]); };

export async function olharComClip(quadros, aviso) {
  const imagens = await Promise.all(quadros.slice(0, 5).map((q) => pixelsDe(q.blob)));
  const [vetores, rotulos] = await Promise.all([ia('olhar', { imagens }, aviso, imagens.map((i) => i.dados)), fetch(new URL('./rotulos-clip.json', import.meta.url)).then((r) => r.json())]);
  const c = classificar(vetores, rotulos);
  return { estilo: c.estilo[0].media > 0.4 ? c.estilo[0] : null, assuntos: c.assunto.filter((x) => x.pico > 0.35).slice(0, 5), clima: c.clima[0].media > 0.3 ? c.clima[0] : null };
}

export async function lerArquivo(arquivo, aviso) {
  aviso('imagem', 0);
  const v = await abrirVideo(arquivo);
  try {
    const visual = await lerQuadros(v, (f) => aviso('imagem', f)), video = { nome: arquivo.name, duracao: v.duration, largura: v.videoWidth, altura: v.videoHeight };
    aviso('som', 0);
    return { video, visual, audio: await lerAudio(arquivo) };
  } finally { URL.revokeObjectURL(v.src); v.removeAttribute('src'); v.load(); }
}

/** Recalcula tudo que depende do texto. Chamado sempre que a transcrição, o contexto ou o nicho mudam. */
export function interpretar(p, outros = []) {
  const falado = p.trechos.map((t) => t.texto).join(' '), texto = [falado, p.contexto?.resumo].filter(Boolean).join('. ');
  const sinais = (p.visual?.clip?.assuntos || []).filter((a) => a.nicho).map((a) => ({ nicho: a.nicho, peso: 2 * a.pico, evidencia: `imagem: ${a.nome}` }));
  const auto = reconhecerNicho(texto, sinais);
  p.nicho = p.nichoManual ? { ...reconhecerNicho(''), ...p.nichoManual, confianca: 'escolhido por você', ranking: auto.ranking } : auto;
  const gancho = lerGancho(p.trechos, p.visual?.serie), gatilhos = lerGatilhos(p.trechos), ritmo = lerRitmo(p.trechos, p.visual?.serie || [], p.audio?.volume || [], p.video.duracao);
  p.gancho = gancho; p.leitura = { gatilhos, ritmo, potenciais: lerPotenciais({ trechos: p.trechos, gatilhos, gancho, ritmo, nicho: p.nicho, duracao: p.video.duracao }) };
  p.elegibilidade = avaliarElegibilidade({ ...p.video, cortes: p.visual?.cortes || [], movimentoMedio: p.visual?.movimentoMedio ?? 1, texto: falado, nicho: p.nicho.id, anteriores: outros });
  p.limites = [];
  if (!p.trechos.length) p.limites.push('Sem fala transcrita: nicho, gatilhos e legendas dependem do que você escrever no contexto.');
  if (!p.visual?.clip && !p.visual?.descricao) p.limites.push('Personagens e cena não foram reconhecidos. Use "Reconhecer imagem" para isso.');
  p.limites.push('A curva de atenção descreve a estrutura do vídeo. A retenção real só existe depois da publicação.', 'Músicas e direitos autorais não são verificáveis aqui.');
  return p;
}
