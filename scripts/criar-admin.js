// Cria (ou redefine a senha de) a conta administrativa da MA RY.
// Uso: npm run criar-admin -- seu@email.com
import path from 'node:path';
import readline from 'node:readline';
import { openDatabase } from '../src/db.js';
import { createUser, hashPassword, checkPasswordRules, normalizeEmail, validEmail, createInvite } from '../src/auth.js';

const email = normalizeEmail(process.argv[2]);
const byInvite = process.argv.includes('--convite');
if (!validEmail(email)) { console.error('Informe o e-mail: npm run criar-admin -- seu@email.com'); process.exit(1); }

async function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  const write = rl._writeToOutput?.bind(rl);
  rl._writeToOutput = s => (s.startsWith(question) ? write(s) : write('*'));
  const answer = await new Promise(r => rl.question(question, r));
  rl.close(); process.stdout.write('\n');
  return answer;
}

if (byInvite) {
  // Cria (ou reaproveita) a conta da administração e gera um link para ela mesma criar a senha.
  const db = openDatabase(path.resolve(import.meta.dirname, '..', process.env.DATA_DIR || 'data'));
  let user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user) user = createUser(db, { email, name: 'Mary', role: 'admin' });
  else db.prepare("UPDATE users SET role = 'admin' WHERE id = ?").run(user.id);
  const token = createInvite(db, user.id);
  const base = process.env.BASE_URL || 'http://localhost:' + (process.env.PORT || 3000);
  console.log('Abra este link para criar a sua senha (vale 7 dias, uso único):');
  console.log(base + '/convite/' + token);
  process.exit(0);
}
const password = process.env.ADMIN_PASSWORD || await ask('Senha (mínimo 10 caracteres): ');
try { checkPasswordRules(password); } catch (e) { console.error(e.message); process.exit(1); }
if (!process.env.ADMIN_PASSWORD && password !== await ask('Repita a senha: ')) { console.error('As senhas não são iguais.'); process.exit(1); }

const db = openDatabase(path.resolve(import.meta.dirname, '..', process.env.DATA_DIR || 'data'));
const existing = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
if (existing) {
  db.prepare("UPDATE users SET password_hash = ?, role = 'admin' WHERE id = ?").run(hashPassword(password), existing.id);
  db.prepare('DELETE FROM sessions WHERE user_id = ?').run(existing.id);
  console.log('Senha da administração atualizada para', email);
} else {
  createUser(db, { email, name: 'Mary', role: 'admin', password });
  console.log('Conta administrativa criada para', email);
}
