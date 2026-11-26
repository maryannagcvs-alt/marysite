// MA RY QUEST: o mapa mensal de progresso usa SÓ os dados reais do projeto.
// Missões = entregas contratadas no mês (regras de entrega do contrato: mensais e semanais).
// Missão concluída = entrega registrada pela MA RY naquele período (check do contrato).
// Entregas aguardando a decisão do cliente vêm do fluxo de aprovação que já existe.
// Não existe segundo cadastro de posts: nada aqui é gravado, tudo é calculado na hora.

const mondayOf = iso => { const x = new Date(iso + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7)); return x.toISOString().slice(0, 10); };
const ultimoDia = mes => { const [a, m] = mes.split('-').map(Number); return new Date(Date.UTC(a, m, 0)).getUTCDate(); };
const TIPOS = [[/stor/i, 'story'], [/reel|v[ií]deo/i, 'reel'], [/carross/i, 'carrossel'], [/campanha/i, 'campanha'], [/post|publica|arte|feed/i, 'post']];
const tipoDe = titulo => (TIPOS.find(([re]) => re.test(titulo || '')) || [, 'entrega'])[1];

export function questDoMes(d, mes) {
  const c = d.contract || {}, checks = c.checks || [];
  const inicioMes = mes + '-01', fimMes = mes + '-' + String(ultimoDia(mes)).padStart(2, '0');
  const missoes = [];
  for (const rule of c.rules || []) {
    if (rule.active === false || !['monthly', 'weekly'].includes(rule.cadence)) continue;
    const q = Number(rule.quantity) || 0, tipo = tipoDe(rule.title);
    const periodos = [];
    if (rule.cadence === 'monthly') { if (!c.start || c.start.slice(0, 7) <= mes) if (!c.end || c.end.slice(0, 7) >= mes) periodos.push({ period: mes, prazo: mes + '-' + String(Math.min(Number(rule.dueDay) || ultimoDia(mes), ultimoDia(mes))).padStart(2, '0') }); }
    else for (let s = mondayOf(inicioMes); s <= fimMes; ) {
      const due = new Date(s + 'T00:00:00Z'); due.setUTCDate(due.getUTCDate() + (Number(rule.dueDay) || 7) - 1);
      const dueIso = due.toISOString().slice(0, 10);
      if (dueIso >= inicioMes && dueIso <= fimMes && (!c.start || dueIso >= c.start) && (!c.end || dueIso <= c.end)) periodos.push({ period: s, prazo: dueIso });
      const n = new Date(s + 'T00:00:00Z'); n.setUTCDate(n.getUTCDate() + 7); s = n.toISOString().slice(0, 10);
    }
    for (const { period, prazo } of periodos) for (let slot = 1; slot <= q; slot++) {
      const ck = checks.find(k => k.ruleId === rule.id && k.period === period && k.slot === slot);
      missoes.push({ id: `${rule.id}:${period}:${slot}`, titulo: rule.title, tipo, numero: slot, quantidade: q, periodo: period, prazo, concluida: Boolean(ck), concluidaEm: ck?.doneAt || null });
    }
  }
  missoes.sort((a, b) => a.prazo.localeCompare(b.prazo) || a.titulo.localeCompare(b.titulo) || a.numero - b.numero);
  // ordem do caminho: concluídas primeiro (na ordem em que foram feitas), depois as que faltam por prazo
  const feitas = missoes.filter(m => m.concluida).sort((a, b) => String(a.concluidaEm).localeCompare(String(b.concluidaEm)));
  const faltam = missoes.filter(m => !m.concluida);
  const ordem = [...feitas, ...faltam];
  const aguardando = (d.files || []).filter(f => f.delivery && !f.superseded && f.workflow?.approvedAt && !f.status)
    .map(f => ({ id: f.id, nome: f.name, versao: f.version || 1, enviadaEm: f.workflow.approvedAt }));
  const ajustes = (d.files || []).filter(f => f.delivery && !f.superseded && f.status === 'Ajuste solicitado').map(f => ({ id: f.id, nome: f.name, versao: f.version || 1 }));
  const aprovados = (d.files || []).filter(f => f.delivery && !f.superseded && f.status === 'Aprovado' && f.decidedAt)
    .sort((x, y) => String(y.decidedAt).localeCompare(String(x.decidedAt))).slice(0, 3).map(f => ({ id: f.id, nome: f.name, em: f.decidedAt }));
  const datas = [...checks.map(k => k.doneAt), ...(d.files || []).flatMap(f => [f.at, f.workflow?.approvedAt, f.decidedAt])].filter(Boolean).sort();
  const [a, m] = mes.split('-').map(Number), prox = new Date(Date.UTC(a, m, 1));
  return {
    mes, titulo: d.title || '', missoes: ordem, total: ordem.length, concluidas: feitas.length,
    atual: faltam.length ? ordem.indexOf(faltam[0]) : ordem.length,
    completo: ordem.length > 0 && faltam.length === 0,
    aguardandoAprovacao: aguardando, ajustesPedidos: ajustes, aprovadosRecentes: aprovados,
    ultimaAtualizacao: datas[datas.length - 1] || null,
    proximoMes: prox.toISOString().slice(0, 7),
    semContrato: ordem.length === 0,
  };
}
