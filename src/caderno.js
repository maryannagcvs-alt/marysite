// Caderno de perguntas: o jeito anos 2000 de a Mary conhecer visitantes e clientes (no lugar de formulários).
// As respostas são privadas: só a administradora lê. Cliente tem um caderno próprio, que pode editar quando quiser.
import crypto from 'node:crypto';
import { fail, readBody, sendJson, sendFile } from './http.js';
import { saveUpload, uploadPath, IMAGES, MB } from './storage.js';
import { newId, now } from './db.js';

export const PERGUNTAS = {
  visitante: [
    ['nome', 'Nome'], ['apelido', 'Apelido (ou como gosta de ser chamado/a)'], ['signo', 'Signo'], ['cidade', 'Cidade'],
    ['cor', 'Cor favorita'], ['comida', 'Comida favorita'], ['musica', 'Uma música que marcou a sua vida'], ['filme', 'Filme ou série favorito'],
    ['cheiro', 'Um cheiro que te lembra a infância'], ['lembranca', 'Uma lembrança dos anos 2000'], ['mania', 'Uma mania que quase ninguém sabe'],
    ['faz', 'O que você faz da vida?'], ['sonho', 'Um sonho'], ['conheceu', 'Como conheceu a MA RY?'], ['achou', 'O que achou do site?'],
    // 20 perguntas para a MA RY conhecer quem usa o site (todas opcionais; nada de dado sensível)
    ['idade', 'Qual a sua faixa de idade? (até 17, 18–24, 25–34, 35–44, 45+)'], ['estado', 'Estado (ou país, se for de fora)'], ['trabalho', 'Você trabalha por conta própria, numa empresa ou ainda estuda?'],
    ['negocio', 'Tem um negócio ou projeto? Conta qual!'], ['area', 'Em que área você atua?'], ['redes', 'Quais redes sociais você mais usa?'],
    ['horas', 'Quanto tempo por dia você passa nas redes?'], ['segue', 'Que tipo de perfil você mais gosta de seguir?'], ['conteudo', 'Que conteúdo te faz parar de rolar o feed?'],
    ['compra', 'Já comprou algo por causa de um post? O quê?'], ['marca-amor', 'Uma marca que você ama acompanhar nas redes'], ['marca-chata', 'Algo que marcas fazem nas redes e te irrita'],
    ['dificuldade', 'Se tem negócio: qual a maior dificuldade com as redes ou com o marketing?'], ['ajuda', 'Em que a MA RY poderia te ajudar? (social media, design, sistemas, automação…)'],
    ['como-achou', 'Por onde você chegou aqui hoje? (Instagram, indicação, Google, WhatsApp…)'], ['dispositivo', 'Está usando celular ou computador agora?'],
    ['jogo', 'Qual jogo daqui você mais curtiu?'], ['voltaria', 'O que faria você voltar ao site?'], ['faltou', 'O que você sentiu falta aqui?'], ['nota', 'De 0 a 10, quanto você indicaria o site para um amigo?'],
    ['pergunta', 'Uma pergunta para a Mary'], ['recado', 'Deixe um recado no caderno'],
  ],
  cliente: [
    ['chamar', 'Como você gosta de ser chamado/a?'], ['ama', 'O que você ama fazer quando não está trabalhando?'], ['musica', 'Uma música para trabalhar'],
    ['comida', 'A comida que te salva num dia corrido'], ['nasceu', 'Como o seu negócio nasceu?'], ['orgulho', 'Do que você mais se orgulha no seu negócio?'],
    ['cliente', 'Como é o seu cliente dos sonhos?'], ['palavras', '3 palavras que descrevem a sua marca'], ['admira', 'Uma marca que você admira (e por quê)'],
    ['nao-suporta', 'O que você não suporta em atendimento?'], ['canal', 'Como prefere falar com a MA RY? (WhatsApp, e-mail, ligação, áudio…)'],
    ['horario', 'Melhor horário para conversar'], ['lembranca', 'Uma lembrança dos anos 2000'], ['saber', 'Algo que a Mary precisa saber sobre você'],
  ],
};
const str = (v, max) => String(v ?? '').replace(/\r/g, '').trim().slice(0, max);

