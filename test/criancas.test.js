import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createApp } from '../server.js';
import { createUser } from '../src/auth.js';
import { conferirGerada, perguntaGerada } from '../src/criancas.js';
import { bancoInicial, MATERIAS } from '../src/criancas-banco.js';

let server, db, base, dataDir;
before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mary-criancas-'));
  ({ server, db } = createApp({ dataDir }));
  server.keepAliveTimeout = 120000; // a suíte inteira roda lenta: conexão ociosa não pode cair entre um pedido e outro
  await new Promise(r => server.listen(0, r));
  base = 'http://localhost:' + server.address().port;
  createUser(db, { email: 'mary@kid.test', role: 'admin', password: 'senha-da-mary-123', name: 'Mary' });
  createUser(db, { email: 'cliente@kid.test', role: 'client', password: 'senha-do-cliente-123', name: 'Cliente' });
});
after(() => { server.close(); db.close(); fs.rmSync(dataDir, { recursive: true, force: true }); });

function agent() {
  let cookie = '';
  const call = async (method, p, body) => {
    const headers = { Origin: base, 'Content-Type': 'application/json' };
    if (cookie) headers.Cookie = cookie;
    const res = await fetch(base + p, { method, headers, body: body && JSON.stringify(body), redirect: 'manual' });
    const set = res.headers.get('set-cookie'); if (set) cookie = set.split(';')[0];
    const txt = await res.text(); let data = null; try { data = JSON.parse(txt); } catch {}
    return { status: res.status, location: res.headers.get('location'), data, txt };
  };
  return { get: p => call('GET', p), post: (p, b = {}) => call('POST', p, b) };
}
async function admin() { const a = agent(); assert.equal((await a.post('/api/login', { email: 'mary@kid.test', password: 'senha-da-mary-123' })).status, 200); return a; }

test('banco de perguntas: alternativas válidas, sem repetição, todas as matérias e idades', () => {
  const b = bancoInicial();
  assert.ok(b.length >= 150);
  assert.equal(new Set(b.map(q => q.id)).size, b.length);
  for (const q of b) {
    assert.ok(q.correta >= 0 && q.correta < q.opcoes.length, q.id);
    assert.equal(new Set(q.opcoes).size, q.opcoes.length, q.id);
    assert.ok(q.enunciado.length > 5 && q.explicacao.length > 3, q.id);
  }
  for (const m of MATERIAS) for (const n of [1, 2, 3]) assert.ok(b.some(q => q.materia === m.id && q.nivel === n), `${m.id} nível ${n}`);
  assert.ok(b.filter(q => q.materia === 'atualidades').every(q => q.fonte), 'atualidades sempre com fonte');
});

test('matemática gerada: o servidor recalcula a resposta e recusa ids inventados', () => {
  for (let i = 0; i < 300; i++) {
    const n = 1 + (i % 3), q = perguntaGerada(n), c = conferirGerada(q.id);
    assert.ok(c, q.id); assert.ok(q.opcoes.includes(c.certa), q.id); assert.equal(new Set(q.opcoes).size, 4);
  }
  assert.equal(conferirGerada('gen.1.soma.3.4').certa, '7');
  assert.equal(conferirGerada('gen.3.expr.2.3.4').certa, '14');
  assert.equal(conferirGerada('gen.1.soma.999.1'), null, 'fora da faixa');
  assert.equal(conferirGerada('gen.2.div.7.2'), null, 'divisão não exata');
  assert.equal(conferirGerada('gen.9.soma.1.1'), null);
});

