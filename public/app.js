const $ = (selector, scope = document) => scope.querySelector(selector);
const container = $("#viewContainer");
const pageTitle = $("#pageTitle");
let activeView = "home";
let recent = JSON.parse(localStorage.getItem("coismo-recent") || "[]");
let animationFrame = null;

const tools = [
  { id: "video", symbol: "▶", title: "Editor de vídeo", text: "Cortar, converter e criar miniaturas" },
  { id: "animation", symbol: "◇", title: "Animações", text: "Mover texto e formas em segundos" },
  { id: "voice", symbol: "◉", title: "Narração", text: "Transformar texto em voz" },
  { id: "cover", symbol: "▧", title: "Criador de capas", text: "Post, miniatura e banner" },
  { id: "site", symbol: "⌑", title: "Gerador de site", text: "Montar uma página responsiva" }
];

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  }[char]));
}

function toast(message) {
  const el = $("#toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(el._timer);
  el._timer = setTimeout(() => el.classList.remove("show"), 2600);
}

function addRecent(title, type) {
  recent.unshift({ title, type, date: new Date().toLocaleDateString("pt-BR") });
  recent = recent.slice(0, 6);
  localStorage.setItem("coismo-recent", JSON.stringify(recent));
}

function renderHome() {
  pageTitle.textContent = "Criar algo novo";
  container.innerHTML = `
    <div class="hero-grid">
      <article class="hero-card">
        <div class="hero-copy">
          <p class="eyebrow">COMECE AGORA</p>
          <h2>Da ideia ao conteúdo.</h2>
          <p>Vídeos, animações, voz, capas e páginas em um só lugar.</p>
          <button class="primary-button" data-open="video">Criar projeto</button>
        </div>
      </article>
      <aside class="quick-panel panel">
        <div class="panel-heading"><h3>Recente</h3><button class="secondary-button" data-open="home">Ver tudo</button></div>
        <div class="recent-list">${recent.length ? recent.map(item =>
          `<div class="recent-item"><strong>${escapeHtml(item.title)}</strong><br><small>${escapeHtml(item.type)} · ${escapeHtml(item.date)}</small></div>`
        ).join("") : `<div class="recent-empty">Nenhum projeto ainda.<br>Escolha uma ferramenta abaixo.</div>`}</div>
      </aside>
    </div>
    <div class="section-title"><h2>Tudo o que você precisa</h2></div>
    <div class="tool-grid">
      ${tools.slice(0, 4).map(tool => `
        <button class="tool-card" data-open="${tool.id}">
          <span class="tool-symbol">${tool.symbol}</span>
          <h3>${tool.title}</h3>
          <p>${tool.text}</p>
        </button>`).join("")}
    </div>`;
}

function renderVideo() {
  pageTitle.textContent = "Editor de vídeo";
  container.innerHTML = `
    <div class="workspace">
      <aside class="panel controls">
        <div class="control">
          <label>Arquivo de vídeo</label>
          <input type="file" id="videoFile" accept="video/*,audio/*">
        </div>
        <div class="control"><label>Início (segundos)</label><input id="startTime" type="number" min="0" value="0"></div>
        <div class="control"><label>Fim (segundos)</label><input id="endTime" type="number" min="0" value="10"></div>
        <div class="control">
          <label>Ação</label>
          <select id="videoAction">
            <option value="cut">Cortar vídeo MP4</option>
            <option value="audio">Extrair áudio</option>
            <option value="thumbnail">Criar miniatura JPG</option>
            <option value="gif">Criar GIF</option>
          </select>
        </div>
        <button class="primary-button" id="processVideo">Processar arquivo</button>
        <div id="videoOutput"></div>
      </aside>
      <section class="panel">
        <div class="dropzone" id="videoDrop">
          <div><strong>Solte um vídeo aqui</strong><br><span>MP4, MOV, MKV, WEBM ou áudio</span></div>
        </div>
      </section>
    </div>`;

  let uploaded = null;
  const drop = $("#videoDrop");
  const fileInput = $("#videoFile");

  async function useFile(file) {
    if (!file) return;
    drop.innerHTML = `<video class="video-preview" id="videoPreview" controls></video>`;
    const url = URL.createObjectURL(file);
    $("#videoPreview").src = url;
    toast("Enviando arquivo...");
    const response = await fetch(`/api/upload?name=${encodeURIComponent(file.name)}`, {
      method: "POST",
      headers: { "Content-Type": "application/octet-stream" },
      body: file
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    uploaded = data;
    toast("Arquivo pronto");
  }

  fileInput.addEventListener("change", () => useFile(fileInput.files[0]).catch(error => toast(error.message)));
  ["dragenter", "dragover"].forEach(type => drop.addEventListener(type, event => {
    event.preventDefault();
    drop.classList.add("dragging");
  }));
  ["dragleave", "drop"].forEach(type => drop.addEventListener(type, event => {
    event.preventDefault();
    drop.classList.remove("dragging");
  }));
  drop.addEventListener("drop", event => useFile(event.dataTransfer.files[0]).catch(error => toast(error.message)));

  $("#processVideo").addEventListener("click", async () => {
    if (!uploaded) return toast("Selecione um arquivo primeiro");
    const action = $("#videoAction").value;
    $("#processVideo").disabled = true;
    $("#processVideo").textContent = "Processando...";
    try {
      const response = await fetch("/api/ffmpeg/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          path: uploaded.path,
          action,
          start: $("#startTime").value,
          end: $("#endTime").value,
          format: "mp4"
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      $("#videoOutput").innerHTML = `<a class="output-link" href="${data.url}" target="_blank" download>Baixar resultado ↓</a>`;
      addRecent(`Vídeo ${uploaded.name}`, "Vídeo");
      toast("Processamento concluído");
    } catch (error) {
      toast(error.message);
    } finally {
      $("#processVideo").disabled = false;
      $("#processVideo").textContent = "Processar arquivo";
    }
  });
}

function renderAnimation() {
  pageTitle.textContent = "Animador";
  container.innerHTML = `
    <div class="workspace">
      <aside class="panel controls">
        <div class="control"><label>Texto</label><textarea id="animText">COISMO STUDIO</textarea></div>
        <div class="control"><label>Cor de fundo</label><input id="animBg" type="color" value="#ff5f3d"></div>
        <div class="control"><label>Cor do texto</label><input id="animColor" type="color" value="#ffffff"></input></div>
        <div class="control">
          <label>Animação</label>
          <select id="animType"><option value="slide">Entrada lateral</option><option value="zoom">Zoom</option><option value="bounce">Saltar</option></select>
        </div>
        <button class="primary-button" id="downloadAnim">Baixar PNG</button>
      </aside>
      <section class="panel"><div class="canvas-wrap"><canvas id="animCanvas" width="960" height="540"></canvas></div></section>
    </div>`;

  const canvas = $("#animCanvas");
  const ctx = canvas.getContext("2d");
  let frame = 0;
  function draw() {
    const bg = $("#animBg").value;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "rgba(255,255,255,.12)";
    ctx.beginPath();
    ctx.arc(820, 120, 220, 0, Math.PI * 2);
    ctx.fill();
    const text = $("#animText").value;
    ctx.fillStyle = $("#animColor").value;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "800 72px sans-serif";
    const progress = (frame % 180) / 180;
    let x = canvas.width / 2;
    let y = canvas.height / 2;
    let scale = 1;
    if ($("#animType").value === "slide") x = 480 - (1 - progress) * 700;
    if ($("#animType").value === "zoom") scale = 0.25 + progress * 0.75;
    if ($("#animType").value === "bounce") y = 270 - Math.abs(Math.sin(progress * Math.PI * 3)) * 70;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillText(text, 0, 0);
    ctx.restore();
    frame++;
    animationFrame = requestAnimationFrame(draw);
  }
  if (animationFrame) cancelAnimationFrame(animationFrame);
  draw();
  $("#downloadAnim").addEventListener("click", () => {
    const link = document.createElement("a");
    link.download = "coismo-animacao.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
    addRecent("Nova animação", "Animação");
    toast("Imagem criada");
  });
}

function renderVoice() {
  pageTitle.textContent = "Narração";
  container.innerHTML = `
    <div class="panel voice-layout">
      <textarea class="voice-text" id="voiceText" placeholder="Escreva ou cole seu roteiro aqui...">Bem-vindo ao Coismo Studio. Aqui, suas ideias ganham voz, movimento e presença.</textarea>
      <aside class="voice-controls">
        <div class="control"><label>Idioma</label><select id="voiceLang"><option value="pt-BR">Português (Brasil)</option><option value="en-US">English (US)</option><option value="es-ES">Español</option></select></div>
        <div class="control"><label>Velocidade</label><div class="range-row"><input id="voiceRate" type="range" min="0.5" max="1.5" step="0.1" value="1"><span id="rateValue">1.0×</span></div></div>
        <div class="control"><label>Tom</label><div class="range-row"><input id="voicePitch" type="range" min="0.5" max="2" step="0.1" value="1"><span id="pitchValue">1.0</span></div></div>
        <button class="primary-button" id="playVoice">Ouvir narração</button>
        <button class="secondary-button" id="stopVoice">Parar</button>
      </aside>
    </div>`;
  $("#voiceRate").addEventListener("input", () => $("#rateValue").textContent = `${$("#voiceRate").value}×`);
  $("#voicePitch").addEventListener("input", () => $("#pitchValue").textContent = $("#voicePitch").value);
  $("#playVoice").addEventListener("click", () => {
    if (!("speechSynthesis" in window)) return toast("Navegação sem suporte a voz");
    speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance($("#voiceText").value);
    utterance.lang = $("#voiceLang").value;
    utterance.rate = Number($("#voiceRate").value);
    utterance.pitch = Number($("#voicePitch").value);
    utterance.onend = () => addRecent("Nova narração", "Narração");
    speechSynthesis.speak(utterance);
  });
  $("#stopVoice").addEventListener("click", () => speechSynthesis.cancel());
}

function renderCover() {
  pageTitle.textContent = "Criador de capas";
  container.innerHTML = `
    <div class="workspace">
      <aside class="panel controls">
        <div class="control"><label>Título</label><textarea id="coverTitle">CRIE SEM LIMITES</textarea></div>
        <div class="control"><label>Subtítulo</label><input id="coverSubtitle" value="Ideias que ganham vida"></div>
        <div class="control"><label>Formato</label><select id="coverFormat"><option value="youtube">YouTube 1280×720</option><option value="post">Post 1080×1080</option><option value="story">Story 1080×1920</option></select></div>
        <div class="control"><label>Cor principal</label><input id="coverColor" type="color" value="#ff5f3d"></div>
        <div class="control"><label>Cor do texto</label><input id="coverText" type="color" value="#171917"></div>
        <button class="primary-button" id="downloadCover">Baixar capa</button>
      </aside>
      <section class="panel"><div class="canvas-wrap"><canvas id="coverCanvas" width="1280" height="720"></canvas></div></section>
    </div>`;
  const canvas = $("#coverCanvas");
  const ctx = canvas.getContext("2d");
  function draw() {
    const format = $("#coverFormat").value;
    if (format === "post") { canvas.width = 1080; canvas.height = 1080; }
    else if (format === "story") { canvas.width = 1080; canvas.height = 1920; }
    else { canvas.width = 1280; canvas.height = 720; }
    ctx.fillStyle = "#f7f8f3";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = $("#coverColor").value;
    ctx.beginPath();
    ctx.arc(canvas.width * .78, canvas.height * .32, Math.min(canvas.width, canvas.height) * .28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#c9ef62";
    ctx.beginPath();
    ctx.arc(canvas.width * .85, canvas.height * .78, Math.min(canvas.width, canvas.height) * .15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = $("#coverText").value;
    ctx.textBaseline = "top";
    ctx.font = `900 ${Math.round(Math.min(canvas.width, canvas.height) * .09)}px sans-serif`;
    const title = $("#coverTitle").value.toUpperCase();
    const maxWidth = canvas.width * .72;
    let words = title.split(" ");
    let line = "";
    let lines = [];
    words.forEach(word => {
      const test = line + word + " ";
      if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = word + " "; }
      else line = test;
    });
    lines.push(line);
    let y = canvas.height * .26;
    lines.forEach(item => { ctx.fillText(item.trim(), canvas.width * .08, y); y += Math.min(canvas.width, canvas.height) * .105; });
    ctx.font = `700 ${Math.round(Math.min(canvas.width, canvas.height) * .035)}px sans-serif`;
    ctx.fillText($("#coverSubtitle").value, canvas.width * .08, y + 20);
  }
  ["coverTitle", "coverSubtitle", "coverFormat", "coverColor", "coverText"].forEach(id => $(`#${id}`).addEventListener("input", draw));
  draw();
  $("#downloadCover").addEventListener("click", () => {
    const link = document.createElement("a");
    link.download = `coismo-capa-${canvas.width}x${canvas.height}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
    addRecent("Nova capa", "Capa");
    toast("Capa criada");
  });
}

function renderSite() {
  pageTitle.textContent = "Gerador de sites";
  container.innerHTML = `
    <div class="workspace">
      <aside class="panel controls">
        <div class="control"><label>Nome da marca</label><input id="siteBrand" value="Estúdio Norte"></div>
        <div class="control"><label>Título</label><textarea id="siteTitle">Criamos ideias que ficam na memória.</textarea></div>
        <div class="control"><label>Descrição</label><textarea id="siteDescription">Estratégia, design e produção para marcas que querem conversar de verdade.</textarea></div>
        <div class="control"><label>Cor de destaque</label><input id="siteColor" type="color" value="#ff5f3d"></div>
        <button class="primary-button" id="downloadSite">Baixar HTML</button>
      </aside>
      <section class="panel">
        <div class="site-preview" id="sitePreview">
          <nav class="preview-nav"><strong id="previewBrand">Estúdio Norte</strong><div><span>Trabalho</span><span>Sobre</span><span>Contato</span></div></nav>
          <div class="preview-hero" id="previewHero">
            <div><p>ESTÚDIO CRIATIVO</p><h2 id="previewTitle">Criamos ideias que ficam na memória.</h2><p id="previewDescription">Estratégia, design e produção para marcas que querem conversar de verdade.</p><button class="primary-button" id="previewButton">Conhecer projetos</button></div>
          </div>
        </div>
      </section>
    </div>`;
  function update() {
    $("#previewBrand").textContent = $("#siteBrand").value;
    $("#previewTitle").textContent = $("#siteTitle").value;
    $("#previewDescription").textContent = $("#siteDescription").value;
    $("#previewHero").style.setProperty("--preview-bg", hexToSoft($("#siteColor").value));
    $("#previewButton").style.background = $("#siteColor").value;
  }
  ["siteBrand", "siteTitle", "siteDescription", "siteColor"].forEach(id => $(`#${id}`).addEventListener("input", update));
  update();
  $("#downloadSite").addEventListener("click", () => {
    const brand = escapeHtml($("#siteBrand").value);
    const title = escapeHtml($("#siteTitle").value);
    const description = escapeHtml($("#siteDescription").value);
    const color = $("#siteColor").value;
    const html = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${brand}</title><style>body{margin:0;font-family:Arial,sans-serif;background:${hexToSoft(color)};color:#171917}nav{height:70px;padding:0 6%;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #ddd}main{min-height:calc(100vh - 70px);display:flex;align-items:center;padding:8%}h1{max-width:800px;font-size:clamp(48px,8vw,110px);line-height:.92;letter-spacing:-6px;margin:12px 0}p{max-width:580px;font-size:20px;line-height:1.5}a{display:inline-block;margin-top:20px;padding:14px 18px;border-radius:8px;background:${color};color:white;text-decoration:none;font-weight:bold}</style><nav><strong>${brand}</strong><span>Contato</span></nav><main><div><h1>${title}</h1><p>${description}</p><a href="#contato">Começar projeto</a></div></main></html>`;
    const blob = new Blob([html], { type: "text/html" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "coismo-site.html";
    link.click();
    addRecent("Novo site", "Site");
    toast("Site exportado");
  });
}

function hexToSoft(hex) {
  const value = parseInt(hex.slice(1), 16);
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;
  return `rgb(${Math.round(r + (255-r)*.82)}, ${Math.round(g + (255-g)*.82)}, ${Math.round(b + (255-b)*.82)})`;
}

function renderView(view) {
  if (animationFrame) {
    cancelAnimationFrame(animationFrame);
    animationFrame = null;
  }
  activeView = view;
  document.querySelectorAll(".nav-item[data-view]").forEach(item => item.classList.toggle("active", item.dataset.view === view));
  $(".sidebar").classList.remove("open");
  if (view === "home") renderHome();
  if (view === "video") renderVideo();
  if (view === "animation") renderAnimation();
  if (view === "voice") renderVoice();
  if (view === "cover") renderCover();
  if (view === "site") renderSite();
}

document.addEventListener("click", event => {
  const open = event.target.closest("[data-open]");
  if (open) renderView(open.dataset.open);
  const nav = event.target.closest(".nav-item[data-view]");
  if (nav) renderView(nav.dataset.view);
});
$("#mobileMenu").addEventListener("click", () => $(".sidebar").classList.toggle("open"));
$("#themeButton").addEventListener("click", () => {
  document.body.classList.toggle("dark");
  localStorage.setItem("coismo-theme", document.body.classList.contains("dark") ? "dark" : "light");
});
$("#helpButton").addEventListener("click", () => toast("Escolha uma ferramenta e comece criando"));
if (localStorage.getItem("coismo-theme") === "dark") document.body.classList.add("dark");
renderView("home");
