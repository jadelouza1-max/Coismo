// Barra chaves, tokens e e-mails antes de irem para o GitHub.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
const REGRAS = [['token do GitHub', /gh[pousr]_[A-Za-z0-9]{30,}|github_pat_\w{40,}/], ['chave Google', /AIza[\w-]{35}/], ['chave de IA', /sk-[\w-]{24,}/], ['chave AWS', /AKIA[0-9A-Z]{16}/], ['chave privada', /-----BEGIN [A-Z ]*PRIVATE KEY/], ['e-mail', /[\w.+-]+@(?!2x|\d)[\w-]+\.(?:com|net|org|br|me)\b/]];
const arquivos = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { encoding: 'utf8' }).split('\n').filter((f) => /\.(js|mjs|json|md|html|css|py|yml|txt)$/.test(f));
let falhas = 0;
for (const f of arquivos) for (const [nome, re] of REGRAS) { const m = readFileSync(f, 'utf8').match(re); if (m) { falhas++; console.error(`${f}: possível ${nome}`); } }
console.log(falhas ? `${falhas} problema(s).` : `Nenhum segredo em ${arquivos.length} arquivos.`);
process.exitCode = falhas ? 1 : 0;
