// Cópia consistente do banco (ma-ry.db) mesmo com o site no ar.
// Usa "VACUUM INTO": o SQLite gera um arquivo novo e completo, já incluindo o que está no -wal.
// Não altera o banco original. Depois confere a cópia com "PRAGMA integrity_check".
//
// Uso:  node scripts/backup-db.js <arquivo-de-destino.db>
//       (lê o banco da pasta DATA_DIR; padrão "data")
// Exemplos:
//   produção (dentro do contêiner):  node scripts/backup-db.js /data/backups/auto/ma-ry-20261125-0300.db
//   Windows (dados de teste):        $env:DATA_DIR="data-dev"; node scripts/backup-db.js C:\temp\ma-ry.db
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const dataDir = path.resolve(root, process.env.DATA_DIR || 'data');
const origem = path.join(dataDir, 'ma-ry.db');
const destino = process.argv[2] && path.resolve(process.argv[2]);

if (!destino) { console.error('Informe o arquivo de destino. Ex.: node scripts/backup-db.js /data/backups/auto/ma-ry.db'); process.exit(1); }
if (!fs.existsSync(origem)) { console.error('Banco não encontrado em ' + origem); process.exit(1); }
if (fs.existsSync(destino)) { console.error('O destino já existe (não sobrescrevo): ' + destino); process.exit(1); }
fs.mkdirSync(path.dirname(destino), { recursive: true });

const db = new DatabaseSync(origem);
try {
  db.exec('PRAGMA busy_timeout = 10000');
  db.prepare('VACUUM INTO ?').run(destino);
} finally { db.close(); }

const copia = new DatabaseSync(destino, { readOnly: true });
const resultado = copia.prepare('PRAGMA integrity_check').get();
copia.close();
const ok = resultado && Object.values(resultado)[0] === 'ok';
if (!ok) { console.error('A cópia não passou na verificação de integridade:', resultado); process.exit(2); }
console.log(`Backup do banco pronto: ${destino} (${(fs.statSync(destino).size / 1024).toFixed(0)} KB, integridade ok)`);
