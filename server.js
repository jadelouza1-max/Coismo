// Servidor opcional: entrega o estúdio e oferece FFmpeg para quem roda no computador.
import http from "node:http";
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(root, "public");
const uploadDir = path.join(root, "uploads");
const outputDir = path.join(root, "exports");
fs.mkdirSync(uploadDir, { recursive: true });
fs.mkdirSync(outputDir, { recursive: true });

const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".svg": "image/svg+xml",
  ".mjs": "text/javascript; charset=utf-8",
  ".wasm": "application/wasm",
  ".gif": "image/gif",
  ".m4a": "audio/mp4",
  ".glb": "model/gltf-binary",
  ".md": "text/plain; charset=utf-8"
};

function send(res, status, body, type = "application/json") {
  res.writeHead(status, { "Content-Type": type, "Cache-Control": "no-store" });
  res.end(body);
}

function parseJson(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", chunk => {
      body += chunk;
      if (body.length > 20 * 1024 * 1024) reject(new Error("Requisição muito grande"));
    });
    req.on("end", () => {
      try { resolve(JSON.parse(body || "{}")); } catch { reject(new Error("JSON inválido")); }
    });
  });
}

function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args);
    let stderr = "";
    child.stderr.on("data", chunk => { stderr += chunk; });
    child.on("error", reject);
    child.on("close", code => code === 0 ? resolve() : reject(new Error(stderr || `FFmpeg saiu com código ${code}`)));
  });
}

const dentro = (pasta, arquivo) => arquivo === pasta || arquivo.startsWith(pasta + path.sep);
let temFfmpeg;
const ffmpegExiste = () => (temFfmpeg ??= run("ffmpeg", ["-version"]).then(() => true, () => false));

async function serveStatic(req, res) {
  const url = new URL(req.url, "http://localhost");
  let relative;
  try { relative = decodeURIComponent(url.pathname); } catch { return send(res, 400, "Endereço inválido", "text/plain"); }
  if (relative === "/" || relative === "") relative = "/index.html";
  const filePath = path.resolve(publicDir + relative);
  if (!dentro(publicDir, filePath)) return send(res, 403, "Acesso negado", "text/plain");
  try {
    const stat = await fsp.stat(filePath);
    if (stat.isDirectory()) throw new Error("Pasta");
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { "Content-Type": mime[ext] || "application/octet-stream", "Cache-Control": "no-cache" });
    fs.createReadStream(filePath).pipe(res);
  } catch {
    send(res, 404, "Arquivo não encontrado", "text/plain");
  }
}

async function handleApi(req, res, url) {
  if (req.method === "GET" && url.pathname === "/api/status") {
    return send(res, 200, JSON.stringify({ ok: true, name: "Coismo Studio", ffmpeg: await ffmpegExiste() }));
  }

  if (req.method === "POST" && url.pathname === "/api/upload") {
    const chunks = [];
    let size = 0;
    await new Promise((resolve, reject) => {
      req.on("data", chunk => {
        size += chunk.length;
        if (size > 300 * 1024 * 1024) {
          chunks.length = 0;
          req.pause();
          reject(new Error("Arquivo maior que 300 MB"));
        } else chunks.push(chunk);
      });
      req.on("end", resolve);
      req.on("error", reject);
    }).catch(error => send(res, 413, JSON.stringify({ error: error.message })));

    if (res.writableEnded) return;
    const id = crypto.randomBytes(8).toString("hex");
    const name = url.searchParams.get("name") || "arquivo";
    const safeName = path.basename(name).replace(/[^\w.-]/g, "_");
    const filePath = path.join(uploadDir, `${id}-${safeName}`);
    await fsp.writeFile(filePath, Buffer.concat(chunks));
    return send(res, 200, JSON.stringify({ id, name: safeName, path: filePath, size }));
  }

  if (req.method === "POST" && url.pathname === "/api/ffmpeg/process") {
    try {
      const data = await parseJson(req);
      const source = path.resolve(String(data.path || ""));
      if (!dentro(uploadDir, source)) throw new Error("Arquivo de origem inválido");
      await fsp.access(source);
      const id = crypto.randomBytes(6).toString("hex");
      const extension = data.action === "audio" ? "m4a" : data.format === "webm" ? "webm" : "mp4";
      const output = path.join(outputDir, `${id}.${extension}`);
      const args = ["-y", "-i", source];
      if (data.action === "gif") {
        const gif = path.join(outputDir, `${id}.gif`);
        await run("ffmpeg", ["-y", "-i", source, "-vf", "fps=12,scale=720:-1:flags=lanczos", "-loop", "0", gif]);
        return send(res, 200, JSON.stringify({ url: `/exports/${path.basename(gif)}` }));
      }
      if (data.action === "audio") {
        args.push("-vn", "-c:a", "aac", "-b:a", "192k");
      } else if (data.action === "thumbnail") {
        const image = path.join(outputDir, `${id}.jpg`);
        await run("ffmpeg", ["-y", "-i", source, "-frames:v", "1", "-q:v", "2", image]);
        return send(res, 200, JSON.stringify({ url: `/exports/${path.basename(image)}` }));
      } else {
        const start = Number(data.start) >= 0 ? Number(data.start) : 0;
        const end = Number(data.end) > start ? Number(data.end) : null;
        args.push("-ss", String(start));
        if (end) args.push("-t", String(end - start));
        args.push("-c:v", "libx264", "-preset", "fast", "-crf", "23", "-pix_fmt", "yuv420p", "-c:a", "aac", "-movflags", "+faststart");
      }
      args.push(output);
      await run("ffmpeg", args);
      return send(res, 200, JSON.stringify({ url: `/exports/${path.basename(output)}` }));
    } catch (error) {
      return send(res, 400, JSON.stringify({ error: error.message }));
    }
  }

  send(res, 404, JSON.stringify({ error: "Rota não encontrada" }));
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname.startsWith("/api/")) return handleApi(req, res, url);
  if (url.pathname.startsWith("/exports/")) {
    const filePath = path.join(outputDir, path.basename(url.pathname));
    try {
      const stat = await fsp.stat(filePath);
      res.writeHead(200, {
        "Content-Type": mime[path.extname(filePath)] || "application/octet-stream",
        "Content-Length": stat.size
      });
      fs.createReadStream(filePath).pipe(res);
    } catch { send(res, 404, "Arquivo não encontrado", "text/plain"); }
    return;
  }
  serveStatic(req, res);
});

const port = Number(process.env.PORT) || 3000;
// Por padrão só este computador acessa. Para abrir no iPad pela mesma rede: HOST=0.0.0.0 npm start
server.listen(port, process.env.HOST || "127.0.0.1", () => {
  console.log(`Coismo Studio disponível em http://localhost:${port}`);
});
