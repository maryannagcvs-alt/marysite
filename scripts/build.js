// Gera a versão de produção dos scripts e estilos: public/ → dist/ (mesmos caminhos, minificados).
// Não junta arquivos nem muda a ordem de carregamento; só tira comentários e espaços.
// Avisos de licença (/*! ... */ e @license) são preservados. Sem source maps.
// Uso: npm run build  (o servidor só usa dist/ quando NODE_ENV=production)
import fs from 'node:fs';
import path from 'node:path';
import { transform } from 'esbuild';

const root = path.resolve(import.meta.dirname, '..');
const src = path.join(root, 'public'), out = path.join(root, 'dist');
fs.rmSync(out, { recursive: true, force: true });
let antes = 0, depois = 0, n = 0;
for (const rel of fs.readdirSync(src, { recursive: true })) {
  const ext = path.extname(rel).toLowerCase();
  if (ext !== '.js' && ext !== '.css') continue;
  const code = fs.readFileSync(path.join(src, rel), 'utf8');
  const r = await transform(code, { loader: ext.slice(1), minify: true, legalComments: 'inline', charset: 'utf8', target: ext === '.js' ? 'es2020' : undefined });
  fs.mkdirSync(path.dirname(path.join(out, rel)), { recursive: true });
  fs.writeFileSync(path.join(out, rel), r.code);
  antes += Buffer.byteLength(code); depois += Buffer.byteLength(r.code); n++;
}
console.log(`${n} arquivos: ${(antes / 1024).toFixed(0)} KB → ${(depois / 1024).toFixed(0)} KB (${Math.round(100 - depois / antes * 100)}% menor)`);
