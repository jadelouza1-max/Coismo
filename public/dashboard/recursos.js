// Modelos 3D e clipes de vídeo usados nas cenas. Os arquivos ficam no aparelho; a lista, no projeto.
import { INICIAIS, novaPessoa } from '../characters/gente.js';
import { bd, imagem } from './estudio.js';
import * as M from '../animation/tres-d.js';
import * as V from '../animation/clipes.js';
export const elenco = () => bd.obter('config', 'elenco')?.lista || INICIAIS();
export const pessoaDe = (id) => elenco().find((p) => p.id === id);
export const guardarElenco = (lista) => bd.salvar('config', { id: 'elenco', lista });
export const criarPessoa = async () => { const p = novaPessoa({ nome: `Personagem ${elenco().length + 1}` }); await guardarElenco([...elenco(), p]); return p; };
export const modelos = () => bd.obter('config', 'modelos')?.lista || [];
export const modeloDe = (id) => modelos().find((m) => m.id === id);
export async function novoModelo(arquivo) { if (arquivo.size > 60e6) throw new Error('Este modelo passa de 60 MB e travaria o iPad. Reduza as texturas ou os polígonos.'); const id = bd.novoId(), info = await M.carregar(id, arquivo), rec = await bd.guardarArquivo(arquivo), m = { id, rec, nome: arquivo.name.replace(/\.\w+$/, ''), ...info }; await bd.salvar('config', { id: 'modelos', lista: [...modelos(), m] }); return m; }
export async function tirarModelo(id) { M.soltar(id); await bd.salvar('config', { id: 'modelos', lista: modelos().filter((m) => m.id !== id) }); }
/** Abre tudo que o filme precisa antes de desenhar ou gravar. */
export async function preparar(f, aoMudar) {
  const ids = [...new Set(f.cenas.flatMap((c) => c.elementos.filter((e) => e.tipo === 'modelo').map((e) => e.modelo)))], cl = [...new Set(f.cenas.map((c) => c.clipe).filter(Boolean))];
  if (f.cenas.some((c) => c.elementos.some((e) => e.tipo === 'pessoa' && e.estilo !== 'desenho'))) await M.abrirBlocos();
  for (const id of ids) if (!M.tem(id)) { const m = modeloDe(id), b = m && await bd.lerArquivo(m.rec); if (!b) throw new Error(`O modelo 3D "${m?.nome || 'desta cena'}" não está neste aparelho. Envie de novo.`); await M.carregar(id, b); }
  for (const id of cl) if (!V.tem(id)) { const b = await bd.lerArquivo(id); if (!b) throw new Error('Um vídeo de fundo não está neste aparelho. Envie de novo.'); await V.abrir(id, b, aoMudar); }
}
export const naPrevia = (tocando) => ({ imagem, boneco: (id) => bd.obter('bonecos', id), pessoa: pessoaDe, bloco: M.retratarBlocos, modelo: (id, o) => M.retratar(id, o), clipe: (id, t) => V.previa(id, t, tocando) });
export const naGravacao = () => ({ imagem, boneco: (id) => bd.obter('bonecos', id), pessoa: pessoaDe, bloco: M.retratarBlocos, modelo: (id, o) => M.retratar(id, o), clipe: (id) => V.guardado(id) });
export const quadroExato = V.exato, pausarClipes = V.pausar;
