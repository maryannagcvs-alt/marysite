// MA RY OS — Dossiê empresarial consolidado (auditoria de 30/11/2026).
// Só LÊ as entidades que já existem: não guarda nada e não cria segunda fonte de verdade.
// Cada bloco diz de onde vem (`fonte`), para a fundadora saber onde editar.
const J = v => { try { return JSON.parse(v); } catch { return null; } };
const tem = (db, t) => Boolean(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(t));
const seguro = (fn, vazio = []) => { try { return fn(); } catch { return vazio; } };

export function dossieCliente(db, uid, email = '') {
  const projetos = db.prepare('SELECT id, title, data FROM projects WHERE client_id = ? AND sample = 0').all(uid).map(r => ({ id: r.id, titulo: r.title, d: J(r.data) || {} }));
  const pids = projetos.map(p => p.id), inP = pids.map(() => '?').join(',') || "''";
  const intel = tem(db, 'os_intel_itens') ? db.prepare("SELECT tipo, titulo, texto, status, origem FROM os_intel_itens WHERE cliente_id = ? AND status != 'descartado' ORDER BY tipo, criado").all(uid) : [];
  const porTipo = (...ts) => intel.filter(i => ts.includes(i.tipo)).map(i => ({ tipo: i.tipo, titulo: i.titulo, status: i.status, origem: i.origem }));
  const leads = seguro(() => db.prepare('SELECT data FROM leads').all().map(r => J(r.data) || {}).filter(l => l.cliente_id === uid));
  const leadIds = leads.map(l => l.id).filter(Boolean);

  // entregas e tarefas visíveis ao cliente vivem no projeto (fonte da Área do Cliente); as internas, em os_tarefas
  const entregas = projetos.flatMap(p => (p.d.files || []).filter(f => f.delivery && !f.superseded).map(f => ({ projeto: p.titulo, nome: f.name, versao: f.version || 1, aprovada: Boolean(f.workflow?.approvedAt), em: f.at })));
  const tarefasCliente = projetos.flatMap(p => (p.d.tasks || []).map(t => ({ projeto: p.titulo, titulo: t.title, prazo: t.due || null, responsavel: t.responsavel || '', concluida: t.lane === 3 })));

  return {
    estrategia: {
      fonte: 'Inteligência', swot: porTipo('forca', 'fraqueza', 'oportunidade', 'ameaca'), personas: porTipo('persona'),
      dores_desejos_objecoes: porTipo('dor', 'desejo', 'objecao'), concorrentes: porTipo('concorrente'), observacoes: porTipo('nota', 'jornada'),
      diagnosticos: tem(db, 'os_intel_diag') ? db.prepare('SELECT dimensao, nota, comentario, em FROM os_intel_diag WHERE cliente_id = ?').all(uid) : [],
      oportunidades: porTipo('servico'),
      acoes: tem(db, 'os_acoes') ? db.prepare("SELECT id, titulo, status, departamento, prioridade, vinculo_tipo FROM os_acoes WHERE cliente_id = ? ORDER BY criado DESC LIMIT 30").all(uid) : [],
    },
    identidade_visual: { fonte: 'Estúdio criativo', brandkits: tem(db, 'os_criativos') ? db.prepare("SELECT id, titulo, status, versao, final, dados FROM os_criativos WHERE cliente_id = ? AND tipo = 'brandkit' AND status != 'arquivado' ORDER BY versao DESC").all(uid).map(b => ({ ...b, dados: J(b.dados) || {} })) : [],
      criativos: tem(db, 'os_criativos') ? db.prepare("SELECT tipo, COUNT(*) n, SUM(status = 'aprovado') aprovados FROM os_criativos WHERE cliente_id = ? AND status != 'arquivado' GROUP BY tipo").all(uid) : [] },
    comercial: { fonte: 'Comercial', leads: leads.map(l => ({ id: l.id, nome: l.name, etapa: l.stage, valor: l.valorEstimado || 0 })),
      propostas: leadIds.length && tem(db, 'os_propostas') ? db.prepare(`SELECT id, titulo, status, versao, total, recorrente FROM os_propostas WHERE lead_id IN (${leadIds.map(() => '?').join(',')}) ORDER BY criado DESC`).all(...leadIds) : [] },
    contratos: { fonte: 'Central Jurídica', documentos: tem(db, 'jur_documentos') ? db.prepare("SELECT id, titulo, tipo, estado, versao FROM jur_documentos WHERE cliente_id = ? ORDER BY rowid DESC LIMIT 30").all(uid) : [] },
    servicos: { fonte: 'Projetos e Financeiro', projetos: projetos.map(p => ({ id: p.id, titulo: p.titulo, servicos: p.d.services || [], contrato: p.d.contract?.summary || '' })),
      recorrencias: tem(db, 'fin_recorrencias') ? db.prepare('SELECT descricao, valor, ativo FROM fin_recorrencias WHERE cliente_id = ?').all(uid) : [] },
    execucao: { fonte: 'Projetos (cliente) e Projetos e tarefas (interno)', entregas, tarefas_cliente: tarefasCliente,
      tarefas_internas: tem(db, 'os_tarefas') ? db.prepare('SELECT id, titulo, coluna, prazo, area FROM os_tarefas WHERE cliente_id = ? ORDER BY coluna = \'concluido\', prazo').all(uid) : [] },
    conteudo: { fonte: 'Calendário editorial', conteudos: tem(db, 'os_conteudos') && pids.length ? db.prepare(`SELECT etapa, COUNT(*) n FROM os_conteudos WHERE projeto_id IN (${inP}) GROUP BY etapa`).all(...pids) : [] },
    resultados: { fonte: 'Resultados', registros: tem(db, 'os_metricas') ? db.prepare("SELECT tipo, COUNT(*) n, MAX(data) ultimo FROM os_metricas WHERE cliente_id = ? GROUP BY tipo").all(uid) : [],
      campanhas: tem(db, 'os_campanhas_ads') ? db.prepare('SELECT id, nome, plataforma, status, verba FROM os_campanhas_ads WHERE cliente_id = ? ORDER BY criado DESC').all(uid) : [] },
    relacionamento: { fonte: 'Atendimento', chamados: tem(db, 'os_tickets') ? db.prepare('SELECT numero, titulo, tipo, status, csat FROM os_tickets WHERE cliente_id = ? ORDER BY criado DESC LIMIT 20').all(uid) : [],
      nps: tem(db, 'os_nps') ? db.prepare('SELECT nota, comentario, em FROM os_nps WHERE cliente_id = ? ORDER BY em DESC LIMIT 5').all(uid) : [],
      solicitacoes: projetos.flatMap(p => (p.d.requests || []).map(r => ({ projeto: p.titulo, titulo: r.title, status: r.status, em: r.at }))).slice(-20) },
    tecnologia: { fonte: 'Desenvolvimento e Automações',
      sites: tem(db, 'os_sites') ? db.prepare('SELECT id, nome, url, situacao, dominio_vence FROM os_sites WHERE cliente_id = ?').all(uid) : [],
      assinaturas: tem(db, 'os_assinaturas') ? db.prepare('SELECT a.id, p.nome produto, a.plano, a.situacao, a.licenca_vence FROM os_assinaturas a JOIN os_produtos p ON p.id = a.produto_id WHERE a.cliente_id = ?').all(uid) : [],
      automacoes: tem(db, 'os_automacoes') ? db.prepare('SELECT id, nome, situacao, ferramenta FROM os_automacoes WHERE cliente_id = ?').all(uid) : [] },
  };
}
