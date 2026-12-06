// MA RY OS · social: Flogão (páginas pessoais), presentes e figurinhas, desafios criativos das comunidades,
// denúncias, bloqueios e moderação. Só tabelas novas. Tudo que é público passa por aprovação da administradora.
import crypto from 'node:crypto';
import { fail, readBody, sendJson, sendFile } from './http.js';
import { saveUpload, uploadPath, IMAGES, MB } from './storage.js';
import { newId, now, audit } from './db.js';

const TEMAS = ['rosa', 'lilas', 'noite', 'glitter', 'praia', 'retro'];
const FUNDOS = ['nenhum', 'estrelinhas', 'coracoes', 'xadrez', 'bolinhas', 'nuvens'];
export const PRESENTES = {
  disquete: { nome: 'Disquete com coração', icone: '💾' }, cd: { nome: 'CD da amizade', icone: '💿' }, carta: { nome: 'Carta pixelada', icone: '💌' },
  estrela: { nome: 'Estrelinha', icone: '⭐' }, flor: { nome: 'Flor digital', icone: '🌸' }, ursinho: { nome: 'Ursinho de pelúcia', icone: '🧸' },
  pager: { nome: 'Recado de pager', icone: '📟' }, glitter: { nome: 'Glitter de amizade', icone: '✨' },
};
const REACOES = ['amei', 'rindo', 'genial'];
const str = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const ipHash = ip => crypto.createHash('sha256').update('mary|' + ip).digest('hex').slice(0, 16);

