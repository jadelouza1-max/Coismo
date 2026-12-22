// Aprendizado com resultados reais. Regra da casa: sem amostra mínima, não há conclusão.
const mediana = (l) => { const s = [...l].sort((a, b) => a - b), n = s.length; return n ? (n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2) : null; };
export const num = (v) => { if (v === '' || v === null || v === undefined) return null; if (typeof v === 'number') return Number.isFinite(v) ? v : null; const s = String(v).trim().replace(/[%\sR$US]/g, ''); if (!s) return null; const n = /,\d{1,2}$/.test(s) ? s.replace(/\./g, '').replace(',', '.') : /^\d{1,3}(\.\d{3})+$/.test(s) ? s.replace(/\./g, '') : s.replace(/,/g, ''); const x = Number(n); return Number.isFinite(x) ? x : null; };
export const MIN_GRUPO = 3, MIN_TOTAL = 8;
export const INDICADORES = {
  views: { nome: 'visualizações', de: (p) => p.views },
  retencao: { nome: 'retenção média', de: (p) => p.retencao, sufixo: '%' },
  valor: { nome: 'compartilhamentos e salvamentos por mil visualizações', de: (p) => (p.views >= 100 && (p.compartilhamentos != null || p.salvamentos != null) ? (((p.compartilhamentos || 0) + (p.salvamentos || 0)) / p.views) * 1000 : null) },
  seguir: { nome: 'seguidores por mil visualizações', de: (p) => (p.views >= 100 && p.seguidores != null ? (p.seguidores / p.views) * 1000 : null) },
};
const DIMENSOES = { nicho: 'nicho', gancho: 'tipo de gancho', capa: 'direção de capa', origem: 'jeito de escrever a legenda', faixa: 'duração', turno: 'horário', dia: 'dia da semana' };
const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
export function enriquecer(p) {
  const d = p.data ? new Date(`${p.data}T${p.hora || '12:00'}`) : null, h = p.hora ? Number(p.hora.slice(0, 2)) : null;
  return { ...p, dia: d && !Number.isNaN(+d) ? DIAS[d.getDay()] : null, turno: h === null || Number.isNaN(h) ? null : h < 6 ? 'madrugada' : h < 12 ? 'manhã' : h < 18 ? 'tarde' : 'noite', faixa: p.duracao ? (p.duracao < 25 ? 'até 25 s' : p.duracao < 60 ? '25 a 60 s' : 'mais de 1 min') : null };
}
/** Probabilidade de a mediana do grupo superar a do restante, por reamostragem (bootstrap determinístico). */
export function chance(a, b, voltas = 1500) { let s = 1234567, v = 0; const r = (n) => { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; return (s >> 8) % n; }; for (let i = 0; i < voltas; i++) { const x = mediana(a.map(() => a[r(a.length)])), y = mediana(b.map(() => b[r(b.length)])); v += x > y ? 1 : x === y ? 0.5 : 0; } return v / voltas; }