test('só a administradora cria conta infantil; a criança entra com usuário e senha', async () => {
  const cli = agent(); await cli.post('/api/login', { email: 'cliente@kid.test', password: 'senha-do-cliente-123' });
  assert.equal((await cli.post('/api/criancas/admin/contas', { nome: 'X', usuario: 'xx1', senha: '123456', nivel: 1 })).status, 403);
  assert.equal((await agent().post('/api/criancas/admin/contas', { nome: 'X', usuario: 'xx1', senha: '123456', nivel: 1 })).status, 401);
  const mary = await admin();
  assert.equal((await mary.post('/api/criancas/admin/contas', { nome: 'Lucas', usuario: 'Lucas Silva', senha: '123456', nivel: 1 })).status, 400, 'usuário com espaço');
  assert.equal((await mary.post('/api/criancas/admin/contas', { nome: 'Lucas', usuario: 'lucas', senha: '123', nivel: 1 })).status, 400, 'senha curta');
  const r = await mary.post('/api/criancas/admin/contas', { nome: 'Lucas', usuario: 'lucas', senha: 'dino123', nivel: 2 });
  assert.equal(r.status, 200);
  assert.equal((await mary.post('/api/criancas/admin/contas', { nome: 'Outro', usuario: 'lucas', senha: 'dino123', nivel: 1 })).status, 409);
  assert.equal(db.prepare("SELECT role FROM users WHERE id = ?").get(r.data.conta.id).role, 'crianca');
  const k = agent();
  assert.equal((await k.post('/api/criancas/entrar', { usuario: 'lucas', senha: 'errada' })).status, 401);
  assert.equal((await k.post('/api/criancas/entrar', { usuario: 'lucas', senha: 'dino123' })).status, 200);
  const eu = await k.get('/api/criancas/eu');
  assert.equal(eu.data.conta.nome, 'Lucas'); assert.equal(eu.data.conta.nivel, 2); assert.equal(eu.data.previa, false);
  // adulto não entra pelo login infantil
  assert.equal((await agent().post('/api/criancas/entrar', { usuario: 'cliente', senha: 'senha-do-cliente-123' })).status, 401);
});

