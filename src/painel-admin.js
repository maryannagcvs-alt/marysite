// "Meu Painel" da administradora: números reais tirados do banco, cada um levando à janela certa.
// Só lê (não grava nada). Sem dado, o widget mostra zero e diz o que significa: nada de número inventado.

const hojeISO = () => new Date().toISOString().slice(0, 10);
const mondayOf = d => { const x = new Date(d + 'T00:00:00Z'); const dia = (x.getUTCDay() + 6) % 7; x.setUTCDate(x.getUTCDate() - dia); return x.toISOString().slice(0, 10); };
const somaDias = (iso, n) => { const x = new Date(iso + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const reais = n => (Number(n) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export function painelAdmin(db) {
  const hoje = hojeISO(), semana = mondayOf(hoje), mes = hoje.slice(0, 7), daqui7 = somaDias(hoje, 7);
  const projetos = db.prepare('SELECT p.id, p.title, p.data, u.email FROM projects p LEFT JOIN users u ON u.id = p.client_id WHERE p.sample = 0').all()
    .map(r => { let d = {}; try { d = JSON.parse(r.data); } catch {} return { ...r, d }; });

  let naoLidas = 0, aguardandoCliente = 0, ajustes = 0, solicitacoes = 0, contratadas = 0, feitas = 0, prazoPerto = 0;
  const porCliente = [];
  for (const { d, title, id } of projetos) {
    naoLidas += (d.mensagens || []).filter(m => m.de === 'cliente' && !m.lidaEm).length;
    for (const f of d.files || []) {
      if (!f.delivery || f.superseded) continue;
      if (f.workflow?.approvedAt && !f.status) aguardandoCliente++;
      if (f.status === 'Ajuste solicitado') ajustes++;
    }
    solicitacoes += (d.requests || []).filter(r => r.status !== 'Concluída').length;
    const c = d.contract || {};
    const ativo = c.start && c.start <= hoje && (!c.end || c.end >= hoje);
    let qtd = 0, ok = 0;
    for (const rule of c.rules || []) {
      if (rule.active === false || !ativo || !['weekly', 'monthly'].includes(rule.cadence)) continue;
      const period = rule.cadence === 'weekly' ? semana : mes, q = Number(rule.quantity) || 0;
      qtd += q; ok += Math.min(q, (c.checks || []).filter(k => k.ruleId === rule.id && k.period === period).length);
      if (rule.cadence === 'monthly' && rule.dueDay) { const due = mes + '-' + String(rule.dueDay).padStart(2, '0'); if (due >= hoje && due <= daqui7 && ok < qtd) prazoPerto++; }
    }
    contratadas += qtd; feitas += ok;
    if (qtd) porCliente.push({ projetoId: id, titulo: title, contratadas: qtd, feitas: ok, faltam: qtd - ok });
  }

  const vencido = db.prepare("SELECT COUNT(*) n, COALESCE(SUM(valor),0) s FROM fin_lancamentos WHERE tipo = 'receber' AND pago_em IS NULL AND vencimento < ?").get(hoje);
  const proximos = db.prepare("SELECT COUNT(*) n, COALESCE(SUM(valor),0) s FROM fin_lancamentos WHERE tipo = 'receber' AND pago_em IS NULL AND vencimento BETWEEN ? AND ?").get(hoje, daqui7);
  const recebidoMes = db.prepare("SELECT COALESCE(SUM(valor),0) s FROM fin_lancamentos WHERE tipo = 'receber' AND pago_em IS NOT NULL AND substr(pago_em,1,7) = ?").get(mes);
  const reunioes = db.prepare("SELECT COUNT(*) n FROM reunioes WHERE inicio >= ? AND COALESCE(status,'') NOT IN ('cancelada','cancelado')").get(new Date().toISOString());
  const leads = db.prepare('SELECT data FROM leads').all().map(r => { try { return JSON.parse(r.data); } catch { return {}; } });
  const negociando = leads.filter(l => !['Fechado', 'Perdido'].includes(l.stage)).length;
  const semRetorno = leads.filter(l => !['Fechado', 'Perdido'].includes(l.stage) && l.nextDate && l.nextDate < hoje).length;
  const tarefas = db.prepare("SELECT COUNT(*) n FROM tarefas_agentes WHERE situacao NOT IN ('concluida','cancelada')").get();
  const atend = db.prepare('SELECT COUNT(*) n FROM atendimentos WHERE unread_admin > 0').get();
  const docs = db.prepare("SELECT COUNT(*) n FROM documentos WHERE COALESCE(substituido,0) = 0 AND visibilidade = 'confirmacao' AND confirmado_em IS NULL AND COALESCE(estado,'') != 'em_elaboracao'").get();

  const W = (id, grupo, titulo, valor, detalhe, abrir, alerta = false) => ({ id, grupo, titulo, valor, detalhe, abrir, alerta });
  return {
    geradoEm: new Date().toISOString(),
    widgets: [
      W('mensagens', 'Clientes e Comercial', 'Mensagens não lidas', naoLidas, naoLidas ? 'clientes esperando resposta' : 'nenhuma mensagem esperando', { app: 'mensagens' }, naoLidas > 0),
      W('aprovacao', 'Social Media e Criação', 'Aguardando aprovação do cliente', aguardandoCliente, 'entregas liberadas sem resposta (silêncio não é aprovação)', { janela: 'projects' }),
      W('ajustes', 'Social Media e Criação', 'Ajustes pedidos', ajustes, 'entregas que o cliente pediu para ajustar', { janela: 'projects' }, ajustes > 0),
      W('entregas', 'Social Media e Criação', 'Entregas do período', `${feitas}/${contratadas}`, contratadas ? `faltam ${contratadas - feitas} das contratadas (semana/mês atual)` : 'nenhum contrato com entregas periódicas ativo', { janela: 'projects' }),
      W('prazo', 'Central de Comando', 'Prazos nos próximos 7 dias', prazoPerto, 'entregas mensais com vencimento chegando', { janela: 'projects' }, prazoPerto > 0),
      W('solicitacoes', 'Clientes e Comercial', 'Solicitações abertas', solicitacoes, 'pedidos formais ainda não concluídos', { janela: 'projects' }),
      W('vencido', 'Financeiro', 'Recebimentos vencidos', vencido.n, vencido.n ? reais(vencido.s) + ' em atraso' : 'nada em atraso', { janela: 'financeiro' }, vencido.n > 0),
      W('proximos', 'Financeiro', 'A receber em 7 dias', proximos.n, reais(proximos.s), { janela: 'financeiro' }),
      W('recebido', 'Financeiro', 'Recebido no mês', reais(recebidoMes.s), 'só o que foi marcado como pago', { janela: 'financeiro' }),
      W('reunioes', 'Central de Comando', 'Reuniões agendadas', reunioes.n, 'confirmadas na agenda', { janela: 'agenda' }),
      W('negociacoes', 'Clientes e Comercial', 'Negociações em andamento', negociando, semRetorno ? `${semRetorno} com retorno atrasado` : 'no CRM', { janela: 'crm' }, semRetorno > 0),
      W('tarefas', 'Central de Comando', 'Tarefas abertas', tarefas.n, 'das agentes e do sistema', { janela: 'tarefas' }),
      W('atendimentos', 'Clientes e Comercial', 'Atendimentos com novidade', atend.n, 'conversas da Nena e da Nany para ver', { janela: 'atendimentos' }, atend.n > 0),
      W('documentos', 'Clientes e Comercial', 'Documentos sem confirmação', docs.n, 'enviados ao cliente e ainda não confirmados', { janela: 'clientes' }),
    ],
    entregasPorCliente: porCliente.sort((a, b) => b.faltam - a.faltam),
  };
}
