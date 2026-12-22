// Reconhecimento de nicho por evidência: cada voto aponta a palavra do vídeo que o gerou.
import { palavras, normalizar } from './texto.js';

export const NICHOS = {
  financas: { nome: 'Finanças', publico: 'Quem quer entender para onde o próprio dinheiro vai, sem linguagem de banco',
    sub: {
      'Psicologia do consumo': 'preco preços barato caro desconto promocao oferta loja vitrine comprar compra consumidor etiqueta economizar economizado',
      'Bancos e crédito': 'banco cartao credito juros divida parcela parcelar emprestimo limite rotativo fatura boleto pix',
      'Investimentos': 'investir investimento acoes bolsa renda tesouro selic dividendos poupanca fundo rendimento inflacao',
      'Negócios e marcas': 'empresa lucro vendas marca negocio faturamento produto mercado vender cliente',
      'História do dinheiro': 'moeda moedas nota cedula ouro real dolar inflacao imposto',
    }, geral: 'dinheiro reais financeiro salario pagar gastar gasto custo valor rico pobre riqueza' },
  psicologia: { nome: 'Psicologia', publico: 'Pessoas que se reconhecem em comportamentos e querem saber o porquê',
    sub: {
      'Vieses e decisões': 'vies decisao decisoes escolha cerebro julgar percepcao ilusao atalho mental experimento pesquisadores',
      'Emoções': 'ansiedade medo raiva tristeza emocao emocional culpa vergonha angustia',
      'Comportamento': 'comportamento habito mente psicologia personalidade autoestima trauma inconsciente manipular manipulacao',
    }, geral: 'cerebro mente psicologico sensacao pensamento sentir atencao memoria' },
  historias: { nome: 'Histórias', publico: 'Quem fica até o fim para saber o que aconteceu',
    sub: {
      'Histórias reais': 'nasceu morreu familia cidade guerra viveu aconteceu anos decada seculo',
      'Contos e narrativas': 'era uma vez rei menino menina velho aldeia princesa floresta personagem',
      'Biografias': 'infancia carreira fama artista inventor fundador',
    }, geral: 'historia narrativa destino descobriu voltou encontrou contou' },
  curiosidades: { nome: 'Curiosidades', publico: 'Curiosos que gostam de sair do vídeo sabendo algo para contar',
    sub: {
      'Ciência do dia a dia': 'ciencia cientistas fisica quimica planeta espaco agua energia temperatura',
      'Origem das coisas': 'origem inventado invencao criado surgiu nome significado palavra',
      'Lugares e culturas': 'pais paises japao cultura tradicao cidade ilha mundo',
    }, geral: 'curiosidade curioso sabia fato motivo explicacao estranho' },
  medicina: { nome: 'Medicina e saúde', publico: 'Quem quer entender o corpo com clareza e sem alarmismo',
    sub: {
      'Corpo humano': 'corpo coracao pulmao figado sangue pele osso musculo celula orgao',
      'Doenças e sintomas': 'doenca sintoma virus bacteria infeccao dor febre cancer diabetes',
      'Sono e hábitos': 'sono dormir alimentacao vitamina exercicio cafe',
    }, geral: 'medico medicina saude hospital remedio paciente tratamento' },
  animais: { nome: 'Animais', publico: 'Tutores e apaixonados por bichos que reconhecem o próprio pet no vídeo',
    sub: {
      'Gatos': 'gato gatos gata felino felinos ronrona miado', 'Cães': 'cachorro cachorros cao caes cadela canino latido filhote',
      'Vida selvagem': 'leao tigre lobo baleia tubarao elefante presa predador selvagem especie', 'Aves e outros': 'passaro ave papagaio peixe inseto abelha formiga',
    }, geral: 'animal animais bicho pet dono tutor pata veterinario' },
  humor: { nome: 'Humor', publico: 'Quem manda vídeo no grupo da família ou para aquele amigo específico',
    sub: { 'Situações do cotidiano': 'vizinho sogra segunda-feira trabalho chefe grupo familia mae', 'Absurdo': 'absurdo ridiculo maluco doido bizarro' },
    geral: 'piada engracado rir risada kkk zoeira meme brincadeira' },
  misterios: { nome: 'Mistérios', publico: 'Quem gosta de montar a teoria antes da resposta',
    sub: {
      'Casos sem solução': 'desapareceu desaparecimento crime policia investigacao pista corpo culpado suspeito caso',
      'Inexplicável': 'fantasma assombrado sobrenatural ovni maldicao lenda', 'Segredos históricos': 'segredo escondido codigo tumba antigo perdido manuscrito',
    }, geral: 'misterio misterioso ninguem explicou enigma sumiu sombra' },
  quiz: { nome: 'Quiz', publico: 'Competitivos que comentam para provar que acertaram',
    sub: { 'Perguntas e respostas': 'pergunta resposta alternativa acertou errou pontos nivel', 'Desafio visual': 'encontre diferenca observe imagem ilusao segundos', 'Enigmas': 'enigma charada logica adivinhe' },
    geral: 'quiz teste desafio consegue acertar rodada' },
  relacionamentos: { nome: 'Relacionamentos', publico: 'Quem vive, viveu ou está saindo de uma relação parecida',
    sub: {
      'Amor e casal': 'amor namoro namorado namorada casal casamento marido esposa paixao ciume traicao beijo',
      'Términos': 'termino terminou separacao ex saudade divorcio', 'Família e amizade': 'amigo amiga amizade mae pai filho filha irmao',
    }, geral: 'relacionamento relacao parceiro parceira conversa mensagem silencio confianca' },
  tecnologia: { nome: 'Tecnologia', publico: 'Quem usa tecnologia todo dia e quer saber o que acontece por trás',
    sub: { 'Aplicativos e redes': 'aplicativo app celular algoritmo instagram tiktok youtube whatsapp notificacao tela', 'Inteligência artificial': 'inteligencia artificial ia robo chatgpt modelo', 'Segurança digital': 'senha golpe hacker dados privacidade virus' },
    geral: 'tecnologia computador internet digital sistema software' },
};

