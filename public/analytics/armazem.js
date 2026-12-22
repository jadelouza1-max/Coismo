// Banco de dados. Sempre grava no aparelho (IndexedDB). Dentro do Claude, sincroniza com o banco privado do artefato.
// As imagens ficam só no aparelho; textos e métricas acompanham você entre iPad e celular.
const COLECOES = ['projetos', 'resultados', 'vitrine', 'tendencias', 'bonecos', 'config'];
const memoria = Object.fromEntries([...COLECOES, 'quadros', 'arquivos'].map((c) => [c, new Map()]));
let bd = null, nuvem = null, aviso = () => {};
export const situacao = { local: false, nuvem: false, erro: null };
const pedir = (r) => new Promise((ok, ruim) => { r.onsuccess = () => ok(r.result); r.onerror = () => ruim(r.error); });
const copia = (o) => JSON.parse(JSON.stringify(o));

export async function abrir(mudou = () => {}) {
  aviso = mudou;
  try {
    bd = await new Promise((ok, ruim) => { const r = indexedDB.open('coismo-studio', 1); r.onupgradeneeded = () => [...COLECOES, 'quadros', 'arquivos'].forEach((c) => r.result.createObjectStore(c)); r.onsuccess = () => ok(r.result); r.onerror = () => ruim(r.error); r.onblocked = () => ruim(new Error('Feche outras abas do estúdio.')); });
    for (const c of COLECOES) { const s = bd.transaction(c).objectStore(c), [k, v] = await Promise.all([pedir(s.getAllKeys()), pedir(s.getAll())]); k.forEach((id, i) => memoria[c].set(id, v[i])); }
    situacao.local = true; navigator.storage?.persist?.().catch(() => {});
  } catch (e) { bd = null; situacao.erro = 'Este navegador não deixou guardar dados. Exporte um backup antes de fechar.'; }
}
async function gravarLocal(c, id, v) { if (!bd) return; const t = bd.transaction(c, 'readwrite'); v === undefined ? t.objectStore(c).delete(id) : t.objectStore(c).put(v, id); await new Promise((ok, ruim) => { t.oncomplete = ok; t.onerror = t.onabort = () => ruim(t.error || new Error('Sem espaço no aparelho.')); }); }
let fila = Promise.resolve();
const naFila = (f) => (fila = fila.then(f, f));

/** Liga a nuvem privada. O que está só no aparelho sobe; o que é mais novo na nuvem desce. */
export async function ligarNuvem(db) {
  nuvem = db;
  try {
    for (const c of COLECOES) {
      const snap = await db.collection(c).get(), la = new Map(snap.docs.map((d) => [d.id, copia(d.data())])), completo = !snap.metadata?.fromCache;
      for (const [id, v] of la) { const aqui = memoria[c].get(id); if (!aqui || (v.atualizado || 0) > (aqui.atualizado || 0)) { if (aqui?.visual?.fita && v.visual) v.visual.fita = aqui.visual.fita; memoria[c].set(id, { ...v, _sync: true }); await gravarLocal(c, id, { ...v, _sync: true }).catch(() => {}); } }
      for (const [id, v] of memoria[c]) { if (!la.has(id) && v._sync && completo) { memoria[c].delete(id); await gravarLocal(c, id).catch(() => {}); } else if (!la.has(id) || (v.atualizado || 0) > (la.get(id).atualizado || 0)) await subir(c, id); }
    }
    situacao.nuvem = true;
  } catch (e) { situacao.erro = 'A sincronização falhou. Tudo continua salvo neste aparelho.'; }
  aviso();
}
async function subir(c, id) { const v = memoria[c].get(id); if (!nuvem || !v) return; const { _sync, ...limpo } = copia(v); if (limpo.visual) delete limpo.visual.fita; /* imagens ficam no aparelho */ await nuvem.doc(`${c}/${id}`).set(limpo); v._sync = true; await gravarLocal(c, id, copia(v)).catch(() => {}); }