test('logada, a criança não acessa nada de cliente nem de admin', async () => {
  const mary = await admin();
  await mary.post('/api/criancas/admin/contas', { nome: 'Bia', usuario: 'bia', senha: 'unicornio', nivel: 1 });
  const k = agent(); await k.post('/api/criancas/entrar', { usuario: 'bia', senha: 'unicornio' });
  for (const p of ['/api/projects', '/api/theme', '/api/conversa', '/api/os/visao', '/api/cidade/estado', '/api/juridico', '/api/painel-admin', '/api/pontos', '/api/membro/eu', '/api/nena', '/api/assistentes/nany', '/api/clientes', '/api/financeiro', '/api/criancas/admin']) {
    const r = await k.get(p);
    assert.ok([403, 404].includes(r.status), `${p} respondeu ${r.status}`);
  }
  for (const p of ['/api/scraps', '/api/nena', '/api/conversa/x', '/api/criancas/admin/contas']) {
    const r = await k.post(p, {});
    assert.ok([403, 404].includes(r.status), `POST ${p} respondeu ${r.status}`);
  }
  // páginas de adulto levam de volta ao Cantinho
  for (const p of ['/cliente', '/cliente?painel=1', '/', '/burn-book']) {
    const r = await k.get(p);
    assert.ok([302, 303].includes(r.status), p); assert.equal(r.location, '/criancas');
  }
  const pg = await k.get('/criancas');
  assert.equal(pg.status, 200); assert.match(pg.txt, /criancas\.js/);
  assert.doesNotMatch(pg.txt, /chat\.js|flutuantes\.js|nany|xp\.js"/i, 'sem Nena/Nany nem a Área do Cliente');
  // e continua podendo jogar
  assert.equal((await k.get('/api/criancas/cidade')).status, 200);
});

test('Cidade do Saber: pergunta por idade, resposta conferida no servidor, estrelas e conquistas', async () => {
  const mary = await admin();
  await mary.post('/api/criancas/admin/contas', { nome: 'Teo', usuario: 'teo', senha: 'foguete1', nivel: 3 });
  const k = agent(); await k.post('/api/criancas/entrar', { usuario: 'teo', senha: 'foguete1' });
  const cid = await k.get('/api/criancas/cidade');
  assert.equal(cid.data.nivel, 3);
  assert.equal(cid.data.materias.length, MATERIAS.length);
  assert.ok(cid.data.materias.every(m => typeof m.x === 'number' && m.rota.length), 'cada matéria tem lugar e caminho no mapa');
  assert.equal(cid.data.estrelas, 0);
  const { data: { pergunta } } = await k.get('/api/criancas/pergunta?materia=historia');
  assert.equal(pergunta.nivel, 3); assert.equal(pergunta.correta, undefined, 'a resposta certa não vai para o navegador');
  const certa = db.prepare('SELECT opcoes, correta FROM criancas_perguntas WHERE id = ?').get(pergunta.id);
  const textoCerto = JSON.parse(certa.opcoes)[certa.correta];
  const errada = pergunta.opcoes.find(o => o !== textoCerto);
  const r1 = await k.post('/api/criancas/responder', { id: pergunta.id, resposta: errada });
  assert.equal(r1.data.acertou, false); assert.equal(r1.data.certa, textoCerto); assert.equal(r1.data.ganhou, 0);
  const r2 = await k.post('/api/criancas/responder', { id: pergunta.id, resposta: textoCerto });
  assert.equal(r2.data.acertou, true); assert.equal(r2.data.ganhou, 10);
  assert.ok(r2.data.novas.some(c => c.id === 'primeira'));
  const r3 = await k.post('/api/criancas/responder', { id: pergunta.id, resposta: textoCerto });
  assert.equal(r3.data.ganhou, 3, 'repetida vale menos');
  assert.ok(!r3.data.novas.some(c => c.id === 'primeira'), 'conquista não repete');
  // matemática gerada
  const g = await k.post('/api/criancas/responder', { id: 'gen.3.quad.12', resposta: '144' });
  assert.equal(g.data.acertou, true);
  assert.equal((await k.post('/api/criancas/responder', { id: 'nao-existe', resposta: 'x' })).status, 404);
  assert.equal((await k.get('/api/criancas/pergunta?materia=hackear')).status, 400);
  // jogos dão estrelas com limite
  const j = await k.post('/api/criancas/jogo', { jogo: 'campo', pontos: 9999 });
  assert.equal(j.data.ganhou, 8, '40 pontos por partida no máximo = 8 estrelas');
  assert.equal((await k.get('/api/criancas/cidade')).data.estrelas, 10 + 3 + 10 + 8);
  // estrelas da criança não viram pontos MA RY
  assert.equal(db.prepare("SELECT COUNT(*) n FROM pontos").get().n, 0);
});

test('a Mary edita o banco: pergunta nova aparece, desativada some, editada não é sobrescrita', async () => {
  const mary = await admin();
  const nova = await mary.post('/api/criancas/admin/perguntas', { materia: 'ciencias', nivel: 1, enunciado: 'De que cor é o céu num dia sem nuvens?', opcoes: ['Azul', 'Verde'], correta: 0, explicacao: 'A luz azul se espalha mais no ar.' });
  assert.equal(nova.status, 200);
  assert.equal((await mary.post('/api/criancas/admin/perguntas', { materia: 'ciencias', nivel: 1, enunciado: 'Pergunta ruim?', opcoes: ['A', 'A'], correta: 0 })).status, 400);
  const id = 'ciencias.1.01';
  assert.equal((await mary.post('/api/criancas/admin/perguntas/' + id, { ativo: false })).status, 200);
  assert.equal(db.prepare('SELECT ativo FROM criancas_perguntas WHERE id = ?').get(id).ativo, 0);
  await mary.post('/api/criancas/admin/perguntas/ciencias.1.02', { enunciado: 'Qual destes bichos mama quando é filhote?', opcoes: ['Baleia', 'Tubarão'], correta: 0, explicacao: 'Baleia é mamífero.' });
  // reiniciar o app não desfaz a edição da Mary
  const app2 = createApp({ dataDir });
  assert.equal(app2.db.prepare('SELECT enunciado FROM criancas_perguntas WHERE id = ?').get('ciencias.1.02').enunciado, 'Qual destes bichos mama quando é filhote?');
  assert.equal(app2.db.prepare('SELECT ativo FROM criancas_perguntas WHERE id = ?').get(id).ativo, 0);
  app2.server.close(); app2.db.close();
  // prévia da administradora: escolhe a idade e nada é salvo
  const p = await mary.get('/api/criancas/pergunta?materia=ingles&nivel=2');
  assert.equal(p.data.pergunta.nivel, 2);
  const antes = db.prepare('SELECT COUNT(*) n FROM criancas_respostas').get().n;
  const r = await mary.post('/api/criancas/responder', { id: p.data.pergunta.id, resposta: p.data.pergunta.opcoes[0] });
  assert.equal(r.data.previa, true);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM criancas_respostas').get().n, antes);
});

test('pausar a conta derruba a sessão; excluir apaga tudo da criança', async () => {
  const mary = await admin();
  const c = await mary.post('/api/criancas/admin/contas', { nome: 'Davi', usuario: 'davi', senha: 'trator77', nivel: 1 });
  const id = c.data.conta.id;
  const k = agent(); await k.post('/api/criancas/entrar', { usuario: 'davi', senha: 'trator77' });
  await k.post('/api/criancas/responder', { id: 'gen.1.soma.2.2', resposta: '4' });
  await mary.post('/api/criancas/admin/contas/' + id, { ativo: false });
  assert.equal((await k.get('/api/criancas/eu')).data.conta, null, 'sessão encerrada');
  assert.equal((await agent().post('/api/criancas/entrar', { usuario: 'davi', senha: 'trator77' })).status, 403);
  await mary.post('/api/criancas/admin/contas/' + id, { ativo: true });
  assert.equal((await agent().post('/api/criancas/entrar', { usuario: 'davi', senha: 'trator77' })).status, 200);
  const lista = await mary.get('/api/criancas/admin');
  assert.ok(lista.data.contas.some(x => x.usuario === 'davi' && x.estrelas === 10));
  await mary.post('/api/criancas/admin/contas/' + id, { excluir: true });
  assert.equal(db.prepare('SELECT COUNT(*) n FROM users WHERE id = ?').get(id).n, 0);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM criancas_respostas WHERE user_id = ?').get(id).n, 0);
});

test('migração: banco antigo ganha o papel crianca sem perder ninguém (e com backup)', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mary-migra-kid-'));
  const antigo = new DatabaseSync(path.join(dir, 'ma-ry.db'));
  antigo.exec(`CREATE TABLE users (id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL CHECK (role IN ('admin','client','membro')), password_hash TEXT, created_at TEXT NOT NULL);
    INSERT INTO users VALUES ('u1','a@a.test','Ana','admin','h1','2026-01-01'),('u2','c@c.test','Cli','client','h2','2026-01-02');`);
  antigo.close();
  const app = createApp({ dataDir: dir });
  assert.equal(app.db.prepare('SELECT COUNT(*) n FROM users').get().n, 2);
  app.db.prepare("INSERT INTO users (id, email, role, created_at) VALUES ('u3','m@m.test','membro','2026')").run();
  app.db.prepare("INSERT INTO users (id, email, role, created_at) VALUES ('u4','k@k.test','crianca','2026')").run();
  assert.throws(() => app.db.prepare("INSERT INTO users (id, email, role, created_at) VALUES ('u5','x@x.test','hacker','2026')").run());
  assert.ok(fs.readdirSync(path.join(dir, 'backups')).some(f => f.startsWith('crianca-')));
  app.server.close(); app.db.close();
  fs.rmSync(dir, { recursive: true, force: true });
});