export function createSocial({ db, dataDir, lixeira, conquistas }) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS flogao_perfis (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, tema TEXT NOT NULL DEFAULT 'rosa',
      fundo TEXT NOT NULL DEFAULT 'estrelinhas', bio TEXT NOT NULL DEFAULT '', privado INTEGER NOT NULL DEFAULT 0, figurinhas TEXT NOT NULL DEFAULT '[]', atualizado TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS flogao_posts (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, upload_id TEXT NOT NULL REFERENCES uploads(id),
      legenda TEXT NOT NULL DEFAULT '', origem TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'pendente', criado_em TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS flogao_recados (id TEXT PRIMARY KEY, dono_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, autor_id TEXT, nome TEXT NOT NULL,
      texto TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pendente', ip_hash TEXT, criado_em TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS presentes (id TEXT PRIMARY KEY, de_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, para_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      item TEXT NOT NULL, mensagem TEXT NOT NULL DEFAULT '', visto INTEGER NOT NULL DEFAULT 0, criado_em TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS bloqueios (user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, bloqueado_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, PRIMARY KEY (user_id, bloqueado_id));
    CREATE TABLE IF NOT EXISTS membros_status (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, bloqueado INTEGER NOT NULL DEFAULT 0, motivo TEXT NOT NULL DEFAULT '', atualizado TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS denuncias (id TEXT PRIMARY KEY, tipo TEXT NOT NULL, alvo_id TEXT NOT NULL, motivo TEXT NOT NULL, autor_id TEXT, ip_hash TEXT, resolvida INTEGER NOT NULL DEFAULT 0, criado_em TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS desafios (id TEXT PRIMARY KEY, comunidade TEXT NOT NULL, titulo TEXT NOT NULL, descricao TEXT NOT NULL, regras TEXT NOT NULL DEFAULT '',
      fim TEXT NOT NULL DEFAULT '', ativo INTEGER NOT NULL DEFAULT 1, criado_em TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS desafio_entradas (id TEXT PRIMARY KEY, desafio_id TEXT NOT NULL REFERENCES desafios(id) ON DELETE CASCADE, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      upload_id TEXT NOT NULL REFERENCES uploads(id), legenda TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'pendente', destaque INTEGER NOT NULL DEFAULT 0, criado_em TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS desafio_reacoes (entrada_id TEXT NOT NULL REFERENCES desafio_entradas(id) ON DELETE CASCADE, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      tipo TEXT NOT NULL, PRIMARY KEY (entrada_id, user_id));`);
  // desafios iniciais (só na primeira vez)
  if (!db.prepare('SELECT 1 FROM desafios LIMIT 1').get()) {
    const ins = db.prepare('INSERT INTO desafios (id, comunidade, titulo, descricao, regras, fim, ativo, criado_em) VALUES (?, ?, ?, ?, ?, ?, 1, ?)');
    ins.run(newId(), 'odeio-burocracia', 'Meme da burocracia', 'Crie um meme sobre a burocracia mais absurda que você já enfrentou.', 'Imagem própria (Paint, Criador de memes ou sua). Nada de ofensas ou dados pessoais. A MA RY aprova antes de aparecer.', '', now());
    ins.run(newId(), 'desce-e-arrasa', 'Capa de CD fictícia', 'Desenhe a capa do CD da sua vida em 2005.', 'Vale Paint, colagem ou foto da cabine. Uma participação por pessoa. Destaques escolhidos pela MA RY.', '', now());
    ins.run(newId(), 'acordar-cedo', 'Mascote do sono', 'Invente o mascote oficial de quem odeia acordar cedo.', 'Desenho próprio. Reações são só carinho: o destaque é escolhido pela MA RY.', '', now());
  }

  const buckets = new Map();
  const limite = (key, max, ms, msg = 'Muitos envios seguidos. Tente mais tarde.') => {
    const t = Date.now(), l = (buckets.get(key) || []).filter(x => t - x < ms);
    if (l.length >= max) fail(429, msg); l.push(t); buckets.set(key, l);
  };
  const bloqueado = uid => Boolean(db.prepare('SELECT bloqueado FROM membros_status WHERE user_id = ?').get(uid)?.bloqueado);
  const perfil = uid => db.prepare('SELECT * FROM flogao_perfis WHERE user_id = ?').get(uid) || { user_id: uid, tema: 'rosa', fundo: 'estrelinhas', bio: '', privado: 0, figurinhas: '[]' };
  const nomeDe = uid => db.prepare('SELECT name FROM users WHERE id = ?').get(uid)?.name || 'Alguém';
  const imagem = (b, kind, owner) => {
    const f = b.files?.arquivo || b.files?.file;
    if (!f) fail(400, 'Escolha uma imagem.');
    return saveUpload(db, dataDir, { kind, owner, file: f, allowed: IMAGES, maxBytes: 5 * MB });
  };
  const evento = (uid, ev, ref) => { try { return conquistas?.registrar(uid, [{ evento: ev, ref }]) || null; } catch { return null; } };
  const servirImagem = (req, res, uploadId) => {
    const up = db.prepare('SELECT * FROM uploads WHERE id = ?').get(uploadId);
    if (!up) fail(404, 'Imagem não encontrada.');
    return sendFile(req, res, uploadPath(dataDir, up), { type: up.type, name: up.name, inline: true, privateCache: true });
  };
  /** Usado pelo servidor: membro bloqueado vira visitante. */
  const membroAtivo = u => u && !(u.role === 'membro' && bloqueado(u.id));

  async function handle(ctx, route, id, sub) {
    const { req, res, user, ip, url } = ctx;
    const m = req.method, ok = d => sendJson(res, 200, d);
    const isAdmin = user?.role === 'admin';
    const precisaMembro = () => { if (!user) fail(401, 'Entre na sua conta (Iniciar → Minha conta) para fazer isso.'); if (!membroAtivo(user)) fail(403, 'Sua conta está suspensa.'); };

    // ---------------- MUSEU: fotos dos objetos (álbum Museu da galeria; project = id do objeto) ----------------
    if (route === 'museu' && id === 'fotos' && m === 'GET') {
      const fotos = db.prepare("SELECT id, project AS objeto, caption AS legenda, upload_id FROM gallery WHERE album = 'Museu' ORDER BY created_at").all();
      res.setHeader('Cache-Control', 'public, max-age=300');
      return ok({ fotos: fotos.map(f => ({ objeto: f.objeto, legenda: f.legenda, url: '/galeria/' + f.id + '?v=' + String(f.upload_id).slice(0, 8) })) });
    }

    // ---------------- FLOGÃO ----------------
    if (route === 'flogao') {
      if (m === 'GET' && !id && url.searchParams.get('recentes')) {
        // fotos aprovadas mais recentes (para a seção da galera na página do Livro do Arraso)
        const fotos = db.prepare(`SELECT f.id, f.legenda, f.criado_em, u.id AS user_id, u.name AS autor FROM flogao_posts f JOIN users u ON u.id = f.user_id
          LEFT JOIN flogao_perfis p ON p.user_id = u.id LEFT JOIN membros_status s ON s.user_id = u.id
          WHERE f.status = 'aprovado' AND COALESCE(p.privado, 0) = 0 AND COALESCE(s.bloqueado, 0) = 0 ORDER BY f.criado_em DESC LIMIT 12`).all();
        return ok({ fotos });
      }
      if (m === 'GET' && !id) {
        const itens = db.prepare(`SELECT u.id, u.name AS nome, p.tema, COUNT(f.id) AS fotos, MAX(f.criado_em) AS ultima FROM users u JOIN flogao_posts f ON f.user_id = u.id AND f.status = 'aprovado'
          LEFT JOIN flogao_perfis p ON p.user_id = u.id LEFT JOIN membros_status s ON s.user_id = u.id WHERE COALESCE(p.privado, 0) = 0 AND COALESCE(s.bloqueado, 0) = 0 GROUP BY u.id ORDER BY ultima DESC LIMIT 60`).all();
        return ok({ itens, temas: TEMAS, fundos: FUNDOS });
      }
      if (id === 'img' && sub && m === 'GET') {
        const p = db.prepare('SELECT * FROM flogao_posts WHERE id = ?').get(sub);
        if (!p || (p.status !== 'aprovado' && p.user_id !== user?.id && !isAdmin)) fail(404, 'Imagem não encontrada.');
        if (perfil(p.user_id).privado && p.user_id !== user?.id && !isAdmin) fail(404, 'Imagem não encontrada.');
        return servirImagem(req, res, p.upload_id);
      }
      if (id === 'eu' && m === 'GET') { precisaMembro(); return ok(pagina(user.id, true)); }
      if (id === 'perfil' && m === 'POST') {
        precisaMembro();
        const b = await readBody(req, 16 * 1024);
        const tema = TEMAS.includes(b.tema) ? b.tema : 'rosa', fundo = FUNDOS.includes(b.fundo) ? b.fundo : 'estrelinhas';
        const donos = new Set(db.prepare("SELECT item_id FROM inventario WHERE user_id = ?").all(user.id).map(r => r.item_id));
        const fig = (Array.isArray(b.figurinhas) ? b.figurinhas : []).map(String).filter(x => donos.has(x)).slice(0, 8);
        db.prepare(`INSERT INTO flogao_perfis (user_id, tema, fundo, bio, privado, figurinhas, atualizado) VALUES (?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(user_id) DO UPDATE SET tema = excluded.tema, fundo = excluded.fundo, bio = excluded.bio, privado = excluded.privado, figurinhas = excluded.figurinhas, atualizado = excluded.atualizado`)
          .run(user.id, tema, fundo, str(b.bio, 300), b.privado ? 1 : 0, JSON.stringify(fig), now());
        return ok(pagina(user.id, true));
      }
      if (id === 'foto' && m === 'POST') {
        precisaMembro();
        limite('flog|' + user.id, 3, 24 * 3600e3, 'No Livro do Arraso são até 3 fotos por dia. Volte amanhã! 📸');
        const b = await readBody(req, 6 * MB);
        const up = imagem(b, 'flogao', user.id);
        const pid = newId();
        db.prepare('INSERT INTO flogao_posts (id, user_id, upload_id, legenda, origem, status, criado_em) VALUES (?, ?, ?, ?, ?, ?, ?)')
          .run(pid, user.id, up.id, str(b.fields?.legenda, 300), str(b.fields?.origem, 20).replace(/[^a-z]/g, ''), 'pendente', now());
        // a conquista conta quando a publicação é concluída; a foto só aparece depois da aprovação
        return ok({ ok: true, id: pid, status: 'pendente', conquistas: evento(user.id, 'flogao_post') });
      }
      if (id === 'apagar' && sub && m === 'POST') {
        precisaMembro();
        const p = db.prepare('SELECT * FROM flogao_posts WHERE id = ?').get(sub);
        if (!p || p.user_id !== user.id) fail(404, 'Foto não encontrada.');
        lixeira.mover({ tipo: 'flogao', titulo: 'Foto do Livro do Arraso de ' + nomeDe(user.id), tabela: 'flogao_posts', id: sub, donoId: user.id, por: user.id });
        return ok({ ok: true });
      }
      if (id && !sub && m === 'GET') {
        const u = db.prepare("SELECT id FROM users WHERE id = ?").get(id);
        if (!u || (perfil(id).privado && id !== user?.id && !isAdmin) || bloqueado(id)) fail(404, 'Página não encontrada (ou privada).');
        return ok(pagina(id, id === user?.id || isAdmin));
      }
      if (id && sub === 'livro' && m === 'POST') {
        const dono = db.prepare('SELECT id FROM users WHERE id = ?').get(id);
        if (!dono || perfil(id).privado || bloqueado(id)) fail(404, 'Página não encontrada.');
        if (user && db.prepare('SELECT 1 FROM bloqueios WHERE user_id = ? AND bloqueado_id = ?').get(id, user.id)) fail(403, 'Não foi possível deixar recado aqui.');
        const b = await readBody(req, 8 * 1024);
        if (b.website) return ok({ ok: true });
        limite('livro|' + ip, 5, 10 * 60e3);
        const nome = user ? nomeDe(user.id) : str(b.nome, 40), texto = str(b.texto, 500);
        if (!nome || texto.length < 2) fail(400, 'Escreva seu nome e um recado.');
        db.prepare('INSERT INTO flogao_recados (id, dono_id, autor_id, nome, texto, status, ip_hash, criado_em) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
          .run(newId(), id, user?.id || null, nome, texto, 'pendente', ipHash(ip), now());
        return ok({ ok: true, status: 'pendente' });
      }
      fail(404, 'Não encontrado.');
    }

    // ---------------- PRESENTES ----------------
    if (route === 'presentes') {
      if (m === 'GET' && !id) return ok({ catalogo: PRESENTES });
      if (id === 'recebidos' && m === 'GET') {
        precisaMembro();
        const itens = db.prepare('SELECT p.id, p.item, p.mensagem, p.criado_em, p.visto, p.de_id, u.name AS de FROM presentes p JOIN users u ON u.id = p.de_id WHERE p.para_id = ? AND p.de_id NOT IN (SELECT bloqueado_id FROM bloqueios WHERE user_id = ?) ORDER BY p.criado_em DESC LIMIT 100').all(user.id, user.id);
        db.prepare('UPDATE presentes SET visto = 1 WHERE para_id = ?').run(user.id);
        return ok({ itens: itens.map(x => ({ ...x, ...PRESENTES[x.item] })) });
      }
      if (id === 'membros' && m === 'GET') {
        precisaMembro();
        const q = str(url.searchParams.get('q'), 40).toLowerCase();
        const itens = db.prepare("SELECT u.id, u.name AS nome FROM users u LEFT JOIN membros_status s ON s.user_id = u.id WHERE u.role = 'membro' AND u.id != ? AND COALESCE(s.bloqueado,0) = 0 AND lower(u.name) LIKE ? ORDER BY u.name LIMIT 20").all(user.id, '%' + q + '%');
        return ok({ itens });
      }
      if (!id && m === 'POST') {
        precisaMembro();
        const b = await readBody(req, 8 * 1024);
        const para = String(b.para || ''), item = String(b.item || '');
        if (!PRESENTES[item]) fail(400, 'Presente desconhecido.');
        const dest = db.prepare("SELECT id FROM users WHERE id = ? AND role = 'membro'").get(para);
        if (!dest || para === user.id || bloqueado(para)) fail(404, 'Pessoa não encontrada.');
        if (db.prepare('SELECT 1 FROM bloqueios WHERE user_id = ? AND bloqueado_id = ?').get(para, user.id)) fail(403, 'Não foi possível enviar o presente.');
        limite('pres|' + user.id, 10, 24 * 3600e3, 'Limite de 10 presentes por dia.');
        limite('pres|' + user.id + '|' + para, 3, 24 * 3600e3, 'Você já mandou 3 presentes hoje para essa pessoa. 💝');
        db.prepare('INSERT INTO presentes (id, de_id, para_id, item, mensagem, criado_em) VALUES (?, ?, ?, ?, ?, ?)').run(newId(), user.id, para, item, str(b.mensagem, 140), now());
        return ok({ ok: true, conquistas: evento(user.id, 'presente_enviado') });
      }
      if (id === 'bloquear' && m === 'POST') {
        precisaMembro();
        const b = await readBody(req, 4 * 1024);
        const alvo = String(b.id || '');
        if (!db.prepare('SELECT 1 FROM users WHERE id = ?').get(alvo) || alvo === user.id) fail(404, 'Pessoa não encontrada.');
        if (b.desbloquear) db.prepare('DELETE FROM bloqueios WHERE user_id = ? AND bloqueado_id = ?').run(user.id, alvo);
        else db.prepare('INSERT OR IGNORE INTO bloqueios (user_id, bloqueado_id) VALUES (?, ?)').run(user.id, alvo);
        return ok({ ok: true });
      }
      fail(404, 'Não encontrado.');
    }

    // ---------------- DESAFIOS ----------------
    if (route === 'desafios') {
      if (m === 'GET' && !id) {
        const com = str(url.searchParams.get('comunidade'), 60).replace(/[^a-z0-9-]/g, '');
        const ds = db.prepare(`SELECT id, comunidade, titulo, descricao, regras, fim FROM desafios WHERE ativo = 1 ${com ? 'AND comunidade = ?' : ''} ORDER BY criado_em`).all(...(com ? [com] : []));
        const ent = db.prepare(`SELECT e.id, e.legenda, e.destaque, e.user_id, u.name AS autor, e.criado_em FROM desafio_entradas e JOIN users u ON u.id = e.user_id
          LEFT JOIN membros_status s ON s.user_id = e.user_id WHERE e.desafio_id = ? AND e.status = 'aprovado' AND COALESCE(s.bloqueado,0) = 0 ORDER BY e.destaque DESC, e.criado_em DESC LIMIT 60`);
        const reac = db.prepare('SELECT tipo, COUNT(*) AS n FROM desafio_reacoes WHERE entrada_id = ? GROUP BY tipo');
        const minha = db.prepare('SELECT tipo FROM desafio_reacoes WHERE entrada_id = ? AND user_id = ?');
        return ok({ itens: ds.map(d => ({ ...d, entradas: ent.all(d.id).map(e => ({ id: e.id, legenda: e.legenda, destaque: !!e.destaque, autor: e.autor, reacoes: Object.fromEntries(reac.all(e.id).map(r => [r.tipo, r.n])), minha: user ? minha.get(e.id, user.id)?.tipo || null : null })) })) });
      }
      if (id === 'img' && sub && m === 'GET') {
        const e = db.prepare('SELECT * FROM desafio_entradas WHERE id = ?').get(sub);
        if (!e || (e.status !== 'aprovado' && e.user_id !== user?.id && !isAdmin)) fail(404, 'Imagem não encontrada.');
        return servirImagem(req, res, e.upload_id);
      }
      if (id === 'reagir' && sub && m === 'POST') {
        precisaMembro();
        const b = await readBody(req, 2 * 1024);
        const e = db.prepare("SELECT id FROM desafio_entradas WHERE id = ? AND status = 'aprovado'").get(sub);
        if (!e) fail(404, 'Participação não encontrada.');
        limite('reac|' + user.id, 60, 10 * 60e3);
        if (!b.tipo) db.prepare('DELETE FROM desafio_reacoes WHERE entrada_id = ? AND user_id = ?').run(sub, user.id);
        else { if (!REACOES.includes(b.tipo)) fail(400, 'Reação inválida.'); db.prepare('INSERT INTO desafio_reacoes (entrada_id, user_id, tipo) VALUES (?, ?, ?) ON CONFLICT(entrada_id, user_id) DO UPDATE SET tipo = excluded.tipo').run(sub, user.id, b.tipo); }
        return ok({ ok: true });
      }
      if (id && sub === 'participar' && m === 'POST') {
        precisaMembro();
        const d = db.prepare('SELECT * FROM desafios WHERE id = ? AND ativo = 1').get(id);
        if (!d || (d.fim && d.fim < now().slice(0, 10))) fail(404, 'Desafio encerrado ou inexistente.');
        if (db.prepare("SELECT 1 FROM desafio_entradas WHERE desafio_id = ? AND user_id = ? AND status != 'recusado'").get(id, user.id)) fail(409, 'Você já participou deste desafio. 💪');
        limite('desa|' + user.id, 5, 24 * 3600e3);
        const b = await readBody(req, 6 * MB);
        const up = imagem(b, 'desafio', user.id);
        db.prepare('INSERT INTO desafio_entradas (id, desafio_id, user_id, upload_id, legenda, status, criado_em) VALUES (?, ?, ?, ?, ?, ?, ?)').run(newId(), id, user.id, up.id, str(b.fields?.legenda, 200), 'pendente', now());
        return ok({ ok: true, status: 'pendente', conquistas: evento(user.id, 'desafio_participou', id.slice(0, 36).toLowerCase().replace(/[^a-z0-9-]/g, '')) });
      }
      fail(404, 'Não encontrado.');
    }

    // ---------------- DENÚNCIAS ----------------
    if (route === 'denunciar' && m === 'POST') {
      const b = await readBody(req, 4 * 1024);
      const tipo = ['flogao', 'recado', 'desafio', 'membro'].includes(b.tipo) ? b.tipo : null;
      if (!tipo) fail(400, 'Tipo inválido.');
      limite('den|' + ip, 5, 60 * 60e3);
      db.prepare('INSERT INTO denuncias (id, tipo, alvo_id, motivo, autor_id, ip_hash, criado_em) VALUES (?, ?, ?, ?, ?, ?, ?)').run(newId(), tipo, str(b.id, 60), str(b.motivo, 300) || 'sem motivo', user?.id || null, ipHash(ip), now());
      return ok({ ok: true });
    }

    // ---------------- MODERAÇÃO (só administradora) ----------------
    if (route === 'moderacao') {
      if (!isAdmin) fail(403, 'Acesso restrito à MA RY.');
      if (m === 'GET') {
        return ok({
          flogao: db.prepare("SELECT f.id, f.legenda, f.criado_em, u.name AS autor FROM flogao_posts f JOIN users u ON u.id = f.user_id WHERE f.status = 'pendente' ORDER BY f.criado_em").all(),
          recados: db.prepare("SELECT r.id, r.nome, r.texto, r.criado_em, u.name AS dono FROM flogao_recados r JOIN users u ON u.id = r.dono_id WHERE r.status = 'pendente' ORDER BY r.criado_em").all(),
          desafios: db.prepare("SELECT e.id, e.legenda, e.criado_em, u.name AS autor, d.titulo FROM desafio_entradas e JOIN users u ON u.id = e.user_id JOIN desafios d ON d.id = e.desafio_id WHERE e.status = 'pendente' ORDER BY e.criado_em").all(),
          aprovadosDesafio: db.prepare("SELECT e.id, e.legenda, e.destaque, u.name AS autor, d.titulo FROM desafio_entradas e JOIN users u ON u.id = e.user_id JOIN desafios d ON d.id = e.desafio_id WHERE e.status = 'aprovado' ORDER BY e.criado_em DESC LIMIT 50").all(),
          denuncias: db.prepare('SELECT id, tipo, alvo_id, motivo, criado_em FROM denuncias WHERE resolvida = 0 ORDER BY criado_em').all(),
          membros: db.prepare("SELECT u.id, u.name AS nome, u.email, u.created_at, COALESCE(s.bloqueado,0) AS bloqueado, (SELECT COUNT(*) FROM flogao_posts f WHERE f.user_id = u.id) AS fotos FROM users u LEFT JOIN membros_status s ON s.user_id = u.id WHERE u.role = 'membro' ORDER BY u.created_at DESC LIMIT 300").all(),
          listaDesafios: db.prepare('SELECT id, comunidade, titulo, ativo, fim FROM desafios ORDER BY criado_em DESC').all(),
        });
      }
      const b = await readBody(req, 16 * 1024);
      const acao = String(b.acao || ''), alvo = String(b.id || '');
      const T = { flogao: 'flogao_posts', recado: 'flogao_recados', desafio: 'desafio_entradas' };
      if (['aprovar', 'recusar'].includes(acao) && T[b.tipo]) {
        db.prepare(`UPDATE ${T[b.tipo]} SET status = ? WHERE id = ?`).run(acao === 'aprovar' ? 'aprovado' : 'recusado', alvo);
        audit(db, user.id, 'moderacao_' + acao, b.tipo + ':' + alvo); return ok({ ok: true });
      }
      if (acao === 'apagar' && T[b.tipo]) {
        lixeira.mover({ tipo: b.tipo, titulo: 'Conteúdo social (' + b.tipo + ')', tabela: T[b.tipo], id: alvo, por: user.id });
        return ok({ ok: true });
      }
      if (acao === 'destaque') { db.prepare('UPDATE desafio_entradas SET destaque = 1 - destaque WHERE id = ?').run(alvo); return ok({ ok: true }); }
      if (acao === 'resolver') { db.prepare('UPDATE denuncias SET resolvida = 1 WHERE id = ?').run(alvo); return ok({ ok: true }); }
      if (acao === 'bloquear' || acao === 'desbloquear') {
        if (!db.prepare("SELECT 1 FROM users WHERE id = ? AND role = 'membro'").get(alvo)) fail(404, 'Membro não encontrado.');
        db.prepare('INSERT INTO membros_status (user_id, bloqueado, motivo, atualizado) VALUES (?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET bloqueado = excluded.bloqueado, motivo = excluded.motivo, atualizado = excluded.atualizado')
          .run(alvo, acao === 'bloquear' ? 1 : 0, str(b.motivo, 200), now());
        if (acao === 'bloquear') db.prepare('DELETE FROM sessions WHERE user_id = ?').run(alvo);
        audit(db, user.id, 'membro_' + acao, alvo); return ok({ ok: true });
      }
      if (acao === 'novo-desafio') {
        const titulo = str(b.titulo, 80), descricao = str(b.descricao, 400), comunidade = str(b.comunidade, 60).replace(/[^a-z0-9-]/g, '');
        if (!titulo || !descricao || !comunidade) fail(400, 'Preencha comunidade, título e descrição.');
        db.prepare('INSERT INTO desafios (id, comunidade, titulo, descricao, regras, fim, ativo, criado_em) VALUES (?, ?, ?, ?, ?, ?, 1, ?)').run(newId(), comunidade, titulo, descricao, str(b.regras, 400), /^\d{4}-\d{2}-\d{2}$/.test(b.fim || '') ? b.fim : '', now());
        return ok({ ok: true });
      }
      if (acao === 'encerrar-desafio') { db.prepare('UPDATE desafios SET ativo = 1 - ativo WHERE id = ?').run(alvo); return ok({ ok: true }); }
      fail(400, 'Ação desconhecida.');
    }
    return false;
  }

  function pagina(uid, dono) {
    const p = perfil(uid);
    const posts = db.prepare(`SELECT id, legenda, status, criado_em FROM flogao_posts WHERE user_id = ? ${dono ? "AND status != 'recusado'" : "AND status = 'aprovado'"} ORDER BY criado_em DESC LIMIT 60`).all(uid);
    const livro = db.prepare("SELECT nome, texto, criado_em FROM flogao_recados WHERE dono_id = ? AND status = 'aprovado' ORDER BY criado_em DESC LIMIT 50").all(uid);
    const inv = db.prepare("SELECT item_id FROM inventario WHERE user_id = ?").all(uid).map(r => r.item_id);
    const fig = JSON.parse(p.figurinhas || '[]').filter(x => inv.includes(x));
    const conq = db.prepare('SELECT conquista_id FROM conquistas_obtidas WHERE user_id = ?').all(uid).map(r => r.conquista_id);
    return { id: uid, nome: nomeDe(uid), tema: p.tema, fundo: p.fundo, bio: p.bio, privado: !!p.privado, figurinhas: fig, conquistas: conq, posts, livro, dono, inventario: dono ? inv : undefined };
  }

  const ROTAS = new Set(['flogao', 'presentes', 'desafios', 'denunciar', 'moderacao']);
  return { handle, membroAtivo, ROTAS };
}
