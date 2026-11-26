// Cria contas SÓ PARA TESTE em data-dev/ (nunca use em produção).
// Uso: node scripts/dados-de-teste.js
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { openDatabase, newId, now } from '../src/db.js';
import { createUser } from '../src/auth.js';
import { emptyProject } from '../src/projects.js';

const dir = path.join(import.meta.dirname, '..', 'data-dev');
const db = openDatabase(dir);
const pass = () => 'teste-' + crypto.randomBytes(6).toString('hex');
const accounts = [];
for (const [email, role, title] of [['admin@teste.local', 'admin'], ['cliente1@teste.local', 'client', 'Loja Teste 1'], ['cliente2@teste.local', 'client', 'Loja Teste 2']]) {
  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) continue;
  const password = pass();
  const u = createUser(db, { email, role, password, name: role === 'admin' ? 'Mary (teste)' : title });
  if (title) db.prepare('INSERT INTO projects (id, title, client_id, sample, data, created_at) VALUES (?, ?, ?, 0, ?, ?)').run(newId(), title, u.id, JSON.stringify(emptyProject(title, [0])), now());
  accounts.push(`${email}  ${password}`);
}
if (accounts.length) fs.appendFileSync(path.join(dir, 'CONTAS-DE-TESTE.txt'), accounts.join('\n') + '\n');
console.log('Contas de teste em data-dev/CONTAS-DE-TESTE.txt');
