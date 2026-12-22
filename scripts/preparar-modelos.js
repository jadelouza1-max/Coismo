// Baixa os modelos abertos e o motor de IA para vendor/, para o estúdio funcionar sem depender de CDN.
// Uso: npm run preparar   (cerca de 170 MB, uma vez só, gratuito)
import { mkdir, writeFile, readFile, rm, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const VENDOR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'vendor');
const LIMITE = 30 * 1024 * 1024; // hospedagens gratuitas costumam recusar arquivos grandes
const CDN = 'https://cdn.jsdelivr.net/npm';
const HF = 'https://huggingface.co';
const ORT = '1.31.0-dev.20260914-8d85527a0';
const ITENS = [
  ['transformers.min.js', `${CDN}/@huggingface/transformers@4.3.2/dist/transformers.min.js`],
  ['ort/ort-wasm-simd-threaded.asyncify.mjs', `${CDN}/onnxruntime-web@${ORT}/dist/ort-wasm-simd-threaded.asyncify.mjs`],
  ['ort/ort-wasm-simd-threaded.asyncify.wasm', `${CDN}/onnxruntime-web@${ORT}/dist/ort-wasm-simd-threaded.asyncify.wasm`],
  ...['config.json', 'generation_config.json', 'preprocessor_config.json', 'tokenizer.json', 'tokenizer_config.json', 'onnx/encoder_model_quantized.onnx', 'onnx/decoder_model_merged_quantized.onnx']
    .map((f) => [`models/whisper-base/${f}`, `${HF}/onnx-community/whisper-base/resolve/main/${f}`]),
  ...['config.json', 'preprocessor_config.json', 'onnx/vision_model_q4.onnx']
    .map((f) => [`models/clip/${f}`, `${HF}/Xenova/clip-vit-base-patch32/resolve/main/${f}`]),
];

const manifesto = { arquivos: {} };
for (const [destino, url] of ITENS) {
  const caminho = join(VENDOR, destino);
  await mkdir(dirname(caminho), { recursive: true });
  const origemLocal = process.env.ORIGEM_LOCAL && join(process.env.ORIGEM_LOCAL, destino);
  let dados;
  if (origemLocal && await stat(origemLocal).catch(() => null)) dados = await readFile(origemLocal);
  else {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`${r.status} ao baixar ${url}`);
    dados = Buffer.from(await r.arrayBuffer());
  }
  const partes = [];
  if (dados.length > LIMITE) {
    for (let i = 0; i * LIMITE < dados.length; i++) {
      const nome = `${destino}.parte${i}.bin`;
      await writeFile(join(VENDOR, nome), dados.subarray(i * LIMITE, (i + 1) * LIMITE));
      partes.push(nome);
    }
    await rm(caminho, { force: true });
  } else { await writeFile(caminho, dados); partes.push(destino); }
  manifesto.arquivos[destino] = { bytes: dados.length, sha256: createHash('sha256').update(dados).digest('hex'), partes };
  console.log(`ok ${destino} (${(dados.length / 1e6).toFixed(1)} MB)`);
}
await writeFile(join(VENDOR, 'manifesto.json'), JSON.stringify(manifesto, null, 2));
