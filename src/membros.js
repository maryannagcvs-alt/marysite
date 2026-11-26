// Contas de membro (visitantes cadastrados) do MA RY OS.
// - Migração única: a tabela users passa a aceitar o papel 'membro'. Antes, uma cópia completa do banco vai para
//   <DATA_DIR>/backups/. A cópia da tabela preserva todas as linhas e colunas; se algo der errado, nada muda.
// - Um membro é tratado como VISITANTE em tudo o que já existia (Área do Cliente, Central, APIs antigas):
//   só as rotas novas de membro e de conquistas enxergam a conta.
import fs from 'node:fs';
import path from 'node:path';
import { fail, readBody, sendJson } from './http.js';
import { createUser, createSession, sessionCookie, clearCookie, checkPasswordRules, verifyPassword } from './auth.js';
import { audit } from './db.js';

/** Rotas de API em que a conta de membro é reconhecida. Em todas as outras, membro = visitante. */
export const ROTAS_DE_MEMBRO = new Set(['membro', 'conquistas', 'flogao', 'presentes', 'desafios', 'denunciar', 'caderno', 'pontos']);

export function migrarPapelMembro(db, dataDir) {
  const sql = db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'users'").get()?.sql || '';
  if (!sql || sql.includes("'membro'")) return false;
  const novo = sql.replace("CHECK (role IN ('admin','client'))", "CHECK (role IN ('admin','client','membro'))");
  if (novo === sql) throw new Error('Migração membro: formato inesperado da tabela users; nada foi alterado.');
  const total = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
  if (total > 0) {
    const pasta = path.join(dataDir, 'backups');
    fs.mkdirSync(pasta, { recursive: true });
    // nome curto: no Windows o caminho inteiro (mais o arquivo -journal do SQLite) precisa caber em 260 caracteres
    const destino = path.join(pasta, 'membro-' + Date.now().toString(36) + '.db');
    try { db.exec(`VACUUM INTO '${destino.replace(/'/g, "''")}'`); }
    catch (e) { try { fs.rmSync(destino, { force: true }); } catch {} throw new Error('Migração membro: não foi possível fazer o backup (' + e.message + '); nada foi alterado.'); }
    if (!fs.statSync(destino).size) throw new Error('Migração membro: backup vazio; nada foi alterado.');
  }
  db.exec('PRAGMA foreign_keys = OFF');
  try {
    db.exec('BEGIN');
    db.exec(novo.replace(/CREATE TABLE (IF NOT EXISTS )?"?users"?/, 'CREATE TABLE users_novo'));
    db.exec('INSERT INTO users_novo SELECT * FROM users');
    if (db.prepare('SELECT COUNT(*) AS n FROM users_novo').get().n !== total) throw new Error('Migração membro: contagem diferente.');
    db.exec('DROP TABLE users');
    db.exec('ALTER TABLE users_novo RENAME TO users');
    const erros = db.prepare('PRAGMA foreign_key_check').all();
    if (erros.length) throw new Error('Migração membro: chaves estrangeiras quebradas.');
    db.exec('COMMIT');
  } catch (e) {
    try { db.exec('ROLLBACK'); } catch {}
    throw e;
  } finally {
    db.exec('PRAGMA foreign_keys = ON');
  }
  return true;
}

export function createMembros({ db, dataDir }) {
  // se a migração não puder rodar com segurança, o site segue normal e só o cadastro de membro fica desligado
  let ativo = true;
  try { migrarPapelMembro(db, dataDir); } catch (e) { ativo = false; console.error(e.message); }
  const buckets = new Map();
  const limite = (key, max, ms) => {
    const t = Date.now(), l = (buckets.get(key) || []).filter(x => t - x < ms);
    if (l.length >= max) fail(429, 'Muitas tentativas seguidas. Tente de novo mais tarde.');
    l.push(t); buckets.set(key, l);
  };

  /** Usado no servidor: decide quem é o "usuário" de cada requisição sem mudar nada para admin e cliente. */
  function filtrar(sessao, pathname) {
    if (sessao?.role !== 'membro') return sessao;
    // membro suspenso pela administradora (tabela do módulo social) navega como visitante
    try { if (db.prepare('SELECT bloqueado FROM membros_status WHERE user_id = ?').get(sessao.id)?.bloqueado) return null; } catch {}
    const rota = pathname.startsWith('/api/') ? pathname.slice(5).split('/')[0] : null;
    return rota && ROTAS_DE_MEMBRO.has(rota) ? sessao : null;
  }

  async function handle(ctx, route, id) {
    if (route !== 'membro') return false;
    const { req, res, user, ip, secure } = ctx;
    const ok = d => sendJson(res, 200, d);
    if (id === 'eu' && req.method === 'GET') {
      if (!user) return ok({ conta: null });
      return ok({ conta: { nome: user.name, email: user.role === 'membro' ? user.email : undefined, papel: user.role } });
    }
    if (id === 'cadastro' && req.method === 'POST') {
      if (!ativo) fail(503, 'O cadastro de membros está temporariamente indisponível.');
      if (user) fail(400, 'Você já está em uma conta. Saia antes de criar outra.');
      limite('cad|' + ip, 3, 60 * 60e3);
      const b = await readBody(req, 16 * 1024);
      const nome = String(b.nome || '').replace(/\s+/g, ' ').trim();
      if (nome.length < 2 || nome.length > 40) fail(400, 'Escolha um nome de 2 a 40 caracteres.');
      if (b.aceite !== true) fail(400, 'Para criar a conta, aceite a política de privacidade.');
      if (b.idade !== true) fail(400, 'A conta é só para quem tem 13 anos ou mais.');
      checkPasswordRules(b.senha);
      const u = createUser(db, { email: b.email, name: nome, role: 'membro', password: b.senha });
      audit(db, u.id, 'membro_cadastro');
      const s = createSession(db, u.id);
      res.setHeader('Set-Cookie', sessionCookie(s.token, s.expires, secure));
      return ok({ conta: { nome: u.name, email: u.email, papel: 'membro' } });
    }
    if (id === 'excluir' && req.method === 'POST') {
      if (user?.role !== 'membro') fail(403, 'Só contas de membro podem ser excluídas por aqui.');
      limite('exc|' + user.id, 5, 15 * 60e3);
      const b = await readBody(req, 16 * 1024);
      const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(user.id);
      if (!verifyPassword(String(b.senha || ''), row?.password_hash)) fail(401, 'Senha incorreta.');
      audit(db, null, 'membro_excluido', user.id);
      db.prepare("DELETE FROM users WHERE id = ? AND role = 'membro'").run(user.id);
      res.setHeader('Set-Cookie', clearCookie(secure));
      return ok({ ok: true });
    }
    fail(404, 'Não encontrado.');
  }
  return { handle, filtrar };
}