test('a cidade infantil é a própria The Mary City: mesmo mapa, prédios e interiores, sem o briefing dos clientes', async () => {
  const mary = await admin();
  await mary.post('/api/criancas/admin/contas', { nome: 'Nina', usuario: 'nina', senha: 'estrela9', nivel: 1 });
  assert.equal((await agent().get('/criancas/cidade')).location, '/criancas', 'sem conta volta para o login');
  const k = agent(); await k.post('/api/criancas/entrar', { usuario: 'nina', senha: 'estrela9' });
  const res = await fetch(base + '/criancas/cidade?janela=1', { headers: { Cookie: (await (async () => { const r = await fetch(base + '/api/criancas/entrar', { method: 'POST', headers: { Origin: base, 'Content-Type': 'application/json' }, body: JSON.stringify({ usuario: 'nina', senha: 'estrela9' }) }); return r.headers.get('set-cookie').split(';')[0]; })()) } });
  const html = await res.text();
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('x-frame-options'), 'SAMEORIGIN', 'só o próprio site enquadra');
  assert.match(html, /\/assets\/city\/city\.css/); assert.match(html, /city-kids\.js/);
  assert.doesNotMatch(html, /\/assets\/city\/city\.js|city-os\.js|city-admin\.js/, 'nada do briefing nem da Central');
  const cid = (await k.get('/api/criancas/cidade')).data;
  assert.match(cid.mapa, /^\/assets\/city\//);
  const hist = cid.materias.find(m => m.id === 'historia');
  assert.equal(hist.predio, 'prefeitura'); assert.equal(hist.predioNome, 'Mary Hall'); assert.match(hist.interiorUrl, /^\/assets\/city\/prefeitura\./);
  // a cidade dos clientes continua fechada para a criança
  assert.ok([302, 303].includes((await k.get('/cliente/cidade')).status));
  assert.equal((await k.get('/api/cidade/qualquer')).status, 403);
});

