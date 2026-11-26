// Mensagens Mary ↔ cliente: conversa humana, privada por projeto, com não lidas e leitura.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../server.js';
import { createUser } from '../src/auth.js';
import zlib from 'node:zlib';

// PNG de verdade, quadrado rosa (a foto de perfil precisa ter pelo menos 64 px)
function pngRosa(n) {
  const crcT = Array.from({ length: 256 }, (_, k) => { let c = k; for (let i = 0; i < 8; i++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = b => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const bloco = (tipo, dados) => { const t = Buffer.from(tipo), l = Buffer.alloc(4), c = Buffer.alloc(4); l.writeUInt32BE(dados.length); c.writeUInt32BE(crc(Buffer.concat([t, dados]))); return Buffer.concat([l, t, dados, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(n, 0); ihdr.writeUInt32BE(n, 4); ihdr[8] = 8; ihdr[9] = 2;
  const linha = Buffer.concat([Buffer.from([0]), Buffer.from(Array.from({ length: n }, () => [251, 7, 144]).flat())]);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloco('IHDR', ihdr), bloco('IDAT', zlib.deflateSync(Buffer.concat(Array(n).fill(linha)))), bloco('IEND', Buffer.alloc(0))]);
}

let server, db, base, dataDir, pid;
before(async () => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mary-msg-'));
  ({ server, db } = createApp({ dataDir }));
  await new Promise(r => server.listen(0, r));
  base = 'http://localhost:' + server.address().port;
  createUser(db, { email: 'mary@teste.com', role: 'admin', password: 'senha-da-mary-123' });
  createUser(db, { email: 'ana@teste.com', role: 'client', password: 'senha-da-ana-123' });
  createUser(db, { email: 'bia@teste.com', role: 'client', password: 'senha-da-bia-123' });
});
after(() => { server.close(); db.close(); fs.rmSync(dataDir, { recursive: true, force: true }); });

function agent() {
  let cookie = '';
  const call = async (method, p, body) => {
    const headers = { Origin: base }; if (cookie) headers.Cookie = cookie;
    if (body) headers['Content-Type'] = 'application/json';
    const res = await fetch(base + p, { method, headers, body: body ? JSON.stringify(body) : undefined });
    const set = res.headers.get('set-cookie'); if (set) cookie = set.split(';')[0];
    return { status: res.status, data: await res.json().catch(() => null) };
  };
  return { get: p => call('GET', p), post: (p, b = {}) => call('POST', p, b) };
}
async function entrar(email, senha) { const a = agent(); assert.equal((await a.post('/api/login', { email, password: senha })).status, 200); return a; }

test('cliente escreve, Mary vê na caixa de entrada como não lida e responde', async () => {
  const mary = await entrar('mary@teste.com', 'senha-da-mary-123');
  pid = (await mary.post('/api/projects', { title: 'Social da Ana', email: 'ana@teste.com' })).data.id;
  const ana = await entrar('ana@teste.com', 'senha-da-ana-123');
  assert.deepEqual((await ana.get('/api/project/' + pid)).data.mensagens, []);
  assert.equal((await ana.post('/api/project/' + pid, { kind: 'mensagem', texto: 'Oi Mary! Posso mandar as fotos?' })).status, 200);
  const caixa = await mary.get('/api/mensagens');
  assert.equal(caixa.status, 200);
  const conv = caixa.data.items.find(i => i.projetoId === pid);
  assert.equal(conv.naoLidas, 1);
  assert.equal(conv.ultima.de, 'cliente');
  // Mary lê e responde
  assert.equal((await mary.post('/api/project/' + pid, { kind: 'mensagens_lidas' })).status, 200);
  assert.equal((await mary.get('/api/mensagens')).data.items.find(i => i.projetoId === pid).naoLidas, 0);
  assert.equal((await mary.post('/api/project/' + pid, { kind: 'mensagem', texto: 'Pode sim! 💗' })).status, 200);
  const vistas = (await ana.get('/api/project/' + pid)).data.mensagens;
  assert.equal(vistas.length, 2);
  assert.equal(vistas[0].de, 'cliente'); assert.ok(vistas[0].lidaEm, 'a mensagem da cliente ficou como lida pela Mary');
  assert.equal(vistas[1].de, 'mary'); assert.equal(vistas[1].autor, 'Mary'); assert.equal(vistas[1].lidaEm, null);
});

test('mensagem vazia é recusada e anexo precisa existir no projeto', async () => {
  const ana = await entrar('ana@teste.com', 'senha-da-ana-123');
  assert.equal((await ana.post('/api/project/' + pid, { kind: 'mensagem', texto: '   ' })).status, 400);
  assert.equal((await ana.post('/api/project/' + pid, { kind: 'mensagem', texto: 'veja', arquivo: 'nao-existe' })).status, 404);
});

test('outra cliente não lê nem escreve na conversa da Ana, e não abre a caixa de entrada', async () => {
  const bia = await entrar('bia@teste.com', 'senha-da-bia-123');
  assert.equal((await bia.get('/api/project/' + pid)).status, 404);
  assert.equal((await bia.post('/api/project/' + pid, { kind: 'mensagem', texto: 'invadindo' })).status, 404);
  assert.equal((await bia.get('/api/mensagens')).status, 403);
});

// ---------- Ao vivo: /api/conversa ----------
test('ao vivo: conversa só reenvia as mensagens quando algo mudou, e o "lida" atualiza sozinho', async () => {
  const mary = await entrar('mary@teste.com', 'senha-da-mary-123');
  const ana = await entrar('ana@teste.com', 'senha-da-ana-123');
  const r1 = await ana.get('/api/conversa/' + pid);
  assert.equal(r1.status, 200);
  assert.ok(Array.isArray(r1.data.mensagens) && r1.data.mensagens.length >= 2);
  const r2 = await ana.get('/api/conversa/' + pid + '?v=' + encodeURIComponent(r1.data.versao));
  assert.equal(r2.data.mensagens, undefined, 'sem mudança, resposta mínima');
  assert.equal(r2.data.versao, r1.data.versao);
  // a Mary escreve: a versão muda e a Ana recebe a mensagem nova, contada como não lida
  await mary.post('/api/project/' + pid, { kind: 'mensagem', texto: 'Chegou o roteiro novo!' });
  const r3 = await ana.get('/api/conversa/' + pid + '?v=' + encodeURIComponent(r1.data.versao));
  assert.notEqual(r3.data.versao, r1.data.versao);
  assert.equal(r3.data.mensagens.at(-1).texto, 'Chegou o roteiro novo!');
  assert.ok(r3.data.naoLidas >= 1);
  // a Ana lê: do lado da Mary a versão muda e a mensagem aparece como lida (visto)
  const m1 = await mary.get('/api/conversa/' + pid);
  await ana.post('/api/project/' + pid, { kind: 'mensagens_lidas' });
  const m2 = await mary.get('/api/conversa/' + pid + '?v=' + encodeURIComponent(m1.data.versao));
  assert.ok(m2.data.mensagens, 'leitura também conta como mudança');
  assert.ok(m2.data.mensagens.at(-1).lidaEm);
});

test('ao vivo: "digitando…" aparece só para o outro lado e some quando a mensagem é enviada', async () => {
  const mary = await entrar('mary@teste.com', 'senha-da-mary-123');
  const ana = await entrar('ana@teste.com', 'senha-da-ana-123');
  assert.equal((await ana.post('/api/conversa/' + pid + '/digitando')).status, 200);
  assert.equal((await mary.get('/api/conversa/' + pid)).data.digitando, true);
  assert.equal((await ana.get('/api/conversa/' + pid)).data.digitando, false, 'a própria pessoa não vê o seu "digitando"');
  await ana.post('/api/project/' + pid, { kind: 'mensagem', texto: 'Amei!' });
  assert.equal((await mary.get('/api/conversa/' + pid)).data.digitando, false);
  await mary.post('/api/conversa/' + pid + '/digitando');
  assert.equal((await ana.get('/api/conversa/' + pid)).data.digitando, true);
  await mary.post('/api/conversa/' + pid + '/digitando', { parou: true });
  assert.equal((await ana.get('/api/conversa/' + pid)).data.digitando, false);
});

test('ao vivo: contador de não lidas e privacidade entre clientes', async () => {
  const mary = await entrar('mary@teste.com', 'senha-da-mary-123');
  const ana = await entrar('ana@teste.com', 'senha-da-ana-123');
  const bia = await entrar('bia@teste.com', 'senha-da-bia-123');
  await mary.post('/api/project/' + pid, { kind: 'mensagens_lidas' });
  await ana.post('/api/project/' + pid, { kind: 'mensagens_lidas' });
  assert.equal((await ana.get('/api/conversa')).data.naoLidas, 0);
  await mary.post('/api/project/' + pid, { kind: 'mensagem', texto: 'Mais uma coisinha' });
  const resumoAna = (await ana.get('/api/conversa')).data;
  assert.equal(resumoAna.naoLidas, 1);
  assert.equal(resumoAna.projetos[0].projetoId, pid);
  assert.equal(resumoAna.projetos[0].ultima.autor, 'Mary');
  await ana.post('/api/project/' + pid, { kind: 'mensagem', texto: 'Respondo já' });
  assert.equal((await mary.get('/api/conversa')).data.projetos.find(p => p.projetoId === pid).naoLidas, 1);
  // a Bia não vê nada da conversa da Ana: nem contador, nem conversa, nem pode fingir que digita
  const resumoBia = (await bia.get('/api/conversa')).data;
  assert.equal(resumoBia.naoLidas, 0); assert.deepEqual(resumoBia.projetos, []);
  assert.equal((await bia.get('/api/conversa/' + pid)).status, 404);
  assert.equal((await bia.post('/api/conversa/' + pid + '/digitando')).status, 404);
  // sem login, nada
  assert.equal((await agent().get('/api/conversa')).status, 401);
});

// ---------- "Fale com a Mary": wink, sticker, chamar atenção e fotos de perfil ----------
test('Fale com a Mary: sticker, chamar atenção (com limite) e wink inválido recusado', async () => {
  const mary = await entrar('mary@teste.com', 'senha-da-mary-123');
  const ana = await entrar('ana@teste.com', 'senha-da-ana-123');
  assert.equal((await ana.post('/api/project/' + pid, { kind: 'mensagem', sticker: 'mary-oi' })).status, 200);
  assert.equal((await ana.post('/api/project/' + pid, { kind: 'mensagem', sticker: '../../x' })).status, 400, 'sticker com nome estranho não vale como mensagem');
  assert.equal((await ana.post('/api/project/' + pid, { kind: 'mensagem', nudge: true })).status, 200);
  assert.equal((await ana.post('/api/project/' + pid, { kind: 'mensagem', nudge: true })).status, 429, 'chamar atenção de novo logo em seguida é barrado');
  assert.equal((await ana.post('/api/project/' + pid, { kind: 'mensagem', wink: 'nao-existe' })).status, 400);
  const ms = (await mary.get('/api/conversa/' + pid)).data.mensagens;
  const sticker = ms.find(m => m.sticker === 'mary-oi'), nudge = ms.find(m => m.nudge);
  assert.ok(sticker && sticker.de === 'cliente'); assert.ok(nudge && nudge.de === 'cliente');
  // a prévia do contador/aviso descreve o que chegou (não fica vazia)
  const resumo = (await mary.get('/api/conversa')).data.projetos.find(p => p.projetoId === pid);
  assert.equal(resumo.ultima.texto, '📳 chamou sua atenção!');
  assert.equal((await mary.get('/api/mensagens')).data.items.find(i => i.projetoId === pid).ultima.texto, '📳 chamou sua atenção!');
});

test('Fale com a Mary: foto de perfil de cada lado, só para quem participa do projeto', async () => {
  const mary = await entrar('mary@teste.com', 'senha-da-mary-123');
  const ana = await entrar('ana@teste.com', 'senha-da-ana-123');
  const bia = await entrar('bia@teste.com', 'senha-da-bia-123');
  // sem foto no perfil: vai para a imagem padrão
  const semFoto = await fetch(base + '/api/conversa/' + pid + '/foto?lado=mary', { redirect: 'manual', headers: { Cookie: (await (async () => { const r = await fetch(base + '/api/login', { method: 'POST', headers: { Origin: base, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'ana@teste.com', password: 'senha-da-ana-123' }) }); return r.headers.get('set-cookie').split(';')[0]; })()) } });
  assert.equal(semFoto.status, 302);
  assert.equal(semFoto.headers.get('location'), '/assets/mary-cabeca.webp');
  // a Ana coloca foto no perfil e a Mary passa a ver
  const fd = new FormData();
  fd.append('file', new Blob([pngRosa(64)], { type: 'image/png' }), 'eu.png');
  const login = await fetch(base + '/api/login', { method: 'POST', headers: { Origin: base, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'ana@teste.com', password: 'senha-da-ana-123' }) });
  const cookie = login.headers.get('set-cookie').split(';')[0];
  const up = await fetch(base + '/api/meu-avatar', { method: 'POST', headers: { Origin: base, Cookie: cookie }, body: fd });
  assert.equal(up.status, 200);
  const foto = await fetch(base + '/api/conversa/' + pid + '/foto?lado=cliente', { headers: { Cookie: (await (async () => { const r = await fetch(base + '/api/login', { method: 'POST', headers: { Origin: base, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'mary@teste.com', password: 'senha-da-mary-123' }) }); return r.headers.get('set-cookie').split(';')[0]; })()) } });
  assert.equal(foto.status, 200);
  assert.match(foto.headers.get('content-type'), /image\/png/);
  // outra cliente não vê a foto de quem não é do projeto dela
  assert.equal((await bia.get('/api/conversa/' + pid + '/foto?lado=cliente')).status, 404);
});