// Hashtags editoriais por subnicho: termos que pessoas de fato usam para nomear o assunto.
export const ETIQUETAS = {
  'Psicologia do consumo': ['psicologiadoconsumo', 'comportamentodoconsumidor', 'educacaofinanceira'], 'Bancos e crédito': ['cartaodecredito', 'educacaofinanceira', 'financaspessoais'], 'Investimentos': ['investimentos', 'educacaofinanceira'], 'Negócios e marcas': ['negocios', 'marcas', 'empreendedorismo'], 'História do dinheiro': ['historiadodinheiro', 'economia'],
  'Vieses e decisões': ['psicologia', 'vieses', 'comportamentohumano'], 'Emoções': ['psicologia', 'saudeemocional'], 'Comportamento': ['psicologia', 'comportamentohumano'],
  'Histórias reais': ['historiasreais', 'historia'], 'Contos e narrativas': ['contos', 'historiasanimadas'], 'Biografias': ['biografia', 'historiasreais'],
  'Ciência do dia a dia': ['ciencia', 'curiosidades'], 'Origem das coisas': ['origemdascoisas', 'curiosidades'], 'Lugares e culturas': ['culturas', 'curiosidades'],
  'Corpo humano': ['corpohumano', 'anatomia', 'saude'], 'Doenças e sintomas': ['saude', 'medicina'], 'Sono e hábitos': ['sono', 'saude'],
  'Gatos': ['gatos', 'comportamentofelino', 'gateiros'], 'Cães': ['cachorros', 'comportamentocanino'], 'Vida selvagem': ['vidaselvagem', 'animais'], 'Aves e outros': ['animais', 'natureza'],
  'Situações do cotidiano': ['humor', 'cotidiano'], 'Absurdo': ['humor'], 'Casos sem solução': ['casosreais', 'misterio'], 'Inexplicável': ['misterio', 'lendas'], 'Segredos históricos': ['historia', 'misterio'],
  'Perguntas e respostas': ['quiz', 'conhecimentosgerais'], 'Desafio visual': ['desafiovisual', 'ilusaodeotica'], 'Enigmas': ['enigma', 'logica'], 'Amor e casal': ['relacionamento', 'casal'], 'Términos': ['relacionamento', 'recomecos'], 'Família e amizade': ['familia', 'amizade'],
  'Aplicativos e redes': ['redessociais', 'tecnologia'], 'Inteligência artificial': ['inteligenciaartificial', 'tecnologia'], 'Segurança digital': ['segurancadigital', 'golpes'],
};
export const vocabularioDe = (id, sub) => { const n = NICHOS[id]; return n ? [n.nome, n.geral, ...Object.keys(n.sub), sub ? n.sub[sub] : '', ...(ETIQUETAS[sub] || [])].join(' ') : ''; };
/** Palavra que pertence ao vocabulário de algum nicho (serve como assunto, não é ruído). */
export const ehTermoDeNicho = (w) => raizes(normalizar(w)).some((x) => INDICE.has(x));