test('perfil e bate-papo: só com a Tia Mary e com os amigos que a Mary liberar; foto só para quem pode', async () => {
  const mary = await admin();
  const ana = (await mary.post('/api/criancas/admin/contas', { nome: 'Ana', usuario: 'ana', senha: 'boneca12', nivel: 1 })).data.conta;
  const leo = (await mary.post('/api/criancas/admin/contas', { nome: 'Leo', usuario: 'leo', senha: 'dragao12', nivel: 2 })).data.conta;
  await mary.post('/api/criancas/admin/contas', { nome: 'Rui', usuario: 'rui', senha: 'carrinho', nivel: 2 });
  assert.equal((await mary.post('/api/criancas/admin/contas', { nome: 'X', usuario: 'tia-mary', senha: 'qualquer1', nivel: 1 })).status, 400, 'usuário reservado');
  const kAna = agent(); await kAna.post('/api/criancas/entrar', { usuario: 'ana', senha: 'boneca12' });
  const kLeo = agent(); await kLeo.post('/api/criancas/entrar', { usuario: 'leo', senha: 'dragao12' });
  // sem liberação: só a Tia Mary aparece; perfil e chat do outro ficam fechados
  assert.deepEqual((await kAna.get('/api/criancas/amigos')).data.amigos.map(a => a.usuario), ['tia-mary']);
  assert.equal((await kAna.get('/api/criancas/perfil/leo')).status, 404);
  assert.equal((await kAna.post('/api/criancas/chat/leo', { texto: 'oi' })).status, 404);
  // a Mary libera Ana ↔ Leo (vale para os dois lados)
  assert.equal((await mary.post('/api/criancas/admin/contas/' + ana.id, { amigos: [leo.id] })).status, 200);
  assert.deepEqual((await kLeo.get('/api/criancas/amigos')).data.amigos.map(a => a.usuario), ['tia-mary', 'ana']);
  assert.equal((await kAna.get('/api/criancas/perfil/leo')).status, 200);
  assert.equal((await kAna.get('/api/criancas/perfil/rui')).status, 404, 'Rui não foi liberado');
  // conversa entre os dois, com contato escondido
  assert.equal((await kAna.post('/api/criancas/chat/leo', { texto: 'meu zap 34 99999-1234' })).status, 200);
  const doLeo = (await kLeo.get('/api/criancas/chat/ana')).data.mensagens;
  assert.equal(doLeo.at(-1).meu, false); assert.doesNotMatch(doLeo.at(-1).texto, /9999/);
  // conversa com a Tia Mary: a criança escreve, a Mary vê, responde e a criança recebe
  await kAna.post('/api/criancas/chat/tia-mary', { texto: 'Tia, ganhei 10 estrelas!' });
  const lista = (await mary.get('/api/criancas/admin/bate-papo')).data;
  assert.equal(lista.conversas.find(k => k.usuario === 'ana').naoLidas, 1);
  const conv = (await mary.get('/api/criancas/admin/bate-papo/' + ana.id)).data;
  assert.equal(conv.mensagens.at(-1).texto, 'Tia, ganhei 10 estrelas!');
  assert.equal((await mary.post('/api/criancas/admin/bate-papo/' + ana.id, { texto: 'Parabéns, meu amor! 💗' })).status, 200);
  const daTia = (await kAna.get('/api/criancas/chat/tia-mary')).data.mensagens;
  assert.equal(daTia.at(-1).texto, 'Parabéns, meu amor! 💗'); assert.equal(daTia.at(-1).meu, false);
  // a Mary vê também as conversas entre as crianças (texto original)
  assert.ok((await mary.get('/api/criancas/admin/chat')).data.itens.some(x => /99999-1234/.test(x.original)));
  // foto: a criança envia; ela, o amigo liberado e a Mary veem; os outros não
  const png = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da6364f8ffbf1e0005fe02fea7d6a4b30000000049454e44ae426082', 'hex');
  const fd = new FormData(); fd.set('foto', new Blob([png], { type: 'image/png' }), 'eu.png');
  const cookieAna = await (async () => { const r = await fetch(base + '/api/criancas/entrar', { method: 'POST', headers: { Origin: base, 'Content-Type': 'application/json' }, body: JSON.stringify({ usuario: 'ana', senha: 'boneca12' }) }); return r.headers.get('set-cookie').split(';')[0]; })();
  const up = await fetch(base + '/api/criancas/foto', { method: 'POST', headers: { Origin: base, Cookie: cookieAna }, body: fd });
  assert.equal(up.status, 200);
  const url = (await up.json()).conta.foto; assert.match(url, /^\/api\/criancas\/foto\/ana/);
  assert.equal((await kLeo.get(url)).status, 200);
  const kRui = agent(); await kRui.post('/api/criancas/entrar', { usuario: 'rui', senha: 'carrinho' });
  assert.equal((await kRui.get(url)).status, 404);
  assert.equal((await mary.get(url)).status, 200);
  // tirar a liberação fecha tudo de novo
  await mary.post('/api/criancas/admin/contas/' + ana.id, { amigos: [] });
  assert.equal((await kLeo.get('/api/criancas/perfil/ana')).status, 404);
  assert.equal((await kLeo.post('/api/criancas/chat/ana', { texto: 'oi' })).status, 404);
});

