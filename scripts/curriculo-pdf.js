// Gera public/assets/curriculo/curriculo-ma-ry.pdf a partir de src/curriculo.js (usa o Chrome ou o Edge deste computador).
// Uso: npm run curriculo
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createApp } from '../server.js';

const navegador = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(f => f && fs.existsSync(f));
if (!navegador) throw new Error('Chrome ou Edge não encontrado. Informe o caminho na variável CHROME.');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mary-cv-'));
const { server, db } = createApp({ dataDir: path.join(tmp, 'dados') });
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${server.address().port}/curriculo`, saida = path.resolve(import.meta.dirname, '../public/assets/curriculo');
const chrome = (...a) => promisify(execFile)(navegador, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--user-data-dir=' + path.join(tmp, 'chrome'), '--virtual-time-budget=8000', ...a], { timeout: 60000 });
try {
  await chrome('--no-pdf-header-footer', '--print-to-pdf=' + path.join(tmp, 'cv.pdf'), base + '?imprimir=1');
  await chrome('--window-size=1200,630', '--screenshot=' + path.join(tmp, 'previa.jpg'), base);
  // só troca os arquivos do site se o Chrome gerou os dois agora (senão ficaria o PDF antigo sem ninguém perceber)
  for (const [de, para] of [['cv.pdf', 'curriculo-ma-ry.pdf'], ['previa.jpg', 'previa.jpg']]) fs.copyFileSync(path.join(tmp, de), path.join(saida, para));
  console.log('PDF:', (fs.statSync(path.join(saida, 'curriculo-ma-ry.pdf')).size / 1024).toFixed(0), 'KB');
} finally {
  server.closeAllConnections?.(); server.close(); db.close();
  try { fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch {}
}
process.exit(0);
