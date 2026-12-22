import { h, projetos, projeto, nomeDe, PASSOS, proximoPasso, abrirProjeto, novoProjeto, salvarProjeto, st, avisar } from '../estudio.js';
import { diasParaVirada } from '../../monetization-engine/politicas.js';
let ideia = '';
export default {
  titulo: 'O que intrigou você hoje?', humor: 'curioso',
  recado: () => (projetos().length ? 'Continue de onde parou ou me conte uma ideia nova.' : 'Me conte uma ideia. Ela vira roteiro, animação, capa e legenda sem sair daqui.'),
  tela() {
    const l = projetos(), v = diasParaVirada();
    return h`<img class="capaof" src="assets/oficial/capa-coismo.webp" width="1702" height="630" alt="Arte oficial da COISMO com o Coisinho pensativo, o letreiro e um mundo de curiosidades">
    <div class="dois"><section class="quadro"><h2>Nova ideia</h2><label for="nova">A cena, a dúvida ou o absurdo em uma frase</label><textarea id="nova" data-c="ideia" rows="3" placeholder="Por que a gente abre a geladeira sem estar com fome?">${ideia}</textarea><div class="linha" style="margin-top:12px"><button class="bt f" data-a="criar">Começar esta história</button><button class="bt" data-a="ir" data-v="lab">Já tenho o vídeo pronto</button></div></section>
    <section class="quadro b c"><h2>Em produção</h2>${l.length ? h`<ul class="l">${l.slice(0, 5).map((p) => { const [, nome, tela] = proximoPasso(p), n = PASSOS.filter((x) => x[3](p)).length; return h`<li><strong>${nomeDe(p)}</strong><div class="linha sep"><span class="nota">${n} de ${PASSOS.length} etapas. Agora: ${nome.toLowerCase()}</span><button class="bt p" data-a="continuar" data-v="${p.id}|${tela}">Continuar</button></div></li>`; })}</ul>` : h`<p>Nada na mesa ainda. A primeira ideia aparece aqui com a próxima etapa indicada.</p>`}</section></div>
    ${v ? h`<section class="quadro"><h2>Faltam ${v} dias para o YouTube mudar a régua</h2><p>Em 1º de fevereiro de 2027, a entrada na receita de anúncios por Shorts passa de 10 para 20 milhões de visualizações em 90 dias, e por vídeos longos de 4 mil para 8 mil horas.</p><button class="bt" data-a="ir" data-v="monetizacao">Ver onde eu estou</button></section>` : ''}`;
  },
  campos: { ideia: (v) => { ideia = v; } },
  acoes: {
    async criar() { if (ideia.trim().length < 6) { avisar('Escreva a ideia em uma frase primeiro.'); return; } const p = await salvarProjeto(novoProjeto({ ideia: ideia.trim() })); ideia = ''; abrirProjeto(p.id, 'historias'); },
    continuar(v) { const [id, tela] = v.split('|'); abrirProjeto(id, tela); },
  },
};