test('bate-papo único: criança, Tia Mary e adulto liberado usam a mesma conversa; cliente sem convite não vê nada', async () => {
  const mary = await admin();
  const bia = (await mary.post('/api/criancas/admin/contas', { nome: 'Bela', usuario: 'bela', senha: 'flores12', nivel: 1 })).data.conta;
  createUser(db, { email: 'mae@kid.test', role: 'client', password: 'senha-da-mae-123', name: 'Mãe da Bela' });
  const mae = agent(); await mae.post('/api/login', { email: 'mae@kid.test', password: 'senha-da-mae-123' });
  const cli = agent(); await cli.post('/api/login', { email: 'cliente@kid.test', password: 'senha-do-cliente-123' });
  assert.equal((await cli.get('/api/criancas/conversas')).data.participa, false, 'cliente comum não participa');
  assert.equal((await mae.get('/api/criancas/conversas')).data.participa, false, 'antes de liberar, nada');
  // a Mary libera a mãe e marca a Bela
  assert.equal((await mary.post('/api/criancas/admin/adultos', { email: 'cliente-que-nao-existe@kid.test' })).status, 404);
  const lib = await mary.post('/api/criancas/admin/adultos', { email: 'mae@kid.test' });
  assert.equal(lib.status, 200);
  await mary.post('/api/criancas/admin/contas/' + bia.id, { amigos: [lib.data.id] });
  const kBela = agent(); await kBela.post('/api/criancas/entrar', { usuario: 'bela', senha: 'flores12' });
  const daBela = (await kBela.get('/api/criancas/conversas')).data;
  assert.deepEqual(daBela.contatos.map(k => k.nome), ['Tia Mary', 'Mãe da Bela']);
  const daMae = (await mae.get('/api/criancas/conversas')).data;
  assert.deepEqual(daMae.contatos.map(k => k.nome), ['Tia Mary', 'Bela']);
  // a mãe escreve para a Bela; a Bela recebe
  assert.equal((await mae.post('/api/criancas/conversas/' + bia.id, { texto: 'Filha, já fez a lição?' })).status, 200);
  const chaveMae = daBela.contatos.find(k => k.adulto).chave;
  assert.equal((await kBela.get('/api/criancas/conversas/' + chaveMae)).data.mensagens.at(-1).texto, 'Filha, já fez a lição?');
  // a Bela fala com a Tia Mary e a Mary responde pela mesma janela
  await kBela.post('/api/criancas/conversas/tia-mary', { texto: 'Oi tia!' });
  const daMary = (await mary.get('/api/criancas/conversas')).data;
  assert.equal(daMary.souMary, true);
  assert.equal(daMary.contatos.find(k => k.chave === bia.id).naoLidas, 1);
  assert.equal((await mary.get('/api/criancas/conversas/' + bia.id)).data.mensagens.at(-1).texto, 'Oi tia!');
  await mary.post('/api/criancas/conversas/' + bia.id, { texto: 'Oi, Bela! 💗' });
  assert.equal((await kBela.get('/api/criancas/conversas/tia-mary')).data.mensagens.at(-1).texto, 'Oi, Bela! 💗');
  // ninguém conversa com quem não foi liberado
  const outra = (await mary.post('/api/criancas/admin/contas', { nome: 'Gabi', usuario: 'gabi', senha: 'pipoca12', nivel: 1 })).data.conta;
  assert.equal((await mae.post('/api/criancas/conversas/' + outra.id, { texto: 'oi' })).status, 404);
  // a criança ouve as músicas do site, mas o resto continua fechado
  assert.equal((await kBela.get('/api/music')).status, 200);
  const pg = await kBela.get('/criancas');
  assert.match(pg.txt, /id="mini-player"/); assert.match(pg.txt, /ares\.js/); assert.match(pg.txt, /bate-papo\.js/);
  // tirar o adulto do bate-papo fecha tudo para ele
  await mary.post('/api/criancas/admin/adultos', { remover: lib.data.id });
  assert.equal((await mae.get('/api/criancas/conversas')).data.participa, false);
});

test('entrada das crianças aparece no site: login e menu Iniciar', async () => {
  const pg = await agent().get('/cliente');
  assert.match(pg.txt, /href="\/criancas"/);
  assert.match(fs.readFileSync(path.join(import.meta.dirname, '..', 'public', 'assets', 'barra-publica.js'), 'utf8'), /Cantinho das Crianças/);
});

