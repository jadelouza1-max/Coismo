# Licenças

## Usados
| Recurso | Para quê | Licença |
| --- | --- | --- |
| Mediabunny e @mediabunny/aac-encoder | Gravar, cortar e ler vídeo | MPL-2.0; o codificador AAC contém FFmpeg em WASM, LGPL |
| three.js | Modelos e bonecos 3D | MIT |
| meshoptimizer (decodificador incluído no three.js) | Abrir modelos compactados | MIT |
| gifenc | GIF | MIT |
| transformers.js | Executar os modelos no navegador | Apache-2.0 |
| onnxruntime-web | Motor dos modelos | MIT |
| Whisper base | Transcrição | MIT, conversão Apache-2.0 |
| CLIP | Reconhecimento de imagem | MIT |
| Nunito e fontes das capas (Google Fonts) | Letras | OFL |

Textos das licenças em `public/lib/`. Os modelos ficam em `public/vendor/`, fora do Git, baixados por `npm run preparar`.

## Avaliados e não usados
GSAP e Remotion (licenças próprias com condições), Rive e Lottie (exigem editor à parte), PixiJS (Canvas 2D bastou), OpenToonz e Blender (computador), ffmpeg.wasm (pesado no iPad), vozes MMS (não comercial), Piper (GPL).
