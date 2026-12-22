// Whisper e CLIP rodando no aparelho, fora da linha principal para a tela não travar.
// Procura primeiro os modelos em vendor/ (npm run preparar); se não houver, usa os repositórios públicos.
const VENDOR = new URL('../vendor/', import.meta.url).href;
const CDN = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js';
let pronto;

function iniciar() {
  pronto ??= (async () => {
    const manifesto = await fetch(`${VENDOR}manifesto.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    const tf = await import(manifesto ? `${VENDOR}transformers.min.js` : CDN);
    tf.env.backends.onnx.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
    tf.env.useBrowserCache = false; // nossa própria cache cuida das partes
    if (manifesto) {
      tf.env.allowRemoteModels = false;
      tf.env.allowLocalModels = true;
      tf.env.localModelPath = '/vendor/models/'; // caminho lógico: buscarVendor traduz para o endereço real
      tf.env.backends.onnx.wasm.wasmPaths = {
        mjs: `${VENDOR}ort/ort-wasm-simd-threaded.asyncify.mjs`, wasm: `${VENDOR}ort/ort-wasm-simd-threaded.asyncify.wasm`,
      };
      tf.env.fetch = (alvo, opcoes) => buscarVendor(manifesto, String(alvo?.url || alvo), opcoes);
    }
    return { tf, local: !!manifesto };
  })();
  pronto.catch(() => { pronto = null; });
  return pronto;
}

async function buscarVendor(manifesto, url, opcoes) {
  const corte = url.lastIndexOf('/vendor/');
  if (corte < 0) return fetch(url, opcoes);
  const item = manifesto.arquivos[url.slice(corte + 8)];
  if (!item) return new Response('', { status: 404 });
  const tipo = url.endsWith('.json') ? 'application/json' : 'application/octet-stream';
  let i = 0, leitor = null, lidos = 0;
  // Fluxo preguiçoso: a biblioteca consulta o cabeçalho antes, e isso não pode baixar o modelo inteiro.
  const corpo = new ReadableStream({
    async pull(saida) {
      for (;;) {
        if (!leitor) {
          if (i >= item.partes.length) { saida.close(); return; }
          leitor = (await buscarParte(VENDOR + item.partes[i++], item.sha256)).body.getReader();
        }
        const { done, value } = await leitor.read();
        if (done) { leitor = null; continue; }
        lidos += value.length;
        if (item.bytes > 5e6) postMessage({ tipo: 'progresso', etapa: 'modelo', feito: lidos, total: item.bytes });
        saida.enqueue(value);
        return;
      }
    },
    cancel() { leitor?.cancel(); },
  }, { highWaterMark: 0 });
  return new Response(corpo, { headers: { 'content-length': item.bytes, 'content-type': tipo } });
}

// Guarda as partes no aparelho para a segunda análise não baixar tudo de novo.
async function buscarParte(endereco, versao) {
  const chave = `${endereco}?v=${versao.slice(0, 12)}`;
  const cache = await self.caches?.open('coismo-modelos-v1').catch(() => null);
  const guardado = await cache?.match(chave).catch(() => null);
  if (guardado) return guardado;
  const r = await fetch(endereco);
  if (!r.ok) throw new Error(`Não foi possível carregar ${endereco.split('/').pop()} (${r.status})`);
  if (cache) await cache.put(chave, r.clone()).catch(() => {});
  return r;
}

let asr, visao;
async function transcrever({ audio, idioma }) {
  const { tf, local } = await iniciar();
  asr ??= await tf.pipeline('automatic-speech-recognition', local ? 'whisper-base' : 'onnx-community/whisper-base', { dtype: 'q8', device: 'wasm' });
  postMessage({ tipo: 'progresso', etapa: 'transcrevendo' });
  // Cortes de 28 s feitos por nós, em silêncios, para dar progresso real e evitar palavra partida.
  const taxa = 16000, trechos = [];
  for (const [ini, fim] of cortarEmSilencios(audio, taxa, 28)) {
    const r = await asr(audio.subarray(ini, fim), { language: idioma || 'portuguese', task: 'transcribe', return_timestamps: true });
    for (const c of r.chunks || []) {
      const [a, b] = c.timestamp;
      const texto = c.text.trim();
      if (texto) trechos.push({ ini: ini / taxa + (a || 0), fim: Math.min(fim / taxa, ini / taxa + (b ?? (fim - ini) / taxa)), texto });
    }
    postMessage({ tipo: 'progresso', etapa: 'transcrevendo', feito: fim, total: audio.length });
  }
  return trechos;
}

function cortarEmSilencios(audio, taxa, max) {
  const cortes = [];
  let ini = 0;
  while (ini < audio.length) {
    let fim = Math.min(audio.length, ini + max * taxa);
    if (fim < audio.length) {
      const passo = taxa * 0.1;
      let melhor = Infinity, onde = fim;
      for (let p = fim - 8 * taxa; p < fim; p += passo) {
        let e = 0;
        for (let i = p | 0; i < p + passo; i++) e += audio[i] * audio[i];
        if (e < melhor) { melhor = e; onde = (p + passo / 2) | 0; }
      }
      fim = onde;
    }
    cortes.push([ini, fim]); ini = fim;
  }
  return cortes;
}

async function olhar({ imagens }) {
  const { tf, local } = await iniciar();
  if (!visao) {
    const id = local ? 'clip' : 'Xenova/clip-vit-base-patch32';
    const [proc, modelo] = await Promise.all([tf.AutoProcessor.from_pretrained(id), tf.CLIPVisionModelWithProjection.from_pretrained(id, { dtype: 'q4', device: 'wasm' })]);
    visao = { proc, modelo };
  }
  const vetores = [];
  for (const { dados, largura, altura } of imagens) {
    const img = new tf.RawImage(new Uint8ClampedArray(dados), largura, altura, 4).rgb();
    const { image_embeds } = await visao.modelo(await visao.proc(img));
    const v = Array.from(image_embeds.data), n = Math.hypot(...v);
    vetores.push(v.map((x) => x / n));
    postMessage({ tipo: 'progresso', etapa: 'olhando', feito: vetores.length, total: imagens.length });
  }
  return vetores;
}

self.onmessage = async ({ data }) => {
  try {
    const valor = await (data.acao === 'transcrever' ? transcrever(data) : olhar(data));
    postMessage({ tipo: 'fim', id: data.id, valor });
  } catch (e) { postMessage({ tipo: 'erro', id: data.id, mensagem: String(e?.message || e) }); }
};