test('MA RY Messenger: status e recadinho aparecem para os contatos; invisível aparece offline', async () => {
  const mary = await admin();
  const ze = (await mary.post('/api/criancas/admin/contas', { nome: 'Zé', usuario: 'zeca', senha: 'bolinha12', nivel: 1 })).data.conta;
  const kZe = agent(); await kZe.post('/api/criancas/entrar', { usuario: 'zeca', senha: 'bolinha12' });
  await mary.get('/api/criancas/conversas'); // a Mary abre o messenger: fica online
  assert.equal((await mary.post('/api/criancas/conversas/_eu', { status: 'ocupado', recado: 'Gravando um reels 🎬' })).status, 200);
  let tia = (await kZe.get('/api/criancas/conversas')).data.contatos.find(k => k.tia);
  assert.equal(tia.online, true); assert.equal(tia.status, 'ocupado'); assert.equal(tia.recado, 'Gravando um reels 🎬');
  assert.equal((await kZe.post('/api/criancas/conversas/_eu', { recado: 'meu zap 34 99999-0000', status: 'disponivel' })).status, 200);
  let zeNaMary = (await mary.get('/api/criancas/conversas')).data.contatos.find(k => k.chave === ze.id);
  assert.equal(zeNaMary.status, 'disponivel'); assert.doesNotMatch(zeNaMary.recado, /9999/, 'recado da criança sem contato');
  await kZe.post('/api/criancas/conversas/_eu', { status: 'invisivel' });
  zeNaMary = (await mary.get('/api/criancas/conversas')).data.contatos.find(k => k.chave === ze.id);
  assert.equal(zeNaMary.online, false); assert.equal(zeNaMary.status, 'offline');
  assert.equal((await kZe.post('/api/criancas/conversas/_eu', { status: 'sumido' })).status, 400);
});

test('bate-papo: winks e chamar atenção como no da Nena; a criança só lê a biblioteca de winks', async () => {
  const mary = await admin();
  await mary.post('/api/criancas/admin/contas', { nome: 'Lia', usuario: 'liazinha', senha: 'estrela12', nivel: 1 });
  const k = agent(); await k.post('/api/criancas/entrar', { usuario: 'liazinha', senha: 'estrela12' });
  assert.equal((await k.get('/api/winks')).status, 200, 'pode ver a lista de winks');
  assert.equal((await k.post('/api/winks', {})).status, 403, 'não mexe na biblioteca');
  const wk = db.prepare("SELECT id FROM winks WHERE ativo = 1 AND tipo = 'nativo' LIMIT 1").get().id;
  assert.equal((await k.post('/api/criancas/conversas/tia-mary', { wink: wk })).status, 200);
  assert.equal((await k.post('/api/criancas/conversas/tia-mary', { wink: 'nao-existe' })).status, 400);
  assert.equal((await k.post('/api/criancas/conversas/tia-mary', { chamar: true })).status, 200);
  const lia = (await mary.get('/api/criancas/conversas')).data.contatos.find(c => c.nome === 'Lia');
  const msgs = (await mary.get('/api/criancas/conversas/' + lia.chave)).data.mensagens;
  assert.equal(msgs.at(-2).wink, wk); assert.equal(msgs.at(-1).chamar, true);
});

