// Cinema MA RY (The Mary City): onde o cliente avalia e aprova o que a MA RY produziu.
// Não tem banco próprio. Lê as entregas do projeto (as mesmas do item "Aprovações") e o calendário
// editorial (os_conteudos). A decisão é gravada pela rota de sempre (POST /api/project/:id, kind "review").
// Aprovação ≠ revisão: aqui o cliente aprova o que a MA RY fez; a revisão do que o cliente produz é outra coisa.
import { requireProject, projectView } from './projects.js';
import { fail, sendJson } from './http.js';

export const TIPOS_MATERIAL = [
  ['reels', 'Reels e vídeos'], ['carrossel', 'Carrossel'], ['stories', 'Stories'], ['feed', 'Arte para o feed'], ['legenda', 'Legenda'],
  ['campanha', 'Campanha publicitária'], ['identidade', 'Identidade visual'], ['site', 'Apresentação de site'], ['grafico', 'Material gráfico'],
];
const NOME_TIPO = Object.fromEntries(TIPOS_MATERIAL);
const DO_FORMATO = { Reels: 'reels', 'Vídeo': 'reels', Carrossel: 'carrossel', Stories: 'stories', Post: 'feed', Campanha: 'campanha' };
const PUBLICADOS = ['publicado', 'monitoramento', 'analisado'];
const ANTES_DA_APROVACAO = ['planejamento', 'copy', 'arte', 'revisao', 'aprovacao'];
const SESSOES = [
  { id: 'pre_estreia', nome: 'Pré-estreia', desc: 'Materiais aguardando a sua aprovação' },
  { id: 'em_cartaz', nome: 'Em cartaz', desc: 'Aprovados e programados' },
  { id: 'producao', nome: 'De volta à produção', desc: 'Aguardando os ajustes que você pediu' },
  { id: 'sucessos', nome: 'Grandes sucessos', desc: 'Histórico do que já foi publicado' },
  { id: 'proximos', nome: 'Próximos lançamentos', desc: 'Próximas campanhas e entregas em produção' },
];

function conteudosDo(db, projetoId) {
  try {
    return db.prepare("SELECT * FROM os_conteudos WHERE projeto_id = ? AND etapa <> 'cancelado' ORDER BY data, horario").all(projetoId)
      .map(r => ({ ...r, dados: JSON.parse(r.dados || '{}') }));
  } catch { return []; } // calendário editorial ainda não criado neste banco
}

const tipoDe = (f, c) => (f?.material && NOME_TIPO[f.material] ? f.material : null) || (c && DO_FORMATO[c.formato]) || (/^video\//.test(f?.type || '') ? 'reels' : null);

/** Monta a bilheteria só com dados reais do projeto (nada é presumido: sem decisão, fica em pré-estreia). */
export function bilheteria(db, p, user) {
  const v = projectView(p, user); // o cliente só enxerga entregas liberadas pela MA RY
  const todas = (v.files || []).filter(f => f.delivery);
  const atuais = todas.filter(f => !f.superseded && !todas.some(n => n.previous === f.id));
  const conteudos = conteudosDo(db, p.row.id);
  const porArquivo = new Map(conteudos.filter(c => c.arquivo_id).map(c => [c.arquivo_id, c]));
  const limite = Number.isInteger(v.contract?.revisoes) ? v.contract.revisoes : null;
  const sessoes = Object.fromEntries(SESSOES.map(s => [s.id, []]));
  const usadas = new Set();

  for (const f of atuais) {
    const c = porArquivo.get(f.id); if (c) usadas.add(c.id);
    const tipo = tipoDe(f, c);
    const item = {
      origem: 'entrega', id: f.id, titulo: c?.dados.titulo_cliente || f.name, arquivo: f.name, tipo, tipoNome: tipo ? NOME_TIPO[tipo] : 'Material',
      plataforma: c?.plataforma || '', data: c?.data || String(f.at || '').slice(0, 10), horario: c?.horario || '', versao: f.version || 1,
      mime: f.type || '', url: f.asset || `/api/file/${p.row.id}/${f.id}`, link: Boolean(f.link),
      legenda: c?.dados.legenda || '', cta: c?.dados.cta || '', hashtags: c?.dados.hashtags || '',
      decisao: f.status || '', comentario: f.comment || '', decididoEm: f.decidedAt || '', publicadoLink: c?.dados.link_publicado || '',
      ajusteExtra: limite !== null && (f.version || 1) - 1 >= limite, revisoesIncluidas: limite,
    };
    if (!f.status) sessoes.pre_estreia.push(item);
    else if (f.status === 'Ajuste solicitado') sessoes.producao.push(item);
    else if (c && PUBLICADOS.includes(c.etapa)) sessoes.sucessos.push({ ...item, data: c.publicado_em ? String(c.publicado_em).slice(0, 10) : item.data });
    else sessoes.em_cartaz.push({ ...item, programado: c?.etapa === 'agendado' });
  }
  // Conteúdos do calendário sem entrega para aprovar aqui (aprovação externa, ou ainda em produção)
  const hoje = new Date().toISOString().slice(0, 10);
  for (const c of conteudos) {
    if (usadas.has(c.id) || c.etapa === 'ideia') continue; // ideia solta do banco não é lançamento
    const tipo = DO_FORMATO[c.formato] || null;
    const item = { origem: 'calendario', id: c.id, titulo: c.dados.titulo_cliente || [c.formato, c.data ? c.data.split('-').reverse().slice(0, 2).join('/') : ''].filter(Boolean).join(' · ') || 'Conteúdo', tipo, tipoNome: tipo ? NOME_TIPO[tipo] : c.formato || 'Material',
      plataforma: c.plataforma || '', data: c.data || '', horario: c.horario || '', publicadoLink: c.dados.link_publicado || '' };
    if (PUBLICADOS.includes(c.etapa)) sessoes.sucessos.push({ ...item, data: c.publicado_em ? String(c.publicado_em).slice(0, 10) : item.data });
    else if (c.etapa === 'agendado') sessoes.em_cartaz.push({ ...item, programado: true });
    else if (c.etapa === 'ajustes') sessoes.producao.push(item);
    else if (ANTES_DA_APROVACAO.includes(c.etapa) && (!c.data || c.data >= hoje)) sessoes.proximos.push({ ...item, etapa: c.etapa === 'aprovacao' ? 'Chega em breve para aprovação' : 'Em produção' });
  }
  const ordem = (a, b) => String(a.data).localeCompare(String(b.data));
  sessoes.pre_estreia.sort(ordem); sessoes.em_cartaz.sort(ordem); sessoes.proximos.sort(ordem); sessoes.producao.sort(ordem);
  sessoes.sucessos.sort((a, b) => ordem(b, a));
  return {
    projeto: { id: p.row.id, titulo: v.title }, podeDecidir: user.role !== 'admin' && !p.row.sample,
    sessoes: SESSOES.map(s => ({ ...s, itens: sessoes[s.id] })), tipos: TIPOS_MATERIAL,
  };
}

export function createCinema(db) {
  return {
    async handle(ctx) {
      const { req, res, user, url } = ctx;
      if (!url.pathname.startsWith('/api/cinema/')) return false;
      if (!user) fail(401, 'Entre na Área do Cliente.');
      if (req.method !== 'GET') fail(405, 'Use a rota do projeto para decidir.');
      const id = decodeURIComponent(url.pathname.slice('/api/cinema/'.length).split('/')[0] || '');
      const p = requireProject(db, user, id);
      sendJson(res, 200, bilheteria(db, p, user));
      return true;
    },
  };
}
