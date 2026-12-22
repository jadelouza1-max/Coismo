// Gravação de vídeo no próprio aparelho, quadro a quadro, com WebCodecs + Mediabunny (MPL-2.0).
// Prioriza H.264 + AAC em MP4, que é o que iPad, TikTok, Instagram e YouTube aceitam.
let lib; export const mb = () => (lib ??= (async () => { const m = await import('../lib/mediabunny.min.mjs'), a = await import('../lib/mediabunny-aac-encoder.min.mjs'); a.registerAacEncoder(); return m; })().catch((e) => { lib = null; throw e; }));
export async function capacidade(w = 1080, h = 1920) {
  if (!('VideoEncoder' in globalThis)) return { pode: false, motivo: 'Este navegador não grava vídeo. No iPad, atualize para o iPadOS 16.4 ou mais novo.' };
  const m = await mb(); if (await m.canEncodeVideo('avc', { width: w, height: h, bitrate: 8e6 })) return { pode: true, codec: 'avc', ext: 'mp4', tipo: 'video/mp4' };
  if (await m.canEncodeVideo('vp9', { width: w, height: h, bitrate: 8e6 })) return { pode: true, codec: 'vp9', ext: 'webm', tipo: 'video/webm', aviso: 'Este navegador não tem gravador H.264. O arquivo sai em WebM, que o iPad pode não abrir. No Safari do iPad sai em MP4.' };
  return { pode: false, motivo: 'Nenhum gravador de vídeo disponível neste navegador.' };
}
/** desenhar(ctx, t) é chamado para cada quadro. audio é um AudioBuffer ou null. */
export async function gravar({ w, h, fps, dur, desenhar, audio, aviso = () => {}, sinal }) {
  const cap = await capacidade(w, h); if (!cap.pode) throw new Error(cap.motivo); const m = await mb(), tela = document.createElement('canvas'); tela.width = w; tela.height = h; const c = tela.getContext('2d', { alpha: false });
  const saida = new m.Output({ format: cap.ext === 'mp4' ? new m.Mp4OutputFormat({ fastStart: 'in-memory' }) : new m.WebMOutputFormat(), target: new m.BufferTarget() });
  const v = new m.CanvasSource(tela, { codec: cap.codec, bitrate: Math.round(Math.min(10e6, w * h * fps * 0.13)), keyFrameInterval: 2 }); saida.addVideoTrack(v, { frameRate: fps });
  let a; if (audio) { a = new m.AudioBufferSource({ codec: cap.ext === 'mp4' ? 'aac' : 'opus', bitrate: 160e3 }); saida.addAudioTrack(a); }
  await saida.start();
  try {
    if (a) { await a.add(audio); a.close(); }
    const n = Math.max(1, Math.round(dur * fps)); for (let i = 0; i < n; i++) { if (sinal?.aborted) throw new Error('Gravação cancelada.'); await desenhar(c, i / fps); await v.add(i / fps, 1 / fps); if (i % 6 === 0) { aviso(i / n); await new Promise((r) => setTimeout(r)); } }
    await saida.finalize();
  } catch (e) { await saida.cancel().catch(() => {}); throw e; } finally { tela.width = tela.height = 1; }
  return { blob: new Blob([saida.target.buffer], { type: cap.tipo }), ...cap };
}
