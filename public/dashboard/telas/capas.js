import { h, bd, projeto, projetos, salvarProjeto, mexer, gravarJa, render, ilha, ilhas, semProjeto, avisar, comemorar, reagir, salvarArquivo, copiar, nomeDe, tarefa, ir, EXPRESSOES } from '../estudio.js';
import { opcoes, nomeArquivo } from '../ui.js';
import { propor, TRATAMENTOS } from '../../cover-engine/propostas.js';
import { textosDeCapa, revisarTextoCapa } from '../../cover-engine/textos.js';
import { preparar, desenhar, exportar, guiaSegura } from '../../cover-engine/desenho.js';
import { assinar, ASSINATURAS } from '../../cover-engine/assinatura.js';
import { FONTES, urlFontes } from '../../art-direction/direcoes.js';
import { extrairAtivos } from '../../caption-engine/ativos.js';
import { promptsCapa } from '../../prompt-library/index.js';
import { quadroDeImagem } from '../../video-analyzer/quadros.js';
let quadros = null, de = null, prontos = new Map(), laudos = {}, guia = false, fila = Promise.resolve();
const HUMOR = { financas: 'desconfiado', psicologia: 'pensativo', animais: 'curioso', humor: 'rindo', misterios: 'assustado', quiz: 'confuso', relacionamentos: 'ironico', historias: 'surpreso' };
const tela = (id) => ilha(`capa-${id}`, () => { const c = document.createElement('canvas'); c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Prévia da capa'); return c; });
let folha; const fontes = () => (folha ??= new Promise((ok) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = urlFontes(); l.onload = l.onerror = ok; setTimeout(ok, 6000); document.head.append(l); }));
async function carregar(p) { await fontes(); if (de === p.id && quadros) return; quadros = await bd.lerQuadrosDe(p.id); de = p.id; prontos = new Map(); laudos = {}; if (quadros && !p.capas?.length) await gerar(p, 0); render(); if (quadros) desenharTodas(); }
async function gerar(p, giro) {
  let textos = p.textosCapa; if (!textos?.length) { try { textos = textosDeCapa(extrairAtivos(p)); } catch { textos = []; } } if (!textos.length) textos = ['Olhe de novo'];
  const recentes = projetos().filter((x) => x.id !== p.id && x.capas).slice(0, 3).flatMap((x) => x.capas.map(({ fonte, tratamento }) => ({ fonte, tratamento })));
  p.capas = propor({ quadros, pal: p.visual.paleta, nichoId: p.nicho?.id, semente: p.id, textos, giro, recentes }).map((r) => ({ ...r, assinatura: r.id === 'autoral' ? 'coisinho' : 'nenhuma', expressao: HUMOR[p.nicho?.id] || 'curioso', lado: 'direita' })); p.giroCapa = giro; delete p.capaEscolhida; await salvarProjeto(p);
}
const desenharUma = (r) => (fila = fila.then(async () => { if (!quadros) return; const q = quadros[r.quadro] || quadros[0]; if (!prontos.has(q)) prontos.set(q, await preparar(q.blob)); const c = tela(r.id), l = await desenhar(c, r, prontos.get(q)); assinar(c, r, l); if (guia) guiaSegura(c); laudos[r.id] = l; }).catch((e) => { laudos[r.id] = { avisos: [`Não consegui desenhar: ${e.message}`] }; }));
async function desenharTodas() { for (const r of projeto()?.capas || []) await desenharUma(r); render(); }
const mudar = (id, o) => { mexer((p) => { Object.assign(p.capas.find((r) => r.id === id), o); }); return desenharUma(projeto().capas.find((r) => r.id === id)).then(render); };
export default {
  titulo: 'Coismo Cover Studio', humor: 'apontando',
  recado: (p) => (p?.capas ? 'Três ideias, três mundos. A minha presença é opcional: às vezes a melhor capa não precisa de mim.' : 'Boina invisível na cabeça. Vou dirigir três capas a partir do seu vídeo.'),
  entrou(p) { if (p?.visual) carregar(p); else { quadros = null; de = null; } }, saiu: gravarJa,
  tela(p) {
    if (!p) return semProjeto('A capa nasce dos quadros, das cores e da fala do vídeo.');
    if (!p.visual) return h`<section class="quadro"><h2>Falta o vídeo de "${nomeDe(p)}"</h2><p>Grave a animação ou traga o arquivo pronto. As capas usam quadros reais dele.</p><div class="linha"><button class="bt f" data-a="ir" data-v="${p.filme ? 'animacao' : 'lab'}">${p.filme ? 'Gravar a animação' : 'Trazer o vídeo'}</button></div></section>`;
    if (!quadros) return h`<section class="quadro"><p>Os quadros deste vídeo não estão neste aparelho.</p><button class="bt f" data-a="ir" data-v="lab">Abrir o vídeo de novo</button></section>`; if (!p.capas) return h`<section class="quadro"><p>Preparando as propostas.</p></section>`;
    const titulo = p.legendas?.youtube?.titulo || '';
    return h`<section class="quadro c"><div class="linha sep"><p><strong>Paleta do vídeo:</strong> ${p.visual.paleta.slice(0, 6).map((c) => h`<span title="${c.hex}" style="display:inline-block;width:26px;height:26px;border:var(--b);border-radius:8px 3px;background:${c.hex};vertical-align:middle"></span> `)}</p><div class="linha"><button class="bt" data-a="outras">Propor outras três</button><span class="arq"><span class="bt">Usar arte minha como base</span><input type="file" accept="image/*" data-f="arte" aria-label="Enviar arte para a capa"></span><button class="bt" data-a="guia" aria-pressed="${guia ? 'true' : 'false'}">Áreas seguras</button></div></div></section>
    <div class="capas">${p.capas.map((r) => { const l = laudos[r.id], av = [...(l?.avisos || []), ...revisarTextoCapa(r.texto, titulo).map((x) => x.texto)], S = (k, n, o, v) => h`<label for="${k}-${r.id}">${n}</label><select id="${k}-${r.id}" data-c="${k}" data-n="${r.id}">${opcoes(o, v)}</select>`; return h`<section class="quadro capa"><h2>${r.nome}</h2><div class="ilha" data-ilha="capa-${r.id}"></div><p class="nota">${r.porque}</p>
      <label for="t-${r.id}">Texto da capa</label><input id="t-${r.id}" data-c="texto" data-n="${r.id}" value="${r.texto}" maxlength="48">${av.length ? h`<p class="ruim">${av.join(' ')}</p>` : l ? h`<p class="bom">Legível na grade. Contraste ${String(l.contraste).replace('.', ',')}:1.</p>` : ''}
      <details id="aj-${r.id}"><summary>Ajustar composição</summary>${S('tratamento', 'Tratamento', TRATAMENTOS, r.tratamento)}${S('fonte', 'Letra', Object.fromEntries(Object.entries(FONTES).map(([k, f]) => [k, f.nome || f.familia || k])), r.fonte)}${S('posicao', 'Posição do texto', { auto: 'Área mais calma', topo: 'Em cima', base: 'Embaixo' }, r.posicao || 'auto')}${S('quadroN', 'Quadro do vídeo', Object.fromEntries(quadros.map((q, i) => [i, q.enviado ? 'Arte enviada' : `Quadro em ${q.t.toFixed(1).replace('.', ',')} s`])), r.quadro)}<label for="es-${r.id}">Tamanho do texto</label><input id="es-${r.id}" type="range" min="0.6" max="1.2" step="0.05" value="${r.escala}" data-c="escala" data-n="${r.id}">
      <div class="linha"><label>Fundo<br><input type="color" value="${r.cores.fundo}" data-c="corFundo" data-n="${r.id}"></label><label>Letra<br><input type="color" value="${r.cores.tinta}" data-c="corTinta" data-n="${r.id}"></label><label>Destaque<br><input type="color" value="${r.cores.acento}" data-c="corAcento" data-n="${r.id}"></label></div>
      ${S('assinatura', 'Assinatura COISMO', ASSINATURAS, r.assinatura)}${r.assinatura === 'coisinho' ? h`${S('expressao', 'Expressão', EXPRESSOES, r.expressao)}${S('lado', 'Lado', { direita: 'Direita', esquerda: 'Esquerda' }, r.lado)}` : ''}</details>
      <div class="linha" style="margin-top:10px"><button class="bt ${p.capaEscolhida === r.id ? '' : 'f'}" data-a="escolher" data-v="${r.id}" aria-pressed="${p.capaEscolhida === r.id ? 'true' : 'false'}">${p.capaEscolhida === r.id ? 'Escolhida' : 'Escolher esta'}</button><button class="bt p" data-a="png" data-v="${r.id}">PNG</button><button class="bt p" data-a="jpg" data-v="${r.id}">JPG</button></div></section>`; })}</div>
    <section class="quadro b"><h2>Prompts para gerar a arte em outra ferramenta</h2><p>Montados com as cores, o traço e a cena deste vídeo. Gere sem texto, traga a imagem em "Usar arte minha como base" e o letreiro entra aqui.</p>${promptsCapa(p, p.capas.map((c) => c.texto)).map((x, i) => h`<details id="pr${i}"><summary>${['Fiel ao vídeo', 'Autoral', 'Experimental'][i]}</summary><p class="legenda">${x}</p><button class="bt p" data-a="prompt" data-v="${i}">Copiar</button></details>`)}</section>
    <section class="quadro c"><h2>Olho humano antes de publicar</h2><p>O estúdio mede contraste, tamanho da letra e área segura. Mãos, olhos, ortografia de imagens geradas e se a cena entrega o final, só você confere.</p></section>`;
  },
  campos: { texto: (v, e) => { mexer((p) => { p.capas.find((r) => r.id === e.dataset.n).texto = v; }); clearTimeout(this_.t); this_.t = setTimeout(() => desenharUma(projeto().capas.find((r) => r.id === e.dataset.n)).then(render), 250); } },
  mudancas: { ...Object.fromEntries(['tratamento', 'fonte', 'posicao', 'assinatura', 'expressao', 'lado'].map((k) => [k, (v, e) => mudar(e.dataset.n, { [k]: v })])), escala: (v, e) => mudar(e.dataset.n, { escala: Number(v) }), quadroN: (v, e) => mudar(e.dataset.n, { quadro: Number(v) }), ...Object.fromEntries([['corFundo', 'fundo'], ['corTinta', 'tinta'], ['corAcento', 'acento']].map(([k, c]) => [k, (v, e) => mudar(e.dataset.n, { cores: { ...projeto().capas.find((r) => r.id === e.dataset.n).cores, [c]: v } })])) },
  arquivos: { async arte([f]) { const p = projeto(), { quadro } = await quadroDeImagem(f); quadros = [...quadros, quadro]; await bd.guardarQuadros(p.id, quadros); p.capas = p.capas.map((r) => (r.id === 'autoral' ? { ...r, quadro: quadros.length - 1, tratamento: 'respiro' } : r)); await salvarProjeto(p); await desenharTodas(); comemorar('Sua arte entrou na proposta autoral. As outras duas podem usá-la em "Quadro do vídeo".'); } },
  acoes: {
    async outras() { const p = projeto(); await gerar(p, (p.giroCapa || 0) + 1); await desenharTodas(); reagir('pensativo', 'Mudei quadro, composição e letra, não só a cor.', 5000); }, guia() { guia = !guia; desenharTodas(); },
    async escolher(id) { const p = projeto(); p.capaEscolhida = id; await salvarProjeto(p); render(); comemorar('Boa escolha. Agora as palavras.'); },
    png: (id) => baixar(id, 'png'), jpg: (id) => baixar(id, 'jpg'), prompt: (i) => { const p = projeto(); return copiar(promptsCapa(p, p.capas.map((c) => c.texto))[Number(i)]); },
  },
};
const this_ = {};
async function baixar(id, tipo) { const p = projeto(), g = guia, r = p.capas.find((x) => x.id === id); guia = false; await desenharUma(r); const b = await exportar(tela(id), tipo); guia = g; if (g) desenharUma(r); await salvarArquivo(`${nomeArquivo(nomeDe(p))}-capa-${id}.${tipo}`, b); }
