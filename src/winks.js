// Biblioteca de Winks (animações no estilo dos mensageiros dos anos 2000).
// Tipos: "nativo" (animações originais da MA RY feitas em código), "imagem" (GIF/WebP/PNG animado),
// "video" (MP4/WebM) e "swf" (Flash antigo, tocado pelo Ruffle numa página isolada, só depois de testado).
import fs from 'node:fs';
import { newId, now, audit } from './db.js';
import { fail, readBody, sendFile, sendHtml } from './http.js';
import { saveUpload, uploadPath, deleteUpload, MB, AUDIO } from './storage.js';

export const RUFFLE_URL = 'https://unpkg.com/@ruffle-rs/ruffle@0.7.1/ruffle.js';
const IMAGENS = ['image/gif', 'image/webp', 'image/png'];
const VIDEOS = ['video/mp4', 'video/webm'];
const CATEGORIAS = ['Amor', 'Divertidos', 'Comemoração', 'Saudação', 'Clássicos', 'Outros'];

// Animações originais da MA RY (código em public/assets/winks.js). Não dependem de arquivo de terceiros.
const NATIVOS = [
  { nativo: 'coracoes', nome: 'Chuva de corações', categoria: 'Amor', duracao: 3200, intenso: 0 },
  { nativo: 'beijinho', nome: 'Beijinho estalado', categoria: 'Amor', duracao: 2600, intenso: 0 },
  { nativo: 'glitter', nome: 'Explosão de glitter', categoria: 'Comemoração', duracao: 3000, intenso: 0 },
  { nativo: 'tremida', nome: 'Tremidinha', categoria: 'Divertidos', duracao: 1800, intenso: 1 },
  { nativo: 'oi', nome: 'Oiii!', categoria: 'Saudação', duracao: 2600, intenso: 0 },
  // Telefone grandão no meio da tela; toca o som cadastrado no wink por 5 segundos. Não vai para as assistentes.
  { nativo: 'ligacao', nome: 'Ligação', categoria: 'Divertidos', duracao: 5000, intenso: 0, ia: 0 },
];

