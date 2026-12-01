// Limpeza única (aprovada pela fundadora em 01/12/2026): apaga as contas de TESTE que vieram do computador
// para o site no ar, com os projetos de teste delas. Só estes e-mails exatos; a conta da Mary e o resto ficam.
// Antes de apagar, guarda uma cópia do banco em <dados>/backups/antes-limpeza-teste-<data>.db.
import fs from 'node:fs';
import path from 'node:path';

export const EMAILS_TESTE = ['admin@teste.local', 'cliente1@teste.local', 'cliente2@teste.local', 'sobrinho1@criancas.ma-ry.local', 'sobrinha2@criancas.ma-ry.local'];

export function limparContasTeste(db, dataDir, log = console.log) {
  const q = EMAILS_TESTE.map(() => '?').join(',');
  const ids = db.prepare(`SELECT id FROM users WHERE email IN (${q})`).all(...EMAILS_TESTE).map(r => r.id);
  if (!ids.length) return 0;
  // nunca apaga se sobrar sem nenhuma administradora de verdade
  const outrasAdmins = db.prepare(`SELECT COUNT(*) n FROM users WHERE role = 'admin' AND id NOT IN (${ids.map(() => '?').join(',')})`).get(...ids).n;
  if (!outrasAdmins) { log('LIMPEZA: não apaguei as contas de teste porque não há outra administradora.'); return 0; }

  fs.mkdirSync(path.join(dataDir, 'backups'), { recursive: true });
  const copia = path.join(dataDir, 'backups', 'antes-limpeza-teste-' + new Date().toISOString().replace(/[:.]/g, '-') + '.db');
  db.prepare('VACUUM INTO ?').run(copia);

  const tabelas = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map(r => r.name);
  const fks = t => db.prepare(`PRAGMA foreign_key_list("${t}")`).all();
  const lista = arr => arr.map(() => '?').join(',');
  db.exec('BEGIN IMMEDIATE');
  try {
    const projetos = db.prepare(`SELECT id FROM projects WHERE sample = 0 AND client_id IN (${lista(ids)})`).all(...ids).map(r => r.id);
    if (projetos.length) {
      for (const t of tabelas) for (const fk of fks(t)) if (fk.table === 'projects') db.prepare(`DELETE FROM "${t}" WHERE "${fk.from}" IN (${lista(projetos)})`).run(...projetos);
      db.prepare(`DELETE FROM projects WHERE id IN (${lista(projetos)})`).run(...projetos);
    }
    // o que aponta para as contas sem apagar junto (NO ACTION) sai antes; o resto vai em cascata
    for (const t of tabelas) for (const fk of fks(t)) if (fk.table === 'users' && !['CASCADE', 'SET NULL'].includes(fk.on_delete)) db.prepare(`DELETE FROM "${t}" WHERE "${fk.from}" IN (${lista(ids)})`).run(...ids);
    db.prepare(`DELETE FROM users WHERE id IN (${lista(ids)})`).run(...ids);
    const problemas = db.prepare('PRAGMA foreign_key_check').all();
    if (problemas.length) throw new Error('referências quebradas: ' + JSON.stringify(problemas.slice(0, 3)));
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); log('LIMPEZA: nada foi apagado (' + e.message + ').'); return 0; }
  log(`LIMPEZA: ${ids.length} contas de teste apagadas. Cópia do banco antes da limpeza: ${copia}`);
  return ids.length;
}
