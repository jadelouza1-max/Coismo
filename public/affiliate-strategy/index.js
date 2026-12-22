// Afiliados: só sugere quando há encaixe real. Nunca inventa produto, preço ou disponibilidade.
import { palavras, normalizar } from '../audience-intelligence/texto.js';
// O que PROCURAR na vitrine quando ela ainda não tem item cadastrado. São categorias, não produtos.
const PROCURAR = [
  { se: /\b(gato|gata|felino)\b/, categoria: 'Pet', tipo: 'brinquedo de caça ou enriquecimento ambiental para gatos', nome: 'O emprego do gato', relacao: 'Mostre como a opção que ocupa o instinto descrito no vídeo, sem prometer que o comportamento acaba.' },
  { se: /\b(cachorro|cao|cadela)\b/, categoria: 'Pet', tipo: 'brinquedo recheável ou tapete de farejar', nome: 'Hora extra do cachorro', relacao: 'Ligue ao gasto de energia mental citado no vídeo.' },
  { se: /\b(preco|desconto|promocao|economizar|gastar|salario|divida)\b/, categoria: 'Papelaria e organização', tipo: 'planner financeiro ou caderno de gastos', nome: 'O caderno que faz a conta antes', relacao: 'Apresente como lugar para anotar o preço real antes de comprar. É ironia boa: fale dela.' },
  { se: /\b(cerebro|mente|habito|decis\w+|psicolog\w+)\b/, categoria: 'Livros', tipo: 'livro de psicologia ou economia comportamental que você tenha lido', nome: 'De onde saiu essa ideia', relacao: 'Cite o trecho que inspirou o roteiro. Só recomende se conhecer o livro.' },
  { se: /\b(sono|dormir|insonia)\b/, categoria: 'Casa', tipo: 'máscara de dormir ou luminária de luz quente', nome: 'Desligar de verdade', relacao: 'Mostre como conforto, nunca como tratamento.' },
  { se: /\b(quiz|enigma|charada|adivinhe)\b/, categoria: 'Jogos', tipo: 'jogo de cartas de enigmas ou lógica', nome: 'Para continuar a briga em casa', relacao: 'Convide quem errou a pedir revanche fora da tela.' },
  { se: /\b(cafe|cozinha|receita)\b/, categoria: 'Cozinha', tipo: 'utensílio que aparece no vídeo', nome: 'O que estava na cena', relacao: 'Mostre o objeto em uso, dentro da história.' },
  { se: /\b(celular|tela|senha|bateria)\b/, categoria: 'Eletrônicos', tipo: 'película de privacidade ou suporte de celular', nome: 'Ninguém lê por cima do ombro', relacao: 'Ligue ao risco ou hábito explicado no vídeo.' },
];
export function sugerirAfiliados(texto, vitrine = []) {
  const t = normalizar(texto), conj = new Set(palavras(texto).filter((w) => w.length > 3));
  const daVitrine = vitrine.map((v) => {
    const casa = [...new Set(palavras(`${v.nome} ${v.termos || ''} ${v.categoria || ''}`))].filter((w) => w.length > 3 && (conj.has(w) || conj.has(w.replace(/s$/, '')) || conj.has(`${w}s`)));
    return { item: v, casa };
  }).filter((x) => x.casa.length).sort((a, b) => b.casa.length - a.casa.length).slice(0, 3);
  return { daVitrine, procurar: PROCURAR.filter((p) => p.se.test(t)).slice(0, 2).map(({ se, ...r }) => r) };
}
export const AVISO_PUBLI = 'Link de afiliado é publicidade: sinalize no próprio post (por exemplo, "contém link de afiliado") e ative a marcação de conteúdo comercial da plataforma.';
