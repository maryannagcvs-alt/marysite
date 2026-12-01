// Copiadora MA RY (The Mary City). Pergunta do lugar: "O que posso utilizar?"
// Não tem repositório próprio: lê o que JÁ foi aprovado e liberado em outros módulos e oferece copiar ou baixar.
// · Legendas, CTAs, hashtags e roteiros: conteúdos do calendário editorial que já passaram pela aprovação (agendado em diante).
// · Artes aprovadas e stories: entregas do projeto com decisão "Aprovado"/"Amei!" do cliente (versão atual).
// · Materiais: arquivos de apoio que a MA RY disponibilizou no projeto.
// · Documentos: os do próprio cliente já liberados (Central Jurídica e Meu Arquivo), abertos no lugar de origem.
// Nada interno: só o título público do conteúdo (titulo_cliente), nunca objetivo, referências ou notas.
import { fail, sendJson } from './http.js';
import { requireProject, projectView } from './projects.js';

const APROVADO = ['agendado', 'publicado', 'monitoramento', 'analisado'];
const consulta = (db, sql, ...a) => { try { return db.prepare(sql).all(...a); } catch { return []; } };

export function copias(db, p, user) {
  const v = projectView(p, user), pid = p.row.id, itens = [];
  const url = f => f.asset || `/api/file/${pid}/${f.id}`;
  const entregas = (v.files || []).filter(f => f.delivery && !f.superseded && !(v.files || []).some(n => n.previous === f.id));
  const conteudos = consulta(db, "SELECT * FROM os_conteudos WHERE projeto_id = ? AND etapa IN ('agendado','publicado','monitoramento','analisado') ORDER BY data DESC", pid).map(c => ({ ...c, dados: JSON.parse(c.dados || '{}') }));
  for (const c of conteudos) {
    const d = c.dados, titulo = d.titulo_cliente || [c.formato, c.data ? c.data.split('-').reverse().join('/') : ''].filter(Boolean).join(' · ');
    const base = { conteudo: c.id, titulo, formato: c.formato, plataforma: c.plataforma, data: c.data || '' };
    if (d.legenda) itens.push({ ...base, id: 'leg:' + c.id, tipo: 'legenda', texto: d.legenda, extras: [d.cta && 'CTA: ' + d.cta, d.hashtags].filter(Boolean).join('\n') });
    if (d.roteiro) itens.push({ ...base, id: 'rot:' + c.id, tipo: 'roteiro', texto: d.roteiro });
  }
  const porArquivo = new Map(conteudos.filter(c => c.arquivo_id).map(c => [c.arquivo_id, c]));
  for (const f of entregas.filter(f => ['Aprovado', 'Destaque'].includes(f.status))) {
    const c = porArquivo.get(f.id), stories = f.material === 'stories' || c?.formato === 'Stories';
    itens.push({ id: 'arte:' + f.id, tipo: stories ? 'stories' : 'arte', titulo: c?.dados.titulo_cliente || f.name, arquivo: { nome: f.name, url: url(f), mime: f.type || '' }, data: String(f.decidedAt || f.at || '').slice(0, 10), versao: f.version || 1 });
  }
  for (const f of (v.files || []).filter(f => !f.delivery && f.by === 'MA RY' && !f.revisao))
    itens.push({ id: 'mat:' + f.id, tipo: 'material', titulo: f.name, arquivo: { nome: f.name, url: url(f), mime: f.type || '', link: f.type === 'link' }, data: String(f.at || '').slice(0, 10) });
  if (p.row.client_id && user.role !== 'admin' ? p.row.client_id === user.id : true) {
    const cid = p.row.client_id;
    for (const dct of consulta(db, "SELECT id, titulo, estado FROM jur_documentos WHERE cliente_id = ? AND estado IN ('assinado','respondido') ORDER BY rowid DESC", cid))
      itens.push({ id: 'jur:' + dct.id, tipo: 'documento', titulo: dct.titulo, detalhe: 'Documentos e Autorizações', abrir: 'documentos' });
    for (const dct of consulta(db, "SELECT id, titulo FROM documentos WHERE cliente_id = ? AND COALESCE(substituido,0) = 0 AND COALESCE(estado,'') NOT IN ('em_elaboracao') ORDER BY enviado_em DESC", cid))
      itens.push({ id: 'doc:' + dct.id, tipo: 'documento', titulo: dct.titulo, detalhe: 'Meu Arquivo', abrir: 'arquivo' });
  }
  const tipos = [['legenda', 'Legendas'], ['roteiro', 'Roteiros'], ['arte', 'Artes aprovadas'], ['stories', 'Stories'], ['material', 'Materiais'], ['documento', 'Documentos']].map(([id, nome]) => ({ id, nome, total: itens.filter(i => i.tipo === id).length }));
  return { projeto: { id: pid, titulo: v.title }, itens, tipos, total: itens.length };
}

export function createCopiadora(db) {
  return {
    async handle(ctx) {
      const { req, res, user, url } = ctx;
      if (!url.pathname.startsWith('/api/copiadora/')) return false;
      if (!user) fail(401, 'Entre na Área do Cliente.');
      if (req.method !== 'GET') fail(405, 'A Copiadora só mostra o que já foi liberado.');
      const p = requireProject(db, user, decodeURIComponent(url.pathname.slice('/api/copiadora/'.length).split('/')[0] || ''));
      sendJson(res, 200, copias(db, p, user));
      return true;
    },
  };
}