test('banco de 1600 perguntas da Mary: tudo carregado nas matérias certas e nenhuma pergunta se repete para a criança', async () => {
  const porMateria = Object.fromEntries(db.prepare("SELECT materia, COUNT(*) n FROM criancas_perguntas WHERE id LIKE 'arq.%' AND ativo = 1 GROUP BY materia").all().map(r => [r.materia, r.n]));
  for (const m of ['ciencias', 'matematica', 'historia', 'geografia', 'ingles', 'portugues', 'espanhol', 'atualidades']) assert.equal(porMateria[m], 200, m);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM criancas_perguntas WHERE origem = 'banco' AND id NOT LIKE 'arq.%' AND id NOT LIKE 'arq2.%' AND materia = 'historia' AND ativo = 1").get().n, 0, 'as antigas da mesma matéria saem de uso');
  assert.ok(db.prepare("SELECT COUNT(*) n FROM criancas_perguntas WHERE materia = 'anime' AND ativo = 1").get().n > 0, 'anime continua');
  assert.equal(db.prepare("SELECT enunciado FROM criancas_perguntas WHERE id = 'arq.GEO-046'").get().enunciado, 'Qual é a capital do Paquistão?');
  assert.equal(db.prepare("SELECT COUNT(*) n FROM criancas_perguntas WHERE enunciado LIKE '%(Questão%'").get().n, 0);
  const mary = await admin();
  await mary.post('/api/criancas/admin/contas', { nome: 'Vivi', usuario: 'vivizinha', senha: 'girafa123', nivel: 3 });
  const k = agent(); await k.post('/api/criancas/entrar', { usuario: 'vivizinha', senha: 'girafa123' });
  const vistas = new Set();
  // nível 3 também tem as do quiz de 11 a 14 anos (arq2.)
  // (perguntas iguais no texto e nas alternativas contam uma vez só, como no sorteio)
  const total = new Set(db.prepare("SELECT enunciado, opcoes FROM criancas_perguntas WHERE materia = 'atualidades' AND ativo = 1").all().map(q => q.enunciado.toLowerCase() + '|' + [...JSON.parse(q.opcoes)].sort().join('|'))).size;
  for (let i = 0; i < total; i++) {
    const r = await k.get('/api/criancas/pergunta?materia=atualidades');
    assert.equal(r.status, 200, 'pergunta ' + i);
    const q = r.data.pergunta;
    assert.ok(!vistas.has(q.id), 'repetiu ' + q.id); vistas.add(q.id);
    await k.post('/api/criancas/responder', { id: q.id, resposta: q.opcoes[0] });
  }
  assert.equal(vistas.size, total);
  const fim = await k.get('/api/criancas/pergunta?materia=atualidades');
  assert.equal(fim.status, 404); assert.match(fim.data.error, /respondeu todas/);
});

test('chamada de vídeo e voz: o servidor só repassa sinais entre quem já conversa', async () => {
  const mary = await admin();
  const lua = (await mary.post('/api/criancas/admin/contas', { nome: 'Lua', usuario: 'lua', senha: 'estrela12', nivel: 1 })).data.conta;
  const sol = (await mary.post('/api/criancas/admin/contas', { nome: 'Sol', usuario: 'sol', senha: 'raios123', nivel: 1 })).data.conta;
  const kLua = agent(); await kLua.post('/api/criancas/entrar', { usuario: 'lua', senha: 'estrela12' });
  const kSol = agent(); await kSol.post('/api/criancas/entrar', { usuario: 'sol', senha: 'raios123' });
  await mary.get('/api/criancas/conversas'); await kLua.get('/api/criancas/conversas'); // ficam online
  // a Lua chama a Tia Mary; a Mary recebe a oferta com quem chamou
  assert.equal((await kLua.post('/api/criancas/conversas/_sinal', { para: 'tia-mary', tipo: 'oferta', id: 'c1', video: true, dados: { type: 'offer', sdp: 'v=0' } })).status, 200);
  const recebidos = (await mary.get('/api/criancas/conversas/_sinal')).data;
  assert.equal(recebidos.sinais.length, 1);
  assert.deepEqual([recebidos.sinais[0].de, recebidos.sinais[0].tipo, recebidos.sinais[0].video], [lua.id, 'oferta', true]);
  assert.ok(recebidos.ice.length >= 1, 'manda os servidores STUN');
  assert.equal((await mary.get('/api/criancas/conversas/_sinal')).data.sinais.length, 0, 'cada sinal é entregue uma vez');
  // a Mary responde; a Lua recebe
  await mary.post('/api/criancas/conversas/_sinal', { para: lua.id, tipo: 'resposta', id: 'c1', dados: { type: 'answer', sdp: 'v=0' } });
  assert.equal((await kLua.get('/api/criancas/conversas/_sinal')).data.sinais[0].de, 'tia-mary');
  // crianças que não são amigas não se chamam; sinal desconhecido é recusado
  assert.equal((await kLua.post('/api/criancas/conversas/_sinal', { para: sol.id, tipo: 'oferta', id: 'c2', dados: {} })).status, 404);
  assert.equal((await kLua.post('/api/criancas/conversas/_sinal', { para: 'tia-mary', tipo: 'qualquer', id: 'c3' })).status, 400);
  // ninguém fora do bate-papo usa a rota
  assert.equal((await agent().post('/api/criancas/conversas/_sinal', { para: 'tia-mary', tipo: 'oferta', id: 'c4' })).status, 403);
  void kSol;
});

test('quiz de 11 a 14 anos entra no nível 3 (sem as perguntas só para 15 e 16)', () => {
  const n = db.prepare("SELECT COUNT(*) n FROM criancas_perguntas WHERE id LIKE 'arq2.%' AND nivel = 3 AND ativo = 1").get().n;
  assert.equal(n, 1300);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM criancas_perguntas WHERE id LIKE 'arq2.%' AND nivel <> 3").get().n, 0);
});
