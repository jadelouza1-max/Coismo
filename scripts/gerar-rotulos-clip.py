"""Pré-calcula os vetores de texto do CLIP, para o iPad só precisar baixar a metade visual do modelo.
Uso: python scripts/gerar-rotulos-clip.py <pasta com tokenizer.json e onnx/text_model_quantized.onnx>
Dependências: numpy, onnxruntime, "tokenizers<1" (todas gratuitas)."""
import base64, json, sys
from pathlib import Path
import numpy as np, onnxruntime as ort
from tokenizers import Tokenizer

GRUPOS = {
  "estilo": {"modelo": "{}", "itens": [
    ["Animação 2D plana (motion design)", "flat 2d vector motion graphics illustration"], ["Desenho animado 2D", "a 2d cartoon drawing with outlines"],
    ["Animação 3D", "a 3d rendered animation, pixar style"], ["Filmagem real", "a real photograph taken with a camera"], ["Pintura ou aquarela", "a digital painting with brush strokes"],
    ["Anime", "an anime drawing"], ["Stop motion ou massinha", "a claymation stop motion scene"], ["Colagem", "a paper collage artwork"], ["Pixel art", "pixel art game graphics"], ["Tela de aplicativo ou texto", "a screenshot of an app interface with text"]]},
  "assunto": {"modelo": "a picture of {}", "itens": [
    ["gato", "a cat", "animais"], ["cachorro", "a dog", "animais"], ["animal selvagem", "a wild animal", "animais"], ["dinheiro ou moedas", "money and coins", "financas"], ["etiqueta de preço", "a price tag", "financas"], ["carrinho de compras", "a shopping cart", "financas"],
    ["cérebro", "a human brain", "psicologia"], ["olho", "a big eye", None], ["casal", "a romantic couple", "relacionamentos"], ["órgão do corpo", "a human body organ, medical", "medicina"], ["celular", "a smartphone", "tecnologia"], ["casa abandonada", "a dark abandoned place", "misterios"],
    ["pessoa", "a person", None], ["criança", "a child", None], ["grupo de pessoas", "a group of people", None], ["comida", "food", None], ["cidade", "a city", None], ["natureza", "a nature landscape", None], ["livro ou documento", "an old book or document", "historias"], ["formas abstratas", "abstract geometric shapes", None], ["copo", "a cup or a glass", None]]},
  "clima": {"modelo": "{}", "itens": [
    ["sombrio", "a dark and ominous scene"], ["alegre", "a cheerful colorful scene"], ["calmo", "a calm peaceful scene"], ["tenso", "a tense dramatic scene"], ["divertido", "a funny silly scene"], ["melancólico", "a sad melancholic scene"], ["misterioso", "a mysterious enigmatic scene"]]},
}
raiz = Path(sys.argv[1])
tok = Tokenizer.from_file(str(raiz / "tokenizer.json"))
ses = ort.InferenceSession(str(raiz / "onnx/text_model_quantized.onnx"))
saida = {}
for g, d in GRUPOS.items():
    itens = []
    for pt, en, *nicho in d["itens"]:
        ids = np.array([tok.encode(d["modelo"].format(en)).ids], dtype=np.int64)
        ent = {i.name: ids if i.name == "input_ids" else np.ones_like(ids) for i in ses.get_inputs()}
        v = ses.run(["text_embeds"], ent)[0][0]; v = v / np.linalg.norm(v)
        itens.append({"nome": pt, "nicho": nicho[0] if nicho else None, "v": base64.b64encode((v * 32767 / np.abs(v).max()).astype("<i2").tobytes()).decode()})
    saida[g] = itens
destino = Path(__file__).parent.parent / "video-analyzer" / "rotulos-clip.json"
destino.write_text(json.dumps(saida, ensure_ascii=False)); print(destino, destino.stat().st_size)