export const listar = (c) => [...memoria[c].values()].sort((a, b) => (b.criado || 0) - (a.criado || 0));
export const obter = (c, id) => memoria[c].get(id);
export async function salvar(c, o) {
  const v = copia({ ...o, atualizado: Date.now(), criado: o.criado || Date.now() }); delete v._sync; if (memoria[c].get(v.id)?._sync) v._sync = true; memoria[c].set(v.id, v);
  await gravarLocal(c, v.id, copia(v)).catch(() => { situacao.erro = 'O aparelho está sem espaço para salvar.'; aviso(); });
  if (nuvem) naFila(() => subir(c, v.id).catch(() => { situacao.erro = 'Sem conexão: a sincronização será tentada na próxima abertura.'; aviso(); }));
  return v;
}
export async function apagar(c, id) { memoria[c].delete(id); await gravarLocal(c, id).catch(() => {}); if (nuvem) await nuvem.doc(`${c}/${id}`).delete().catch(() => { situacao.erro = 'Não consegui apagar na nuvem. Tente de novo com internet.'; aviso(); }); if (c === 'projetos') { memoria.quadros.delete(id); await gravarLocal('quadros', id).catch(() => {}); } }
export async function guardarQuadros(id, quadros) { memoria.quadros.set(id, quadros); if (!bd) return; const v = await Promise.all(quadros.map(async (q) => ({ ...q, blob: undefined, bytes: await q.blob.arrayBuffer() }))); await gravarLocal('quadros', id, v).catch(() => { situacao.erro = 'Sem espaço para guardar os quadros. As capas valem até fechar a página.'; aviso(); }); }
export async function lerQuadrosDe(id) { if (memoria.quadros.has(id)) return memoria.quadros.get(id); if (!bd) return null; const v = await pedir(bd.transaction('quadros').objectStore('quadros').get(id)).catch(() => null); if (!v) return null; const q = v.map(({ bytes, ...r }) => ({ ...r, blob: new Blob([bytes], { type: 'image/jpeg' }) })); memoria.quadros.set(id, q); return q; }

export function exportarTudo() { return JSON.stringify({ app: 'coismo-studio', versao: 1, em: new Date().toISOString(), dados: Object.fromEntries(COLECOES.map((c) => [c, listar(c).map(({ _sync, ...v }) => v)])) }); }
export async function importarTudo(txt) {
  let o; try { o = JSON.parse(txt); } catch { throw new Error('Este arquivo não é um backup do estúdio.'); } if (o?.app !== 'coismo-studio' || typeof o.dados !== 'object') throw new Error('Este arquivo não é um backup do estúdio.'); let n = 0;
  for (const c of COLECOES) for (const v of Array.isArray(o.dados[c]) ? o.dados[c] : []) if (v && typeof v.id === 'string' && /^[\w-]{1,80}$/.test(v.id) && (memoria[c].get(v.id)?.atualizado || 0) < (v.atualizado || 1)) { memoria[c].set(v.id, v); await gravarLocal(c, v.id, copia(v)).catch(() => {}); if (nuvem) await subir(c, v.id).catch(() => {}); n++; } return n;
}
export const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/** Arquivos (imagens, narrações, peças de personagem): ficam só neste aparelho. */
export async function guardarArquivo(blob, id = novoId()) { memoria.arquivos.set(id, blob); if (bd) await gravarLocal('arquivos', id, { tipo: blob.type, nome: blob.name || '', bytes: await blob.arrayBuffer() }).catch(() => { situacao.erro = 'Sem espaço para guardar o arquivo. Ele vale até você fechar a página.'; aviso(); }); return id; }
export async function lerArquivo(id) { if (!id) return null; if (memoria.arquivos.has(id)) return memoria.arquivos.get(id); if (!bd) return null; const v = await pedir(bd.transaction('arquivos').objectStore('arquivos').get(id)).catch(() => null); if (!v) return null; const b = new File([v.bytes], v.nome || id, { type: v.tipo }); memoria.arquivos.set(id, b); return b; }