const INDICE = (() => {
  const idx = new Map();
  const por = (lista, nicho, sub, peso) => { for (const w of palavras(lista)) { if (!idx.has(w)) idx.set(w, []); idx.get(w).push({ nicho, sub, peso }); } };
  for (const [id, n] of Object.entries(NICHOS)) { for (const [s, l] of Object.entries(n.sub)) por(l, id, s, 1.3); por(n.geral, id, null, 1); }
  return idx;
})();
function raizes(w) { return [w, w.replace(/s$/, ''), w.replace(/oes$/, 'ao'), w.replace(/(ado|ada|ando|ou|a|am|ar)$/, 'ar')]; }

/** @param sinaisVisuais lista opcional {nicho, peso, evidencia} vinda da análise de imagem */
export function reconhecerNicho(texto, sinaisVisuais = []) {
  const lista = palavras(texto);
  const placar = {};
  const item = (n) => (placar[n] ??= { nicho: n, pontos: 0, evidencias: new Map(), sub: {} });
  for (const w of lista) {
    const r = raizes(w).find((x) => INDICE.has(x));
    if (!r) continue;
    const votos = INDICE.get(r);
    for (const v of votos) {
      const it = item(v.nicho), vezes = (it.evidencias.get(w) || 0) + 1;
      const p = (v.peso / Math.sqrt(new Set(votos.map((x) => x.nicho)).size)) / Math.sqrt(vezes);
      it.evidencias.set(w, vezes); it.pontos += p;
      if (v.sub) it.sub[v.sub] = (it.sub[v.sub] || 0) + p;
    }
  }
  if (/\?/.test(texto) && /\b(alternativa|letra [abcd]|valendo|segundos para)\b/.test(normalizar(texto))) { const q = item('quiz'); q.pontos += 2.5; q.evidencias.set('formato de pergunta com alternativas', 1); }
  for (const s of sinaisVisuais) if (NICHOS[s.nicho]) { const it = item(s.nicho); it.pontos += s.peso; it.evidencias.set(s.evidencia, 1); }
  const ordem = Object.values(placar).sort((a, b) => b.pontos - a.pontos);
  const total = ordem.reduce((s, o) => s + o.pontos, 0);
  const [a, b] = ordem;
  if (!a || a.pontos < 1.8) return { id: null, nome: 'Não identificado', confianca: 'insuficiente', ranking: [], motivo: 'O texto tem poucas palavras ligadas a um nicho. Escolha o nicho manualmente ou complete a transcrição.' };
  const parte = a.pontos / total, folga = b ? a.pontos / b.pontos : 9;
  const confianca = a.pontos > 5 && folga > 1.6 ? 'alta' : folga > 1.2 && a.pontos > 3 ? 'média' : 'baixa';
  const sub = Object.entries(a.sub).sort((x, y) => y[1] - x[1])[0]?.[0] || null;
  return {
    id: a.nicho, nome: NICHOS[a.nicho].nome, sub, publico: NICHOS[a.nicho].publico, confianca, parte: Math.round(parte * 100),
    ranking: ordem.slice(0, 3).map((o) => ({ id: o.nicho, nome: NICHOS[o.nicho].nome, parte: Math.round((o.pontos / total) * 100), evidencias: [...o.evidencias].sort((x, y) => y[1] - x[1]).slice(0, 6).map(([w]) => w) })),
  };
}
