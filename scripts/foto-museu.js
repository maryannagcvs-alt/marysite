// Põe uma foto num objeto do Museu da Internet Antiga.
// Uso: npm run foto-museu -- <caminho-da-imagem> <id-do-objeto> ["legenda"]
// Ex.:  npm run foto-museu -- "C:\Users\dell\Downloads\telefone.jpg" telefone-disco "Meu telefone de disco rosa"
// Os ids dos objetos estão em public/assets/apps/museu.js (ex.: telefone-disco, modem, disquete, cd-gravado).
import fs from 'node:fs';
import path from 'node:path';
import { openDatabase, newId, now } from '../src/db.js';
import { saveUpload, IMAGES, MB } from '../src/storage.js';

const [arquivo, objeto, legenda = ''] = process.argv.slice(2);
if (!arquivo || !objeto) { console.error('Uso: npm run foto-museu -- <imagem> <id-do-objeto> ["legenda"]'); process.exit(1); }
const ids = new Set([...fs.readFileSync(new URL('../public/assets/apps/museu.js', import.meta.url), 'utf8').matchAll(/\{ id: '([a-z0-9-]+)', ico:/g)].map(m => m[1]));
if (!ids.has(objeto)) { console.error(`Objeto "${objeto}" não existe no museu. Alguns ids: ${[...ids].slice(0, 12).join(', ')}…`); process.exit(1); }
const dataDir = path.resolve(process.env.DATA_DIR || 'data');
const db = openDatabase(dataDir);
const up = saveUpload(db, dataDir, { kind: 'gallery', owner: null, file: { name: path.basename(arquivo), data: fs.readFileSync(arquivo) }, allowed: IMAGES, maxBytes: 10 * MB });
db.prepare('INSERT INTO gallery (id, album, project, caption, upload_id, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(newId(), 'Museu', objeto, legenda, up.id, now());
console.log(`Foto adicionada ao objeto "${objeto}" do museu.`);