export function createCaderno({ db, dataDir, lixeira, conquistas }) {
  db.exec(`CREATE TABLE IF NOT EXISTS cadernos (id TEXT PRIMARY KEY, tipo TEXT NOT NULL, user_id TEXT REFERENCES users(id) ON DELETE CASCADE, nome TEXT NOT NULL,
    respostas TEXT NOT NULL, desenho_upload_id TEXT REFERENCES uploads(id), assinatura TEXT NOT NULL DEFAULT '', ip_hash TEXT, lido INTEGER NOT NULL DEFAULT 0, criado_em TEXT NOT NULL, atualizado_em TEXT NOT NULL)`);
  const buckets = new Map();
  const limite = (key, max, ms) => { const t = Date.now(), l = (buckets.get(key) || []).filter(x => t - x < ms); if (l.length >= max) fail(429, 'Calma! Você já escreveu bastante no caderno hoje. 💌'); l.push(t); buckets.set(key, l); };
  const limpar = (tipo, bruto) => {
    let r = {}; try { r = typeof bruto === 'string' ? JSON.parse(bruto) : (bruto || {}); } catch { fail(400, 'Respostas inválidas.'); }
    return Object.fromEntries(PERGUNTAS[tipo].map(([k]) => [k, str(r[k], 600)]).filter(([, v]) => v));
  };
  const desenho = (b, owner) => {
    const f = b.files?.desenho; if (!f || !f.data?.length) return null;
    return saveUpload(db, dataDir, { kind: 'caderno', owner, file: f, allowed: IMAGES, maxBytes: 1 * MB }).id;
  };

  async function handle(ctx, route, id, sub) {
    const { req, res, user, ip } = ctx, m = req.method, ok = d => sendJson(res, 200, d);
    if (route === 'caderno') {
      if (id === 'perguntas' && m === 'GET') return ok(PERGUNTAS);
      if (!id && m === 'POST') {
        const b = await readBody(req, 2 * MB), fd = b.fields || b;
        if (fd.website) return ok({ ok: true });
        limite('cad|' + ip, 3, 60 * 60e3);
        const respostas = limpar('visitante', fd.respostas);
        const nome = respostas.nome || (user ? user.name : '');
        if (!nome) fail(400, 'Escreva pelo menos o seu nome no caderno.');
        if (Object.keys(respostas).length < 3) fail(400, 'Responda pelo menos 3 perguntas. 📝');
        const ipHash = crypto.createHash('sha256').update('mary|' + ip).digest('hex').slice(0, 16);
        db.prepare('INSERT INTO cadernos (id, tipo, user_id, nome, respostas, desenho_upload_id, assinatura, ip_hash, criado_em, atualizado_em) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
          .run(newId(), 'visitante', user?.role === 'membro' ? user.id : null, str(nome, 80), JSON.stringify(respostas), desenho(b, null), str(fd.assinatura, 60), ipHash, now(), now());
        let r = null; try { if (user?.role === 'membro') r = conquistas?.registrar(user.id, [{ evento: 'caderno_preenchido' }]); } catch {}
        return ok({ ok: true, conquistas: r });
      }
      if (id === 'meu') {
        if (user?.role !== 'client') fail(403, 'O caderno do cliente fica na Área do Cliente.');
        const atual = db.prepare("SELECT * FROM cadernos WHERE tipo = 'cliente' AND user_id = ?").get(user.id);
        if (m === 'GET') return ok({ respostas: atual ? JSON.parse(atual.respostas) : {}, assinatura: atual?.assinatura || '', temDesenho: Boolean(atual?.desenho_upload_id), atualizado: atual?.atualizado_em || null });
        if (m === 'POST') {
          limite('cadc|' + user.id, 30, 60 * 60e3);
          const b = await readBody(req, 2 * MB), fd = b.fields || b;
          const respostas = limpar('cliente', fd.respostas), dz = desenho(b, user.id);
          if (atual) db.prepare('UPDATE cadernos SET respostas = ?, assinatura = ?, desenho_upload_id = COALESCE(?, desenho_upload_id), lido = 0, atualizado_em = ? WHERE id = ?').run(JSON.stringify(respostas), str(fd.assinatura, 60), dz, now(), atual.id);
          else db.prepare('INSERT INTO cadernos (id, tipo, user_id, nome, respostas, desenho_upload_id, assinatura, criado_em, atualizado_em) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(newId(), 'cliente', user.id, str(user.name, 80) || 'Cliente', JSON.stringify(respostas), dz, str(fd.assinatura, 60), now(), now());
          return ok({ ok: true });
        }
      }
      if (id === 'desenho' && sub && m === 'GET') {
        const c = db.prepare('SELECT * FROM cadernos WHERE id = ?').get(sub);
        if (!c?.desenho_upload_id || (user?.role !== 'admin' && c.user_id !== user?.id)) fail(404, 'Desenho não encontrado.');
        const up = db.prepare('SELECT * FROM uploads WHERE id = ?').get(c.desenho_upload_id);
        return sendFile(req, res, uploadPath(dataDir, up), { type: up.type, name: up.name, inline: true, privateCache: true });
      }
      fail(404, 'Não encontrado.');
    }
    if (route === 'caderno-admin') {
      if (user?.role !== 'admin') fail(403, 'Acesso restrito à MA RY.');
      if (m === 'GET') {
        const itens = db.prepare('SELECT id, tipo, user_id, nome, respostas, desenho_upload_id IS NOT NULL AS desenho, assinatura, lido, criado_em, atualizado_em FROM cadernos ORDER BY atualizado_em DESC LIMIT 300').all()
          .map(c => ({ ...c, respostas: JSON.parse(c.respostas), desenho: Boolean(c.desenho), lido: Boolean(c.lido) }));
        return ok({ itens, perguntas: PERGUNTAS });
      }
      const b = await readBody(req, 4 * 1024);
      if (b.acao === 'lido') { db.prepare('UPDATE cadernos SET lido = 1 WHERE id = ?').run(String(b.id)); return ok({ ok: true }); }
      if (b.acao === 'apagar') { lixeira.mover({ tipo: 'caderno', titulo: r => 'Caderno de ' + r.nome, tabela: 'cadernos', id: String(b.id), por: user.id }); return ok({ ok: true }); }
      fail(400, 'Ação desconhecida.');
    }
    return false;
  }
  return { handle };
}
