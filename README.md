# COISMO Studio

Estúdio de animação e conteúdo da COISMO: da ideia ao vídeo gravado, com capa, legendas por rede e análise de resultados. Roda no navegador do iPad, do celular ou do computador. Não usa API paga.

**O mundo é uma coisa curiosa.**

## Abrir

```bash
npm run preparar   # uma vez: baixa os reconhecedores de voz e imagem (cerca de 160 MB)
npm start          # http://localhost:3000
```

Precisa do Node 18 ou mais novo. Não há `npm install`. Sem o `preparar`, só a transcrição e o reconhecimento de imagem ficam indisponíveis. Para abrir no iPad pela mesma rede Wi-Fi: `HOST=0.0.0.0 npm start`. O FFmpeg é opcional: o estúdio grava e corta vídeo no próprio navegador.

## O que funciona

| Módulo | O que faz |
| --- | --- |
| Stories | Roteiro com 5 estruturas, diálogo por nome (`Nina: frase`), leitura de expressão e cenário por frase |
| Characters | 14 expressões do Coisinho, elenco montável em desenho 2D ou blocos 3D, personagens em camadas PNG, modelos `.glb` |
| Animation | Cenas, quadros-chave, transições, sons, narração com boca sincronizada, conversa no celular, fundo em imagem ou vídeo, gravação em MP4 |
| Video Lab | Leitura do vídeo, transcrição, corte, reenquadre, legenda gravada, troca de estilo, áudio, GIF, Coisinho sobre um vídeo pronto |
| Cover Studio | Três propostas 1080 × 1920 a partir de quadros reais, em PNG ou JPG |
| Captions | Texto próprio para YouTube, TikTok, Instagram e Facebook, com revisor |
| Growth, Monetization, Analytics | Recomendações com origem declarada, requisitos com fonte, resultados digitados ou importados de CSV |
| Library | Projetos e cópia de segurança |
| Oficina | Ferramentas da primeira versão: ensaio de voz, capa rápida e página web |

Academy é expansão futura. Não existe nada funcionando nela.

Guias: [como usar](docs/COMO-USAR.md), [identidade](docs/IDENTIDADE.md), [limitações](docs/LIMITACOES.md), [licenças e recursos avaliados](docs/LICENCAS.md).

## Testes

```bash
npm test            # regras, textos, animação e elenco
npm run seguranca   # procura chaves e dados pessoais nos arquivos
```

## Privacidade

Vídeos, imagens e áudios ficam no aparelho. O estúdio não acessa perfis e não publica nada. Os botões do Claude só aparecem quando o estúdio é aberto dentro do claude.ai e usam o limite da conta de quem abriu.