export function aprender(posts) {
  const achados = []; const por = {}; for (const p of posts.map(enriquecer)) (por[p.plataforma] ??= []).push(p);
  for (const [plataforma, lista] of Object.entries(por)) {
    if (lista.length < MIN_TOTAL) continue;
    for (const [ind, I] of Object.entries(INDICADORES)) for (const dim of Object.keys(DIMENSOES)) {
      const com = lista.map((p) => ({ g: p[dim], v: I.de(p) })).filter((x) => x.g && x.v !== null && x.v !== undefined);
      for (const g of new Set(com.map((x) => x.g))) {
        const a = com.filter((x) => x.g === g).map((x) => x.v), b = com.filter((x) => x.g !== g).map((x) => x.v); if (a.length < MIN_GRUPO || b.length < MIN_GRUPO) continue;
        const ma = mediana(a), mb = mediana(b); if (!mb) continue; const dif = ma / mb - 1, c = chance(a, b); if (Math.abs(dif) < 0.15 || (c > 0.1 && c < 0.9)) continue;
        achados.push({ plataforma, indicador: ind, dimensao: dim, grupo: g, n: a.length, outros: b.length, mediana: ma, comparacao: mb, diferenca: dif, chance: dif > 0 ? c : 1 - c, forca: Math.min(a.length, b.length) >= 8 ? 'consistente' : 'inicial',
          frase: `${DIMENSOES[dim][0].toUpperCase()}${DIMENSOES[dim].slice(1)} "${g}": ${I.nome} ${Math.abs(Math.round(dif * 100))}% ${dif > 0 ? 'acima' : 'abaixo'} dos outros (${a.length} contra ${b.length} posts)` });
      }
    }
  }
  return achados.sort((x, y) => (y.forca === 'consistente') - (x.forca === 'consistente') || Math.abs(y.diferenca) * y.chance - Math.abs(x.diferenca) * x.chance);
}
export function oQueFalta(posts) { const c = {}; for (const p of posts) c[p.plataforma] = (c[p.plataforma] || 0) + 1; return Object.entries(c).filter(([, n]) => n < MIN_TOTAL).map(([p, n]) => ({ plataforma: p, tem: n, falta: MIN_TOTAL - n })); }
/** Horários só com dados próprios: exige 3 posts no mesmo dia/turno e 12 no total da plataforma. */
export function horarios(posts, plataforma) {
  const l = posts.map(enriquecer).filter((p) => p.plataforma === plataforma && p.dia && p.turno && p.views !== null); if (l.length < 12) return { pronto: false, falta: 12 - l.length };
  const g = {}; for (const p of l) (g[`${p.dia}, ${p.turno}`] ??= []).push(p.views); const r = Object.entries(g).filter(([, v]) => v.length >= 3).map(([quando, v]) => ({ quando, n: v.length, mediana: mediana(v) })).sort((a, b) => b.mediana - a.mediana);
  return { pronto: r.length > 1, falta: 0, lista: r, motivo: r.length > 1 ? '' : 'Seus posts estão espalhados demais: repita alguns horários para comparar.' };
}
export function resumo(posts) { const soma = (k) => { const v = posts.map((p) => p[k]).filter((x) => x !== null && x !== undefined); return v.length ? v.reduce((a, b) => a + b, 0) : null; }; return { posts: posts.length, views: soma('views'), seguidores: soma('seguidores'), receita: soma('receita'), retencao: mediana(posts.map((p) => p.retencao).filter((x) => x != null)) }; }

/** Teste A/B de proporções: probabilidade de B ser melhor que A (posterior Beta, aproximação normal). */
export function testeAB({ aTotal, aSim, bTotal, bSim }) {
  if ([aTotal, aSim, bTotal, bSim].some((v) => !Number.isFinite(v) || v < 0) || aSim > aTotal || bSim > bTotal || !aTotal || !bTotal) return { erro: 'Confira os números: os resultados não podem passar do total exibido.' };
  const post = (s, n) => { const a = s + 1, b = n - s + 1; return { m: a / (a + b), v: (a * b) / ((a + b) ** 2 * (a + b + 1)) }; }, A = post(aSim, aTotal), B = post(bSim, bTotal), z = (B.m - A.m) / Math.sqrt(A.v + B.v);
  const t = 1 / (1 + 0.3275911 * (Math.abs(z) / Math.SQRT2)), erf = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-(z * z) / 2), pB = z >= 0 ? (1 + erf) / 2 : (1 - erf) / 2, pouco = Math.min(aTotal, bTotal) < 500 || aSim + bSim < 30;
  return { taxaA: aSim / aTotal, taxaB: bSim / bTotal, chanceB: pB, pouco, veredito: pouco ? 'Amostra pequena. Deixe rodar mais antes de decidir.' : pB > 0.95 ? 'B venceu com folga.' : pB < 0.05 ? 'A venceu com folga.' : 'Empate técnico. A diferença pode ser acaso.' };
}
export const ONDE_TESTAR = [
  { onde: 'YouTube, vídeos longos', como: 'Teste A/B nativo com até 3 títulos e miniaturas. Vence quem gera mais tempo assistido.', fonte: 'ytAB' },
  { onde: 'YouTube Shorts', como: 'O teste nativo não aceita Shorts. Alterne a abordagem entre vídeos parecidos e compare aqui, em grupos.', fonte: 'ytAB' },
  { onde: 'TikTok, Instagram e Facebook', como: 'Sem dividir público, comparar dois posts mistura tema, dia e sorte. Use pelo menos 3 posts de cada jeito. O quadro de aprendizado faz a conta.', fonte: null },
];