/** Tipo real pelo conteúdo: complementa o sniff geral com vídeo e SWF. */
function sniffWink(buf) {
  const sig = buf.subarray(0, 3).toString('latin1');
  if (['FWS', 'CWS', 'ZWS'].includes(sig)) return 'application/x-shockwave-flash';
  if (buf.subarray(4, 8).toString() === 'ftyp') return 'video/mp4';
  if (buf.subarray(0, 4).toString('hex') === '1a45dfa3') return 'video/webm';
  if (buf.subarray(0, 4).toString('hex') === '47494638') return 'image/gif';
  if (buf.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') return 'image/png';
  if (buf.subarray(0, 4).toString() === 'RIFF' && buf.subarray(8, 12).toString() === 'WEBP') return 'image/webp';
  return null;
}

export function createWinks({ db, dataDir, lixeira }) {
  db.exec(`CREATE TABLE IF NOT EXISTS winks (
    id TEXT PRIMARY KEY, nome TEXT NOT NULL, categoria TEXT NOT NULL DEFAULT 'Outros', tipo TEXT NOT NULL CHECK (tipo IN ('nativo','imagem','video','swf')),
    nativo TEXT, upload_id TEXT, mime TEXT, som_upload_id TEXT, duracao INTEGER NOT NULL DEFAULT 3000,
    intenso INTEGER NOT NULL DEFAULT 0, ia INTEGER NOT NULL DEFAULT 0, ativo INTEGER NOT NULL DEFAULT 0,
    swf_teste TEXT NOT NULL DEFAULT 'pendente', licenca TEXT NOT NULL DEFAULT '', ordem INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL)`);
  const jaCriados = (() => { const r = db.prepare("SELECT valor FROM configuracoes WHERE chave = 'winks_nativos'").get(); return new Set(r ? JSON.parse(r.valor) : db.prepare('SELECT nativo FROM winks WHERE nativo IS NOT NULL').all().map(x => x.nativo)); })();
  for (const [i, n] of NATIVOS.entries()) {
    if (!jaCriados.has(n.nativo) && !db.prepare('SELECT 1 FROM winks WHERE nativo = ?').get(n.nativo))
      db.prepare("INSERT INTO winks (id, nome, categoria, tipo, nativo, duracao, intenso, ia, ativo, swf_teste, licenca, ordem, created_at) VALUES (?, ?, ?, 'nativo', ?, ?, ?, ?, 1, 'nao_se_aplica', ?, ?, ?)")
        .run(newId(), n.nome, n.categoria, n.nativo, n.duracao, n.intenso, n.ia ?? (n.intenso ? 0 : 1), 'Criação original da MA RY (animação feita em código para este site).', i, now());
    jaCriados.add(n.nativo);
  }
  db.prepare("INSERT INTO configuracoes (chave, valor) VALUES ('winks_nativos', ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor").run(JSON.stringify([...jaCriados]));
  // Scraps podem levar um wink (passa pela mesma aprovação do recado).
  if (!db.prepare('PRAGMA table_info(scraps)').all().some(c => c.name === 'wink_id')) db.exec('ALTER TABLE scraps ADD COLUMN wink_id TEXT');
  const cfgGet = () => { const r = db.prepare("SELECT valor FROM configuracoes WHERE chave = 'winks'").get(); return { scraps: false, somMensagem: null, somAtencao: null, somInicio: null, somSaida: null, somOnline: null, ...(r ? JSON.parse(r.valor) : {}) }; };
  const cfgSet = v => db.prepare("INSERT INTO configuracoes (chave, valor) VALUES ('winks', ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor").run(JSON.stringify(v));

  const publico = w => ({ id: w.id, nome: w.nome, categoria: w.categoria, tipo: w.tipo, nativo: w.nativo || null, duracao: w.duracao, intenso: Boolean(w.intenso),
    arquivo: w.upload_id ? `/api/winks/arquivo/${w.id}?v=${w.upload_id.slice(0, 8)}` : null, som: w.som_upload_id ? `/api/winks/som/${w.id}?v=${w.som_upload_id.slice(0, 8)}` : null });
  const ativos = () => db.prepare("SELECT * FROM winks WHERE ativo = 1 AND (tipo <> 'swf' OR swf_teste = 'ok') ORDER BY ordem, nome").all();

  /** Wink que pode ser usado agora (ativo e, se SWF, aprovado no teste). */
  function valido(id, { paraIA = false } = {}) {
    if (!/^[0-9a-f-]{36}$/.test(String(id || ''))) return null;
    const w = db.prepare('SELECT * FROM winks WHERE id = ?').get(String(id));
    if (!w || !w.ativo || (w.tipo === 'swf' && w.swf_teste !== 'ok') || (paraIA && (!w.ia || w.intenso))) return null;
    return w;
  }
  const permitidosIA = () => ativos().filter(w => w.ia && !w.intenso);

  async function handle(ctx, route, id, sub) {
    const { req, res, user, url } = ctx, method = req.method;
    const isAdmin = user?.role === 'admin';
    const ok = d => { res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(d)); return true; };

    if (route === 'winks' && !id && method === 'GET') return ok({ items: ativos().map(publico), scraps: cfgGet().scraps, somMensagem: Boolean(cfgGet().somMensagem), somAtencao: Boolean(cfgGet().somAtencao), somInicio: Boolean(cfgGet().somInicio), somSaida: Boolean(cfgGet().somSaida), somOnline: Boolean(cfgGet().somOnline) });

    // Som de nova mensagem enviado pela administradora (se não houver, o site usa um som próprio gerado no navegador).
    const SONS = { 'som-mensagem': 'somMensagem', 'som-atencao': 'somAtencao', 'som-inicio': 'somInicio', 'som-saida': 'somSaida', 'som-online': 'somOnline' };
    if (route === 'winks' && SONS[id] && method === 'GET') {
      const atual = cfgGet()[SONS[id]];
      const up = atual && db.prepare('SELECT * FROM uploads WHERE id = ?').get(atual.upload);
      if (!up) fail(404, 'Sem som personalizado.');
      sendFile(req, res, uploadPath(dataDir, up), { type: up.type, name: up.name, inline: true, headers: { 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-cache' } });
      return true;
    }

    // Arquivos: só de winks ativos (ou para a administradora, para prévia e teste).
    if (route === 'winks' && (id === 'arquivo' || id === 'som') && sub && method === 'GET') {
      const w = db.prepare('SELECT * FROM winks WHERE id = ?').get(String(sub));
      if (!w || (!isAdmin && !valido(w.id))) fail(404, 'Wink não encontrado.');
      const up = db.prepare('SELECT * FROM uploads WHERE id = ?').get(id === 'som' ? w.som_upload_id : w.upload_id);
      if (!up) fail(404, 'Arquivo não encontrado.');
      const headers = { 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; sandbox", 'Cross-Origin-Resource-Policy': 'cross-origin' };
      // O SWF é lido pelo Ruffle dentro de um iframe isolado (origem opaca), por isso precisa de CORS.
      if (w.tipo === 'swf' && id === 'arquivo') headers['Access-Control-Allow-Origin'] = '*';
      sendFile(req, res, uploadPath(dataDir, up), { type: id === 'som' ? up.type : w.mime, name: up.name, inline: true, headers });
      return true;
    }

    if (route !== 'winks-admin') return false;
    if (!isAdmin) fail(403, 'Acesso restrito à MA RY.');
    if (!id && method === 'GET') return ok({ items: db.prepare('SELECT w.*, u.name AS arquivo_nome, u.size AS arquivo_tamanho FROM winks w LEFT JOIN uploads u ON u.id = w.upload_id ORDER BY w.ordem, w.nome').all().map(w => ({ ...publico(w), ativo: Boolean(w.ativo), ia: Boolean(w.ia), swfTeste: w.swf_teste, licenca: w.licenca, ordem: w.ordem, arquivoNome: w.arquivo_nome, tamanho: w.arquivo_tamanho })), categorias: CATEGORIAS, config: cfgGet() });

    if (SONS[id] && method === 'POST') {
      const chave = SONS[id], b = await readBody(req, 2 * MB), f = b.fields || b, atual = cfgGet();
      if (f.remover) { if (atual[chave]) deleteUpload(db, dataDir, atual[chave].upload); cfgSet({ ...atual, [chave]: null }); audit(db, user.id, 'som_mensagem_removido'); return ok({ ok: true }); }
      const licenca = String(f.licenca || '').trim().slice(0, 500);
      if (!licenca || f.autorizado !== 'sim') fail(400, 'Informe a licença ou autorização de uso do som e confirme que você pode usá-lo.');
      const up = saveUpload(db, dataDir, { kind: 'winks', owner: user.id, file: b.files?.som, allowed: AUDIO, maxBytes: 1 * MB });
      if (atual[chave]) deleteUpload(db, dataDir, atual[chave].upload);
      cfgSet({ ...atual, [chave]: { upload: up.id, nome: up.name, licenca } });
      audit(db, user.id, 'som_mensagem_trocado', up.name); return ok({ ok: true });
    }
    if (id === 'config' && method === 'POST') { const b = await readBody(req); cfgSet({ ...cfgGet(), scraps: Boolean(b.scraps) }); audit(db, user.id, 'winks_config', JSON.stringify(cfgGet())); return ok(cfgGet()); }

    // Novo wink enviado pela administradora.
    if (!id && method === 'POST') {
      const b = await readBody(req, 22 * MB);
      const f = b.fields || b, files = b.files || {};
      const nome = String(f.nome || '').trim().slice(0, 60), licenca = String(f.licenca || '').trim().slice(0, 500);
      if (!nome) fail(400, 'Dê um nome ao wink.');
      if (!licenca || f.autorizado !== 'sim') fail(400, 'Informe a licença ou autorização de uso e confirme que você pode usar esta animação.');
      const arq = files.arquivo;
      if (!arq?.data?.length) fail(400, 'Selecione o arquivo da animação.');
      const mime = sniffWink(arq.data);
      const tipo = IMAGENS.includes(mime) ? 'imagem' : VIDEOS.includes(mime) ? 'video' : mime === 'application/x-shockwave-flash' ? 'swf' : null;
      if (!tipo) fail(400, 'Formato não aceito. Use GIF, WebP, PNG animado, MP4, WebM ou SWF.');
      if (arq.data.length > (tipo === 'video' ? 20 : 8) * MB) fail(413, `Arquivo grande demais (máx. ${tipo === 'video' ? 20 : 8} MB).`);
      const up = saveUpload(db, dataDir, { kind: 'winks', owner: user.id, file: arq, maxBytes: 20 * MB });
      db.prepare('UPDATE uploads SET type = ? WHERE id = ?').run(mime, up.id);
      let som = null;
      if (files.som?.data?.length) som = saveUpload(db, dataDir, { kind: 'winks', owner: user.id, file: files.som, allowed: AUDIO, maxBytes: 2 * MB });
      const duracao = Math.max(1000, Math.min(15000, Math.round(Number(f.duracao) * 1000) || 4000));
      const wid = newId();
      db.prepare('INSERT INTO winks (id, nome, categoria, tipo, upload_id, mime, som_upload_id, duracao, intenso, ia, ativo, swf_teste, licenca, ordem, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,0,?,?,?,?)')
        .run(wid, nome, CATEGORIAS.includes(f.categoria) ? f.categoria : 'Outros', tipo, up.id, mime, som?.id || null, duracao, f.intenso ? 1 : 0, 0, tipo === 'swf' ? 'pendente' : 'nao_se_aplica', licenca, Number(f.ordem) || 100, now());
      audit(db, user.id, 'wink_criado', `${wid} ${tipo} ${nome}`);
      return ok({ id: wid, tipo, aviso: tipo === 'swf' ? 'Teste o SWF no Ruffle antes de ativar.' : 'Wink cadastrado desativado. Confira a prévia e ative quando quiser.' });
    }

    const w = id && db.prepare('SELECT * FROM winks WHERE id = ?').get(String(id));
    if (!w) fail(404, 'Wink não encontrado.');
    if (method !== 'POST') fail(405, 'Método não permitido.');
    const b = await readBody(req);
    if (sub === 'excluir') {
      lixeira.mover({ tipo: 'wink', titulo: 'Wink: ' + w.nome, detalhe: w.categoria, tabela: 'winks', id: w.id, por: user.id });
      audit(db, user.id, 'wink_excluido', w.id); return ok({ ok: true, aviso: 'Wink enviado para a Lixeira. Dá para restaurar por lá.' });
    }
    if (sub === 'teste') {
      if (w.tipo !== 'swf') fail(400, 'Só arquivos SWF passam pelo teste do Ruffle.');
      const r = b.resultado === 'ok' ? 'ok' : 'falhou';
      db.prepare('UPDATE winks SET swf_teste = ?, ativo = CASE WHEN ? = \'ok\' THEN ativo ELSE 0 END WHERE id = ?').run(r, r, w.id);
      audit(db, user.id, 'wink_swf_teste', `${w.id} ${r}`); return ok({ ok: true });
    }
    // Atualização dos campos e das chaves liga/desliga.
    const ativo = b.ativo === undefined ? w.ativo : (b.ativo ? 1 : 0);
    if (ativo && w.tipo === 'swf' && w.swf_teste !== 'ok') fail(400, 'Teste o SWF no Ruffle e marque "Funcionou" antes de ativar.');
    db.prepare('UPDATE winks SET nome = ?, categoria = ?, ativo = ?, ia = ?, intenso = ?, ordem = ?, licenca = ? WHERE id = ?').run(
      b.nome !== undefined ? (String(b.nome).trim().slice(0, 60) || w.nome) : w.nome,
      b.categoria !== undefined && CATEGORIAS.includes(b.categoria) ? b.categoria : w.categoria,
      ativo, b.ia === undefined ? w.ia : (b.ia ? 1 : 0), b.intenso === undefined ? w.intenso : (b.intenso ? 1 : 0),
      b.ordem === undefined ? w.ordem : (Number(b.ordem) || 0), b.licenca !== undefined ? String(b.licenca).trim().slice(0, 500) || w.licenca : w.licenca, w.id);
    audit(db, user.id, 'wink_atualizado', w.id);
    return ok({ ok: true });
  }

  /** Página isolada que toca um SWF com o Ruffle. Fica dentro de <iframe sandbox="allow-scripts">:
   *  origem opaca, sem acesso a cookies, ao site ou à rede (allowNetworking: none). */
  function paginaSwf(res, w, { admin }) {
    const src = `/api/winks/arquivo/${w.id}`;
    sendHtml(res, 200, `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>html,body{margin:0;height:100%;background:transparent;overflow:hidden}#p{width:100%;height:100%}ruffle-player,ruffle-object{width:100%;height:100%}</style></head>
<body><div id="p"></div><script>
window.RufflePlayer=window.RufflePlayer||{};window.RufflePlayer.config={autoplay:"on",unmuteOverlay:"hidden",splashScreen:false,contextMenu:"off",allowNetworking:"none",allowScriptAccess:false,upgradeToHttps:true,warnOnUnsupportedContent:false,wmode:"transparent",backgroundColor:null,letterbox:"on",logLevel:"error",openUrlMode:"deny",maxExecutionDuration:5};
</script><script src="${RUFFLE_URL}" crossorigin="anonymous"></script><script>
(function(){
try{var r=window.RufflePlayer.newest();var pl=r.createPlayer();document.getElementById("p").appendChild(pl);
pl.ruffle().load({url:${JSON.stringify(src)}}).then(function(){parent.postMessage({wink:"swf",ok:true},"*")}).catch(function(e){parent.postMessage({wink:"swf",ok:false,erro:String(e&&e.message||e)},"*")});}
catch(e){parent.postMessage({wink:"swf",ok:false,erro:String(e&&e.message||e)},"*")}})();
</script></body></html>`, {
      'Content-Security-Policy': `default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval' https://unpkg.com; connect-src 'self' https://unpkg.com; img-src data: blob:; media-src blob: data:; style-src 'unsafe-inline'; font-src https://unpkg.com data:; frame-ancestors 'self'; sandbox allow-scripts`,
    });
  }
  async function pagina(ctx) {
    const m = /^\/winks\/swf\/([0-9a-f-]{36})$/.exec(ctx.url.pathname);
    if (!m) return false;
    const w = db.prepare('SELECT * FROM winks WHERE id = ?').get(m[1]);
    const admin = ctx.user?.role === 'admin';
    if (!w || w.tipo !== 'swf' || (!admin && !valido(w.id))) fail(404, 'Wink não encontrado.');
    paginaSwf(ctx.res, w, { admin });
    return true;
  }

  return { handle, pagina, valido, permitidosIA, publico, ativos, config: cfgGet };
}
