// MA RY OS — Central de Administração dentro da The Mary City (só a administradora; o servidor confere).
// Carregado sob demanda. Abre por cima da cidade; apps do desktop (Insta em Movimento, Financeiro, CRM…)
// abrem em janelas próprias sem fechar a cidade, para trabalhar nos dois ao mesmo tempo.
(() => {
  if (window.MaryCityOS) return;
  if (!document.querySelector('link[href^="/assets/city/city-os.css"]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/assets/city/city-os.css'; document.head.append(l); }
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reais = c => ((Number(c) || 0) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const data = iso => iso ? new Date(iso.length === 10 ? iso + 'T12:00:00' : iso).toLocaleDateString('pt-BR') : '';
  const embed = window.parent !== window;
  let el, dep = 'visao', clienteSel = null, cache = {};

  async function api(path, body) {
    const r = await fetch('/api/os/' + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Error(j.error || 'Não foi possível carregar.');
    return j;
  }
  /** Abre um app do desktop numa janela própria, deixando a cidade aberta atrás. */
  function abrirApp(alvo) {
    if (!alvo) return;
    if (embed) parent.postMessage({ tipo: 'mary-city-abrir', ...alvo }, location.origin);
    else window.open('/cliente?painel=1', '_blank', 'noopener');
  }
  const aviso = t => { const a = el.querySelector('.mos-aviso'); a.textContent = t; a.hidden = !t; clearTimeout(aviso.t); aviso.t = setTimeout(() => { a.hidden = true; }, 3500); };

  function casca() {
    el = document.createElement('section');
    el.className = 'mos'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'MA RY OS — Central de Administração');
    el.innerHTML = `<header class="mos-topo"><strong>🏙️ MA RY OS <small>Central de Administração</small></strong>
      <span class="mos-acoes"><button type="button" class="city-pill" data-mos="insta" title="Abre numa janela própria; a cidade continua aberta">📸 Insta em Movimento</button><button type="button" class="city-pill" data-mos="fechar">Voltar à cidade</button></span></header>
      <div class="mos-corpo"><nav class="mos-menu" aria-label="Departamentos"></nav><main class="mos-conteudo" tabindex="-1"></main></div><div class="mos-aviso" role="status" hidden></div>`;
    document.body.append(el);
    el.addEventListener('click', clique);
    el.addEventListener('submit', enviar);
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && el && !el.hidden) fechar(); });
  }
  function fechar() { el.hidden = true; }

  function menu() {
    const deps = cache.visao?.departamentos || [];
    el.querySelector('.mos-menu').innerHTML = deps.map(d => `<button type="button" data-dep="${d.id}" class="${d.id === dep ? 'is-on' : ''}"><span>${d.icone}</span> ${esc(d.nome)}${d.pronto ? '' : d.abrir ? ' <em>↗</em>' : ` <em>fase ${d.fase}</em>`}</button>`).join('');
  }
  async function mostrar(id) {
    dep = id; menu();
    const box = el.querySelector('.mos-conteudo');
    box.innerHTML = '<p class="mos-carregando">Carregando…</p>';
    try {
      if (id === 'visao') box.innerHTML = telaVisao(cache.visao = await api('visao'));
      else if (id === 'clientes') box.innerHTML = clienteSel ? telaFicha(await api('cliente/' + encodeURIComponent(clienteSel))) : telaClientes((await api('clientes')).items);
      else if (id === 'comercial') { cache.servicos = cache.servicos || await api('servicos'); box.innerHTML = await telaComercial(); }
      else if (id === 'calendario') box.innerHTML = await telaCalendario();
      else if (id === 'financeiro') { box.innerHTML = await telaFinanceiro(); const sim = box.querySelector('form[data-form=simulador]'); if (sim) simular(sim); }
      else if (id === 'atendimento') box.innerHTML = await telaAtendimento();
      else if (id === 'projetos') box.innerHTML = await telaProjetos();
      else if (id === 'estudio') box.innerHTML = await telaEstudio();
      else if (id === 'servicos') box.innerHTML = telaServicos(cache.servicos = await api('servicos'));
      else if (id === 'configuracoes') box.innerHTML = telaConfig(await api('config'));
      else box.innerHTML = telaDepartamento(cache.visao.departamentos.find(d => d.id === id));
      menu(); box.focus();
    } catch (e) { box.innerHTML = `<p class="mos-erro">${esc(e.message)}</p>`; }
  }

  function telaVisao(v) {
    const i = v.indicadores;
    const card = (t, val, sub) => `<div class="mos-card"><small>${esc(t)}</small><b>${val}</b><span>${esc(sub)}</span></div>`;
    const maxF = Math.max(1, ...v.funil.map(f => f.total));
    return `<h2>Central de comando</h2><p class="mos-sub">Números reais do sistema em ${esc(v.mes.split('-').reverse().join('/'))}. Onde não há registro, aparece zero.</p>
      <div class="mos-cards">${card('Recebido no mês', reais(i.recebidoMes), 'só o que foi marcado como pago')}${card('Previsto no mês', reais(i.previstoMes), 'cobranças com vencimento no mês')}
      ${card('Receita recorrente', reais(i.recorrente), i.recorrencias + ' contrato(s) recorrente(s) ativo(s)')}${card('Clientes ativos', i.clientesAtivos, 'com projeto e acesso ativo')}
      ${card('Propostas abertas', i.propostasAbertas, 'leads na etapa Proposta do CRM')}${card('Meta do mês', i.meta ? reais(i.meta) : '—', i.meta ? i.percentualMeta + '% atingido (recebido)' : 'defina em Configurações')}</div>
      ${i.meta ? `<div class="mos-meta" aria-label="${i.percentualMeta}% da meta"><span style="width:${Math.min(100, i.percentualMeta)}%"></span></div>` : ''}
      <h3>O que precisa da sua atenção</h3><div class="mos-atencao">${v.atencao.map(w => `<button type="button" class="mos-w${w.alerta ? ' is-alerta' : ''}" data-abrir='${esc(JSON.stringify(w.abrir))}'><b>${esc(w.valor)}</b><span>${esc(w.titulo)}</span><small>${esc(w.detalhe)}</small></button>`).join('')}</div>
      <h3>Funil comercial</h3><div class="mos-funil">${v.funil.map(f => `<div><span>${esc(f.etapa)}</span><i style="width:${Math.round(f.total / maxF * 100)}%"></i><b>${f.total}</b></div>`).join('')}</div>
      <p class="mos-sub">Catálogo: ${v.servicosAtivos} serviço(s) ativo(s). Clique num indicador para abrir o programa (a cidade continua aberta).</p>`;
  }

  function telaClientes(items) {
    if (!items.length) return '<h2>Clientes</h2><p>Nenhum cliente cadastrado ainda. Clientes nascem em Meus projetos (administração) ou no CRM.</p>';
    return `<h2>Clientes <small>${items.length}</small></h2><input type="search" class="mos-busca" placeholder="Buscar por nome, e-mail ou documento" aria-label="Buscar clientes">
      <table class="mos-tabela"><thead><tr><th>Cliente</th><th>Projetos</th><th>Mensalidade</th><th>Situação</th></tr></thead><tbody>
      ${items.map(c => `<tr data-busca="${esc((c.nome + ' ' + c.email + ' ' + c.documento).toLowerCase())}"><td><button type="button" class="mos-link" data-cliente="${esc(c.id)}">${esc(c.nome)}</button><small>${esc(c.email)}${c.marcas ? ' · ' + c.marcas + ' marca(s)/unidade(s)' : ''}</small></td>
      <td>${c.projetos}</td><td>${c.mensalidade ? reais(c.mensalidade) : '—'}</td><td>${c.ativo ? 'Ativo' : 'Desativado'}${c.vencidos ? ` <span class="mos-tag is-alerta">${c.vencidos} vencido(s)</span>` : ''}</td></tr>`).join('')}</tbody></table>`;
  }

  function telaFicha(f) {
    const id = f.identificacao || {};
    const campos = (cat, def) => {
      const dados = f.dados[cat] || {}, nomes = [...new Set([...def.campos, ...Object.keys(dados)])];
      return `<details class="mos-cat"${Object.keys(dados).length ? ' open' : ''}><summary>${esc(def.nome)} <small>${Object.keys(dados).length}/${nomes.length}</small></summary>
        ${nomes.map(n => { const d = dados[n]; return `<form class="mos-campo" data-form="campo" data-categoria="${cat}"><label>${esc(n)}<input name="valor" value="${esc(d?.valor || '')}" maxlength="2000"></label><input type="hidden" name="campo" value="${esc(n)}">
          <label class="mos-check"><input type="checkbox" name="validado"${d?.validado ? ' checked' : ''}> validado</label><button class="city-pill">Salvar</button>
          ${d ? `<small class="mos-origem">${esc(d.origem)} · ${esc(d.por)} · ${data(d.atualizado)}${d.validado ? ' · ✔ validado' : ' · não validado'}</small>` : ''}</form>`; }).join('')}
        <form class="mos-campo" data-form="campo" data-categoria="${cat}"><label>Novo campo<input name="campo" maxlength="80" placeholder="nome"></label><label>Valor<input name="valor" maxlength="2000"></label><button class="city-pill">Adicionar</button></form></details>`;
    };
    const av = f.avaliacao || {}, sel = (n, t) => `<label>${t}<select name="${n}">${['', 'boa', 'regular', 'atenção'].map(o => `<option value="${o}"${av[n] === o ? ' selected' : ''}>${o || '—'}</option>`).join('')}</select></label>`;
    const fin = f.financeiro || {};
    return `<button type="button" class="city-pill" data-voltar>← Clientes</button><h2>${esc(f.cliente.nome)} <small>${esc(f.cliente.email)}</small></h2>
      <div class="mos-cards">
        <div class="mos-card"><small>Identificação</small><b>${esc(id.documento || 'sem documento')}</b><span>${esc([id.cidade, id.uf].filter(Boolean).join('/') || 'endereço não informado')} · edite em Clientes/contratos</span></div>
        <div class="mos-card"><small>Recebido</small><b>${reais(fin.recebido)}</b><span>vencido ${reais(fin.vencido)} · a vencer ${reais(fin.aVencer)}</span></div>
        <div class="mos-card"><small>Projetos</small><b>${f.projetos.length}</b><span>${esc(f.projetos.map(p => p.titulo).join(', ') || 'nenhum')}</span></div>
        <div class="mos-card"><small>Documentos</small><b>${f.documentos.length}</b><span>${esc(f.documentos.slice(0, 2).map(d => d.titulo).join(', ') || 'nenhum')}</span></div></div>
      <h3>Empresas, marcas e unidades</h3><ul class="mos-lista">${f.marcas.map(m => `<li>${esc(m.tipo)}: <b>${esc(m.nome)}</b> ${esc([m.documento, m.segmento, m.cidade].filter(Boolean).join(' · '))} <button type="button" class="mos-link" data-remover-marca="${esc(m.id)}">remover</button></li>`).join('') || '<li>Só a empresa principal.</li>'}</ul>
      <form class="mos-linha" data-form="marca"><select name="tipo"><option value="marca">Marca</option><option value="empresa">Empresa</option><option value="unidade">Unidade</option></select><input name="nome" placeholder="Nome" required maxlength="140"><input name="segmento" placeholder="Segmento"><input name="cidade" placeholder="Cidade"><button class="city-pill">Adicionar</button></form>
      <h3>Ficha 360°</h3><p class="mos-sub">Cada campo guarda origem, data e quem registrou. Marque "validado" só quando a informação for confirmada: hipótese não vira fato.</p>
      ${Object.entries(f.categorias).map(([k, d]) => campos(k, d)).join('')}
      <h3>Briefing da The Mary City</h3>${f.briefing.length ? f.briefing.map(b => `<details class="mos-cat"><summary>${esc(b.projeto)} <small>${b.progresso.percent}% · ${b.respostas.length} resposta(s) · ${b.pendencias} pendência(s)</small></summary>
        <table class="mos-tabela"><tbody>${b.respostas.map(r => `<tr><td><small>${esc(r.local)}</small>${esc(r.pergunta)}</td><td>${esc(r.resposta)}<small>${esc(r.origem)} · ${data(r.atualizado)}</small></td></tr>`).join('') || '<tr><td>Nenhuma resposta ainda.</td></tr>'}</tbody></table></details>`).join('') : '<p>Sem projeto, sem briefing.</p>'}
      <h3>Avaliação interna <small>(o cliente nunca vê)</small></h3><form class="mos-linha" data-form="avaliacao">${sel('relacionamento', 'Relacionamento')}${sel('pontualidade', 'Pontualidade')}${sel('aprovacao', 'Facilidade de aprovação')}${sel('rentabilidade', 'Rentabilidade')}
        <label class="mos-largo">Notas<textarea name="nota" maxlength="2000">${esc(av.nota || '')}</textarea></label><button class="city-pill">Salvar avaliação</button></form>
      ${f.leads.length ? `<h3>Histórico comercial</h3><ul class="mos-lista">${f.leads.map(l => `<li>${esc(l.nome)} · ${esc(l.etapa)} · ${esc(l.origem)}</li>`).join('')}</ul>` : ''}`;
  }

  function telaServicos(s) {
    const opt = (lista, v) => lista.map(o => `<option${o === v ? ' selected' : ''}>${esc(o)}</option>`).join('');
    const form = (x = {}) => `<form class="mos-servico" data-form="servico" data-id="${esc(x.id || '')}">
      <label>Nome<input name="nome" required maxlength="140" value="${esc(x.nome || '')}"></label><label>Categoria<select name="categoria" required><option value="">—</option>${opt(s.categorias, x.categoria)}</select></label>
      <label>Modalidade<select name="modalidade" required><option value="">—</option>${opt(s.modalidades, x.modalidade)}</select></label>
      <label>Preço-base (R$)<input name="preco_base" inputmode="decimal" value="${x.preco_base ? (x.preco_base / 100).toFixed(2).replace('.', ',') : ''}"></label><label>Custos (R$)<input name="custo" inputmode="decimal" value="${x.custo ? (x.custo / 100).toFixed(2).replace('.', ',') : ''}"></label>
      <label>Prazo (dias)<input name="prazo_dias" type="number" min="0" value="${x.prazo_dias ?? ''}"></label><label>Revisões incluídas<input name="revisoes" type="number" min="0" value="${x.revisoes ?? ''}"></label>
      <label>Modelo de contrato<input name="modelo_contrato" maxlength="200" value="${esc(x.modelo_contrato || '')}"></label>
      <label class="mos-largo">Escopo<textarea name="escopo">${esc(x.escopo || '')}</textarea></label><label class="mos-largo">Entregáveis<textarea name="entregaveis">${esc(x.entregaveis || '')}</textarea></label>
      <label class="mos-largo">Checklist de onboarding (um por linha)<textarea name="checklist">${esc((x.checklist || []).join('\n'))}</textarea></label><button class="city-pill">${x.id ? 'Salvar alterações' : 'Cadastrar serviço'}</button></form>`;
    const margem = x => x.preco_base ? Math.round((x.preco_base - x.custo) / x.preco_base * 100) + '%' : '—';
    return `<h2>Serviços e produtos</h2><p class="mos-sub">Catálogo para montar orçamentos sem começar do zero. A margem é só preço-base menos custos informados, antes de impostos e horas.</p>
      <table class="mos-tabela"><thead><tr><th>Serviço</th><th>Modalidade</th><th>Preço-base</th><th>Margem</th><th></th></tr></thead><tbody>
      ${s.items.map(x => `<tr class="${x.ativo ? '' : 'is-off'}"><td><b>${esc(x.nome)}</b><small>${esc(x.categoria)}${x.prazo_dias != null ? ' · ' + x.prazo_dias + ' dias' : ''}${x.revisoes != null ? ' · ' + x.revisoes + ' revisões' : ''}</small></td><td>${esc(x.modalidade)}</td><td>${reais(x.preco_base)}</td><td>${margem(x)}</td>
      <td><button type="button" class="mos-link" data-editar-servico="${esc(x.id)}">editar</button> <button type="button" class="mos-link" data-servico-acao="${x.ativo ? 'desativar' : 'ativar'}" data-id="${esc(x.id)}">${x.ativo ? 'desativar' : 'ativar'}</button></td></tr>`).join('') || '<tr><td colspan="5">Nenhum serviço cadastrado ainda.</td></tr>'}</tbody></table>
      <details class="mos-cat"${s.items.length ? '' : ' open'}><summary>Novo serviço</summary>${form()}</details><div class="mos-editar"></div>`;
  }

  const telaConfig = c => `<h2>Configurações</h2><form class="mos-linha" data-form="config"><label>Meta de faturamento mensal (R$)<input name="meta_mensal" inputmode="decimal" value="${c.meta_mensal ? (c.meta_mensal / 100).toFixed(2).replace('.', ',') : ''}"></label><button class="city-pill">Salvar</button></form>
    <p class="mos-sub">A meta é comparada com o que foi efetivamente recebido no mês (não com o previsto).</p>`;

  function telaDepartamento(d) {
    return `<h2>${d.icone} ${esc(d.nome)}</h2><p class="mos-sub">Fase ${d.fase} do roadmap da Central de Administração.</p>
      ${d.nota ? `<p>${esc(d.nota)}</p>` : ''}
      ${d.abrir ? `<p>Este departamento já tem um programa funcionando. Ele abre numa janela própria e a cidade continua aberta.</p><button type="button" class="city-pill strong" data-abrir='${esc(JSON.stringify(d.abrir))}'>Abrir ${esc(d.nome)} ↗</button>`
        : '<p>Ainda não construído. Fica para a fase indicada, depois da fundação (clientes, serviços e visão geral).</p>'}`;
  }

  // ---------- Comercial (Fase 2) ----------
  let leadSel = null, propSel = null, abaCom = 'funil';
  const NIVEL = { '': '—', sim: 'sim', parcial: 'parcial', 'não': 'não' };
  const STATUS_P = { rascunho: 'Rascunho', enviada: 'Enviada', negociacao: 'Em negociação', aceita: 'Aceita', recusada: 'Recusada' };
  async function telaComercial() {
    if (!cache.com && (propSel || leadSel)) cache.com = await api('comercial');
    if (propSel) return telaProposta(propSel === 'nova' ? null : await api('proposta/' + encodeURIComponent(propSel)));
    if (leadSel) return telaLead(await api('lead/' + encodeURIComponent(leadSel)), cache.com || (cache.com = await api('comercial')));
    const f = cache.com = await api('comercial'), i = f.indicadores;
    const abas = `<div class="mos-abas">${[['funil', 'Funil'], ['indicadores', 'Indicadores']].map(([k, t]) => `<button type="button" data-aba-com="${k}" class="${abaCom === k ? 'is-on' : ''}">${t}</button>`).join('')}</div>`;
    if (abaCom === 'indicadores') {
      const card = (t, v, s) => `<div class="mos-card"><small>${esc(t)}</small><b>${v}</b><span>${esc(s)}</span></div>`;
      return `<h2>Comercial</h2>${abas}<div class="mos-cards">${card('Receita potencial', reais(i.receitaPotencial), i.propostasAbertas + ' proposta(s) enviada(s) e válida(s)')}${card('Conversão', i.conversao === null ? '—' : i.conversao + '%', i.fechados + ' fechado(s) · ' + i.perdidos + ' perdido(s)')}
        ${card('Ticket médio', i.ticketMedio === null ? '—' : reais(i.ticketMedio), 'das propostas aceitas')}${card('Ciclo de venda', i.cicloMedioDias === null ? '—' : i.cicloMedioDias + ' dias', 'do cadastro ao aceite')}${card('Em aberto', i.emAberto, 'de ' + i.leads + ' lead(s)')}${card('Propostas vencidas', i.expiradas, 'passaram da validade sem decisão')}</div>
        <h3>Motivos de perda</h3><ul class="mos-lista">${Object.entries(i.motivosPerda).map(([m, n]) => `<li>${esc(m)}: <b>${n}</b></li>`).join('') || '<li>Nenhuma perda registrada.</li>'}</ul>
        <p class="mos-sub">Sem dado suficiente, o indicador mostra "—" em vez de um número inventado.</p>`;
    }
    const col = e => { const ls = f.leads.filter(l => l.etapa === e); return `<div class="mos-col"><h4>${esc(e)} <small>${ls.length}</small></h4>${ls.map(l => `<button type="button" class="mos-lead${l.atrasado ? ' is-alerta' : ''}" data-lead="${esc(l.id)}"><b>${esc(l.nome)}</b><small>${esc(l.empresa || l.origem || '')}</small>
      <span>${l.propostaAberta ? reais(l.propostaAberta.total) + ' · ' + STATUS_P[l.propostaAberta.status] : l.valorEstimado ? '~' + reais(l.valorEstimado) : ''}</span><span class="mos-score" title="Qualificação">${l.pontuacao}/100</span>${l.atrasado ? '<small>retorno atrasado</small>' : ''}${l.motivoPerda ? `<small>${esc(l.motivoPerda)}</small>` : ''}</button>`).join('') || '<p class="mos-vazio">—</p>'}</div>`; };
    return `<h2>Comercial <small>${i.emAberto} em aberto · ${reais(i.receitaPotencial)} em propostas</small></h2>${abas}
      <details class="mos-cat"><summary>+ Novo lead</summary><form class="mos-linha" data-form="lead"><input name="nome" placeholder="Nome do contato" required maxlength="140"><input name="empresa" placeholder="Empresa"><input name="contato" placeholder="E-mail ou WhatsApp"><input name="origem" placeholder="Origem (Nena, indicação…)"><input name="valorEstimado" placeholder="Valor estimado (R$)" inputmode="decimal"><button class="city-pill">Cadastrar</button></form></details>
      <div class="mos-kanban">${f.etapas.map(col).join('')}</div>`;
  }
  function telaLead(d, f) {
    const l = d.lead, q = l.qualificacao || {};
    return `<button type="button" class="city-pill" data-voltar-com>← Funil</button><h2>${esc(l.name)} <small>${esc(l.business || '')} · ${esc(l.contact || '')}</small></h2>
      <form class="mos-linha" data-form="lead-etapa"><label>Etapa<select name="etapa">${f.etapas.map(e => `<option${e === l.stage ? ' selected' : ''}>${e}</option>`).join('')}</select></label>
        <label>Motivo da perda<select name="motivoPerda"><option value="">—</option>${f.motivos.map(m => `<option${m === l.motivoPerda ? ' selected' : ''}>${m}</option>`).join('')}</select></label>
        <label>Valor estimado (R$)<input name="valorEstimado" inputmode="decimal" value="${l.valorEstimado ? (l.valorEstimado / 100).toFixed(2).replace('.', ',') : ''}"></label>
        <label>Próxima ação<input name="proximaAcao" value="${esc(l.nextAction || '')}"></label><label>Data<input type="date" name="proximaData" value="${esc(l.nextDate || '')}"></label><button class="city-pill">Salvar</button></form>
      <h3>Qualificação <small>${d.pontuacao}/100</small></h3><form class="mos-quali" data-form="lead-quali">${Object.entries(f.qualificacao).map(([k, t]) => `<label>${t}<select name="${k}">${Object.entries(NIVEL).map(([v, n]) => `<option value="${v}"${(q[k]?.nivel || '') === v ? ' selected' : ''}>${n}</option>`).join('')}</select><input name="${k}_nota" placeholder="observação" value="${esc(q[k]?.nota || '')}"></label>`).join('')}<button class="city-pill">Salvar qualificação</button></form>
      <h3>Propostas</h3><table class="mos-tabela"><tbody>${d.propostas.map(p => `<tr><td><button type="button" class="mos-link" data-prop="${esc(p.id)}">${esc(p.titulo)}</button><small>versão ${p.versao}${p.validade ? ' · válida até ' + data(p.validade) : ''}</small></td><td>${reais(p.total)}${p.recorrente ? `<small>${reais(p.recorrente)}/mês</small>` : ''}</td><td>${STATUS_P[p.status]}${p.expirada ? ' <span class="mos-tag is-alerta">vencida</span>' : ''}</td></tr>`).join('') || '<tr><td>Nenhuma proposta ainda.</td></tr>'}</tbody></table>
      <button type="button" class="city-pill strong" data-prop="nova">+ Nova proposta</button>
      <h3>Histórico</h3><ul class="mos-lista">${(l.history || []).slice().reverse().slice(0, 30).map(h => `<li><small>${data(h.at)}</small> ${esc(h.event)}</li>`).join('')}</ul>`;
  }
  function linhaItem(i = {}) {
    const sv = (cache.servicos?.items || []).filter(s => s.ativo);
    return `<div class="mos-item"><select name="servico_id"><option value="">Item livre</option>${sv.map(s => `<option value="${esc(s.id)}" data-valor="${s.preco_base}" data-rec="${s.modalidade === 'Mensalidade' || s.modalidade === 'Assinatura' ? 1 : 0}"${s.id === i.servico_id ? ' selected' : ''}>${esc(s.nome)} · ${esc(s.modalidade)}</option>`).join('')}</select>
      <input name="nome" placeholder="Nome do item" value="${esc(i.servico_id ? '' : i.nome || '')}"><input name="qtd" type="number" min="1" value="${i.qtd || 1}" aria-label="Quantidade"><input name="valor" inputmode="decimal" placeholder="Valor (R$)" value="${i.valor ? (i.valor / 100).toFixed(2).replace('.', ',') : ''}">
      <label class="mos-check"><input type="checkbox" name="recorrente"${i.recorrente ? ' checked' : ''}> mensal</label><button type="button" class="mos-link" data-tirar-item>remover</button></div>`;
  }
  function telaProposta(p) {
    const decidida = p && ['aceita', 'recusada'].includes(p.status), f = cache.com;
    return `<button type="button" class="city-pill" data-voltar-lead>← Lead</button><h2>${p ? esc(p.titulo) + ` <small>versão ${p.versao} · ${STATUS_P[p.status]}${p.expirada ? ' · vencida' : ''}</small>` : 'Nova proposta'}</h2>
      ${p ? `<p><a class="mos-link" href="/api/os/proposta/${encodeURIComponent(p.id)}/ver" target="_blank" rel="noopener">Ver proposta para enviar ao cliente ↗</a></p>` : ''}
      ${decidida ? `<p class="mos-sub">Proposta ${STATUS_P[p.status].toLowerCase()} em ${data(p.decidida_em)}${p.motivo ? ' (' + esc(p.motivo) + ')' : ''}. ${p.status === 'aceita' ? 'A Nana recebeu a tarefa de preparar o contrato. Nada foi cobrado nem assinado.' : ''}</p>` : `
      <form class="mos-servico" data-form="proposta"><label class="mos-largo">Título<input name="titulo" maxlength="160" value="${esc(p?.titulo || '')}" placeholder="Proposta para…"></label>
        <div class="mos-largo mos-itens">${(p?.itens?.length ? p.itens : [{}]).map(linhaItem).join('')}</div><button type="button" class="city-pill mos-largo" data-mais-item>+ Item</button>
        <label>Desconto (R$)<input name="desconto" inputmode="decimal" value="${p?.desconto ? (p.desconto / 100).toFixed(2).replace('.', ',') : ''}"></label><label>Validade<input type="date" name="validade" value="${esc(p?.validade || '')}"></label>
        <label class="mos-largo">Condições (prazo, pagamento, permutas)<textarea name="condicoes">${esc(p?.condicoes || '')}</textarea></label><label class="mos-largo">Observações internas<textarea name="observacoes">${esc(p?.observacoes || '')}</textarea></label>
        <button class="city-pill strong">${p ? (p.status === 'rascunho' ? 'Salvar rascunho' : 'Salvar nova versão') : 'Criar proposta'}</button></form>
      ${p ? `<div class="mos-linha">${p.status === 'rascunho' ? '<button type="button" class="city-pill" data-prop-acao="enviada">Marcar como enviada</button>' : `<button type="button" class="city-pill strong" data-prop-acao="aceita">Cliente aceitou</button>
        <label>Motivo da recusa<select data-motivo>${f.motivos.map(m => `<option>${m}</option>`).join('')}</select></label><button type="button" class="city-pill" data-prop-acao="recusada">Cliente recusou</button>`}</div>
        <p class="mos-sub">"Enviada" só registra que você mandou a proposta; o sistema não envia nada ao cliente. Aceite inicia a contratação (tarefa para a Nana), não cria contrato nem cobrança.</p>` : ''}`}
      ${p?.versoes?.length ? `<h3>Versões anteriores</h3><ul class="mos-lista">${p.versoes.map(v => `<li>versão ${v.versao} · ${reais(v.dados.total)} · ${data(v.em)} · ${esc(v.por)}</li>`).join('')}</ul>` : ''}`;
  }
  function lerProposta(form) {
    const itens = [...form.querySelectorAll('.mos-item')].map(r => ({ servico_id: r.querySelector('[name=servico_id]').value || null, nome: r.querySelector('[name=nome]').value, qtd: r.querySelector('[name=qtd]').value, valor: r.querySelector('[name=valor]').value, recorrente: r.querySelector('[name=recorrente]').checked }));
    const g = n => form.querySelector(`[name=${n}]`).value;
    return { titulo: g('titulo'), itens, desconto: g('desconto'), validade: g('validade'), condicoes: g('condicoes'), observacoes: g('observacoes') };
  }

  // ---------- Calendário editorial (Fase 3) ----------
  let calMes = new Date().toISOString().slice(0, 7), calFiltro = { projeto: '', formato: '' }, contSel = null;
  const AP = { aprovado: ['✔ aprovado', 'ok'], ajuste: ['ajuste pedido', 'alerta'], aguardando: ['aguardando cliente', ''], revisao_interna: ['revisão interna', ''], sem_registro: ['sem aprovação', ''] };
  async function telaCalendario() {
    if (contSel) return telaConteudo(contSel === 'novo' ? null : await api('conteudo/' + encodeURIComponent(contSel)), cache.cal || (cache.cal = await api('calendario?mes=' + calMes)));
    const q = new URLSearchParams({ mes: calMes, ...calFiltro });
    const c = cache.cal = await api('calendario?' + q);
    const nomeEt = Object.fromEntries(c.etapas);
    const [a, m] = calMes.split('-').map(Number), primeiro = new Date(Date.UTC(a, m - 1, 1)), dias = new Date(Date.UTC(a, m, 0)).getUTCDate();
    const vazio = (primeiro.getUTCDay() + 6) % 7, hojeIso = new Date().toISOString().slice(0, 10);
    const cel = [];
    for (let i = 0; i < vazio; i++) cel.push('<div class="mos-dia is-fora"></div>');
    for (let d = 1; d <= dias; d++) {
      const iso = calMes + '-' + String(d).padStart(2, '0'), its = c.itens.filter(x => x.data === iso);
      cel.push(`<div class="mos-dia${iso === hojeIso ? ' is-hoje' : ''}"><span class="mos-dia-n">${d}</span>${its.map(x => `<button type="button" class="mos-pec et-${x.etapa}" data-cont="${esc(x.id)}" title="${esc(x.cliente + ' · ' + nomeEt[x.etapa])}"><b>${esc(x.titulo)}</b><small>${esc(x.formato)}${x.horario ? ' · ' + x.horario : ''}${calFiltro.projeto ? '' : ' · ' + esc(x.projeto)}</small><i>${esc(nomeEt[x.etapa])}${x.aprovacao === 'aprovado' ? ' ✔' : ''}</i></button>`).join('')}</div>`);
    }
    const nomeMes = new Date(Date.UTC(a, m - 1, 15)).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' }); const nomeMesC = nomeMes[0].toUpperCase() + nomeMes.slice(1);
    const ideias = c.itens.filter(x => !x.data);
    return `<h2>Calendário editorial</h2>
      <div class="mos-linha"><button type="button" class="city-pill" data-cal-mes="-1" aria-label="Mês anterior">◀</button><strong class="mos-mes">${esc(nomeMesC)}</strong><button type="button" class="city-pill" data-cal-mes="1" aria-label="Próximo mês">▶</button>
        <select data-cal-filtro="projeto" aria-label="Cliente/projeto"><option value="">Todos os clientes</option>${c.projetos.map(p => `<option value="${esc(p.id)}"${p.id === calFiltro.projeto ? ' selected' : ''}>${esc(p.cliente ? p.cliente + ' · ' : '')}${esc(p.titulo)}</option>`).join('')}</select>
        <select data-cal-filtro="formato" aria-label="Formato"><option value="">Todos os formatos</option>${c.formatos.map(f => `<option${f === calFiltro.formato ? ' selected' : ''}>${f}</option>`).join('')}</select>
        <button type="button" class="city-pill strong" data-cont="novo">+ Conteúdo</button></div>
      ${c.cumprimento.length ? `<table class="mos-tabela mos-cumpre"><thead><tr><th>Projeto</th><th>Contratado</th><th>Planejado</th><th>Aprovado</th><th>Publicado</th><th>Registrado no contrato</th><th>Falta planejar</th></tr></thead><tbody>
        ${c.cumprimento.map(x => `<tr><td>${esc(x.projeto)}<small>${esc(x.cliente)}</small></td><td>${x.contratado}</td><td>${x.planejado}</td><td>${x.aprovado}</td><td>${x.publicado}</td><td>${x.registrado}</td><td>${x.falta ? `<span class="mos-tag is-alerta">${x.falta}</span>` : '✔'}</td></tr>`).join('')}</tbody></table>
        <p class="mos-sub">Produzido, aprovado e publicado são contados separado. "Registrado" é o que move o Insta em Movimento do cliente.</p>` : '<p class="mos-sub">Nenhum projeto com entregas contratadas neste mês. Os compromissos são cadastrados no contrato de cada projeto (Meus projetos).</p>'}
      <div class="mos-cal"><div class="mos-sem">Seg</div><div class="mos-sem">Ter</div><div class="mos-sem">Qua</div><div class="mos-sem">Qui</div><div class="mos-sem">Sex</div><div class="mos-sem">Sáb</div><div class="mos-sem">Dom</div>${cel.join('')}</div>
      <h3>Banco de ideias <small>${ideias.length}</small></h3><ul class="mos-lista">${ideias.map(x => `<li><button type="button" class="mos-link" data-cont="${esc(x.id)}">${esc(x.titulo)}</button> <small>${esc(x.formato)} · ${esc(x.projeto)}</small></li>`).join('') || '<li>Vazio. Crie um conteúdo sem data para guardar uma ideia.</li>'}</ul>`;
  }
  function telaConteudo(x, c) {
    const d = x?.dados || {}, projId = x?.projeto_id || calFiltro.projeto || c.projetos[0]?.id || '';
    const proj = c.projetos.find(p => p.id === projId);
    const opt = (lista, v, vazio) => (vazio ? `<option value="">${vazio}</option>` : '') + lista.map(o => { const [val, txt] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(val)}"${val === v ? ' selected' : ''}>${esc(txt)}</option>`; }).join('');
    const ta = (n, t, rows = 3) => `<label class="mos-largo">${t}<textarea name="${n}" rows="${rows}">${esc(d[n] || '')}</textarea></label>`;
    const inp = (n, t) => `<label>${t}<input name="${n}" value="${esc(d[n] || '')}"></label>`;
    const ap = x?.aprovacao ? AP[x.aprovacao.cliente] : null;
    if (!c.projetos.length) return '<button type="button" class="city-pill" data-voltar-cal>← Calendário</button><p>Crie um projeto em Meus projetos antes de planejar conteúdos.</p>';
    return `<button type="button" class="city-pill" data-voltar-cal>← Calendário</button><h2>${x ? esc(d.titulo) : 'Novo conteúdo'} ${x ? `<small>${esc(Object.fromEntries(c.etapas)[x.etapa])}</small>` : ''}</h2>
      ${x ? `<p class="mos-sub">Aprovação: <b class="mos-ap-${ap[1]}">${ap[0]}</b>${x.aprovacao.fonte === 'entrega' ? ' · pela entrega "' + esc(x.aprovacao.arquivo) + '"' : x.aprovacao.fonte === 'externa' ? ' · registrada: ' + esc(x.aprovacao.nota) : ' · ligue a entrega enviada ao cliente ou registre como ele aprovou'}${x.check_period ? ' · ✔ entrega registrada no contrato' : ''}</p>` : ''}
      <form class="mos-servico" data-form="conteudo"><label class="mos-largo">Título<input name="titulo" required maxlength="160" value="${esc(d.titulo || '')}"></label>
        <label>Projeto<select name="projeto_id"${x ? ' disabled' : ''}>${opt(c.projetos.map(p => [p.id, (p.cliente ? p.cliente + ' · ' : '') + p.titulo]), projId)}</select></label>
        <label>Cumpre o compromisso<select name="regra_id">${opt((proj?.regras || []).map(r => [r.id, r.titulo + ' (' + r.quantidade + '/' + ({ weekly: 'semana', monthly: 'mês', once: 'única' }[r.cadencia] || r.cadencia) + ')']), x?.regra_id || '', 'Não conta no contrato (extra)')}</select></label>
        <label>Data<input type="date" name="data" value="${esc(x?.data || '')}"></label><label>Horário<input type="time" name="horario" value="${esc(x?.horario || '')}"></label>
        <label>Formato<select name="formato">${opt(c.formatos, x?.formato || 'Post')}</select></label><label>Plataforma<select name="plataforma">${opt(c.plataformas, x?.plataforma || 'Instagram')}</select></label>
        <label>Etapa do funil<select name="funil">${opt(c.funil, x?.funil || '', '—')}</select></label>${inp('pilar', 'Pilar editorial')}${inp('responsavel', 'Responsável')}
        <label>Etapa da produção<select name="etapa">${opt(c.etapas, x?.etapa || 'ideia')}</select></label>
        <label>Entrega ligada (aprovação)<select name="arquivo_id">${opt((proj?.entregas || []).map(f => [f.id, f.nome + (f.status ? ' · ' + f.status : '')]), x?.arquivo_id || '', 'Nenhuma')}</select></label>
        ${inp('aprovacao_externa', 'Aprovação fora do sistema (quando e como)')}
        ${ta('objetivo', 'Objetivo', 2)}${ta('roteiro', 'Roteiro', 4)}${ta('copy', 'Copy (texto da arte)', 3)}${ta('legenda', 'Legenda', 4)}${inp('cta', 'CTA')}${inp('hashtags', 'Hashtags')}${ta('referencias', 'Referências', 2)}
        ${inp('link_publicado', 'Link da publicação')}${ta('metricas', 'Métricas e análise (depois de publicar)', 3)}
        <button class="city-pill strong">${x ? 'Salvar' : 'Criar conteúdo'}</button></form>
      ${x ? `<h3>Histórico</h3><ul class="mos-lista">${x.historico.slice().reverse().slice(0, 40).map(h => `<li><small>${data(h.em)} · ${esc(h.por)}</small> ${esc(h.evento)}</li>`).join('')}</ul>` : ''}`;
  }

  // ---------- Financeiro (Fase 2) ----------
  let finMes = new Date().toISOString().slice(0, 7), abaFin = 'resumo', lancAberto = null;
  const SIT = { quitado: ['Quitado', 'ok'], parcial: ['Parcial', ''], vencido: ['Vencido', 'alerta'], 'em aberto': ['Em aberto', ''] };
  const valorBr = c => c ? (c / 100).toFixed(2).replace('.', ',') : '';
  async function telaFinanceiro() {
    const f = cache.fin = await api('financeiro?mes=' + finMes);
    const asa = cache.asaas = await api('asaas/status').catch(() => ({ configurado: false, cobrancas: [] }));
    const cob = Object.fromEntries(asa.cobrancas.filter(c => c.status !== 'DELETED').map(c => [c.lancamento_id, c]));
    const STA = { PENDING: 'aguardando pagamento', OVERDUE: 'vencida no Asaas', RECEIVED: 'paga', CONFIRMED: 'paga (crédito a liberar)', RECEIVED_IN_CASH: 'paga em dinheiro', REFUNDED: 'estornada' };
    const teste = asa.ambiente === 'sandbox' ? ' (teste)' : '';
    const blocoAsaas = l => {
      if (l.tipo !== 'receber' || (!l.falta && !cob[l.id])) return '';
      const c = cob[l.id];
      if (!asa.configurado) return '<p class="mos-sub">Boleto e Pix pelo Asaas: falta configurar a chave no servidor (ASAAS_API_KEY).</p>';
      if (!c) return `<div class="mos-linha"><b>Cobrar pelo Asaas${teste}:</b>${[['PIX', 'Gerar Pix'], ['BOLETO', 'Gerar boleto'], ['UNDEFINED', 'Cliente escolhe']].map(([t, n]) => `<button type="button" class="city-pill" data-asaas-gerar="${t}" data-l="${esc(l.id)}">${n}</button>`).join('')}</div>`;
      const link = (u, t) => u ? ` · <a class="mos-link" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${t} ↗</a>` : '';
      const campo = (v, t) => v ? `<label class="mos-largo">${t}<input readonly value="${esc(v)}"></label>` : '';
      return `<div class="mos-asaas"><b>Asaas${c.ambiente === 'sandbox' ? ' (teste)' : ''}:</b> ${esc(STA[c.status] || c.status)} · ${reais(c.valor)} · vence ${data(c.vencimento)}${link(c.invoice_url, 'página de pagamento')}${link(c.boleto_url, 'PDF do boleto')}
        ${campo(c.pix_payload, 'Pix copia e cola')}${campo(c.linha_digitavel, 'Linha digitável')}
        <div class="mos-linha"><button type="button" class="city-pill" data-asaas-conferir="${esc(l.id)}">Conferir pagamento</button>${c.pagamento_registrado ? '' : `<button type="button" class="city-pill" data-asaas-cancelar="${esc(l.id)}">Cancelar boleto/Pix</button>`}</div></div>`;
    };
    const clientes = cache.clientesLista || (cache.clientesLista = (await api('clientes')).items);
    const r = f.resumo, card = (t, v, s, alerta) => `<div class="mos-card${alerta ? ' is-alerta' : ''}"><small>${esc(t)}</small><b>${v}</b><span>${esc(s)}</span></div>`;
    const [a, m] = finMes.split('-').map(Number), nome = new Date(Date.UTC(a, m - 1, 15)).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
    const abas = `<div class="mos-abas">${[['resumo', 'Resumo'], ['lancamentos', 'Lançamentos'], ['fluxo', 'Fluxo de caixa'], ['inadimplencia', 'Inadimplência'], ['rentabilidade', 'Rentabilidade'], ['simulador', 'Simulador']].map(([k, t]) => `<button type="button" data-aba-fin="${k}" class="${abaFin === k ? 'is-on' : ''}">${t}</button>`).join('')}</div>`;
    const topo = `<h2>Financeiro</h2><div class="mos-linha"><button type="button" class="city-pill" data-fin-mes="-1" aria-label="Mês anterior">◀</button><strong class="mos-mes">${esc(nome[0].toUpperCase() + nome.slice(1))}</strong><button type="button" class="city-pill" data-fin-mes="1" aria-label="Próximo mês">▶</button>
      <button type="button" class="city-pill" data-abrir='${esc(JSON.stringify({ janela: 'financeiro' }))}' title="Abre o financeiro clássico numa janela; a cidade continua aberta">Cobranças e mensalidades ↗</button></div>${abas}`;
    const optCli = v => '<option value="">—</option>' + clientes.map(c => `<option value="${esc(c.id)}"${c.id === v ? ' selected' : ''}>${esc(c.nome)}</option>`).join('');
    const optCentro = v => '<option value="">Sem centro</option>' + f.centros.map(c => `<option${c === v ? ' selected' : ''}>${esc(c)}</option>`).join('');
    if (abaFin === 'resumo') return topo + `<div class="mos-cards">${card('Contratado no mês', reais(r.contratadoMes), 'cobranças com vencimento no mês')}${card('Recebido (dinheiro)', reais(r.recebidoDinheiro), 'pagamentos registrados no mês')}
      ${card('Recebido em permuta', reais(r.recebidoPermuta), 'não entra no caixa')}${card('Receita recorrente', reais(r.recorrenteMensal), 'mensalidades ativas')}${card('Pago no mês', reais(r.pagoMes), 'despesas quitadas')}
      ${card('A pagar no mês', reais(r.aPagarMes), 'despesas em aberto')}${card('Inadimplência', reais(r.inadimplente), r.parciais + ' cobrança(s) com pagamento parcial', r.inadimplente > 0)}</div>
      <h3>Despesas por centro de custo</h3><ul class="mos-lista">${Object.entries(f.porCentro).map(([k, v]) => `<li>${esc(k)}: <b>${reais(v)}</b></li>`).join('') || '<li>Nenhuma despesa no mês.</li>'}</ul>
      <p class="mos-sub">${asa.configurado ? `Boleto e Pix pelo Asaas ativos (${asa.ambiente === 'sandbox' ? 'ambiente de TESTE: nenhum dinheiro real' : 'PRODUÇÃO'})${asa.webhookConfigurado ? '' : ' · falta o token do webhook: a baixa automática não chega, use Conferir pagamento'}. Gere em Lançamentos, abrindo a cobrança.` : 'Asaas ainda não configurado no servidor: boleto e Pix ficam indisponíveis.'} Notas fiscais não estão integradas. Previsão nunca conta como recebido: o pagamento só entra quando o Asaas confirma ou quando você registra.</p>`;
    if (abaFin === 'lancamentos') return topo + `<details class="mos-cat"><summary>+ Nova despesa</summary><form class="mos-linha" data-form="despesa"><input name="descricao" placeholder="Descrição" required maxlength="160"><input name="valor" placeholder="Valor (R$)" inputmode="decimal" required><input type="date" name="vencimento" required>
        <select name="centro" aria-label="Centro de custo">${optCentro('')}</select><input name="fornecedor" placeholder="Fornecedor"><select name="cliente_id" aria-label="Custo de qual cliente">${optCli('')}</select><button class="city-pill">Cadastrar</button></form></details>
      <table class="mos-tabela"><thead><tr><th>Lançamento</th><th>Vencimento</th><th>Valor</th><th>Situação</th></tr></thead><tbody>${f.lancamentos.map(l => `<tr><td><button type="button" class="mos-link" data-lanc="${esc(l.id)}">${l.tipo === 'despesa' ? '↘ ' : '↗ '}${esc(l.descricao)}</button><small>${esc(l.cliente || l.fornecedor || '')}${l.centro ? ' · ' + esc(l.centro) : ''}${l.recorrente ? ' · mensalidade' : ''}</small></td>
        <td>${data(l.vencimento)}${l.diasAtraso ? `<small>${l.diasAtraso} dia(s) de atraso</small>` : ''}</td><td>${reais(l.valor)}${l.falta && l.falta !== l.valor ? `<small>falta ${reais(l.falta)}</small>` : ''}${l.permuta ? `<small>${reais(l.permuta)} em permuta</small>` : ''}</td><td><span class="mos-tag${SIT[l.situacao][1] ? ' is-' + SIT[l.situacao][1] : ''}">${SIT[l.situacao][0]}</span></td></tr>
        ${lancAberto === l.id ? `<tr class="mos-det"><td colspan="4"><b>Pagamentos</b><ul class="mos-lista">${l.pagamentos.map(p => `<li>${data(p.data)} · ${reais(p.valor)} · ${p.tipo === 'permuta' ? 'permuta' : esc(p.forma || 'dinheiro')}${p.nota ? ' · ' + esc(p.nota) : ''}${p.legado ? ' <small>(registrado no financeiro clássico)</small>' : p.id ? ` <button type="button" class="mos-link" data-tirar-pag="${esc(p.id)}">remover</button>` : ''}</li>`).join('') || '<li>Nenhum ainda.</li>'}</ul>
          ${l.falta ? `<form class="mos-linha" data-form="pagamento" data-lanc="${esc(l.id)}"><input name="valor" inputmode="decimal" value="${valorBr(l.falta)}" aria-label="Valor"><input type="date" name="data" value="${new Date().toISOString().slice(0, 10)}" max="${new Date().toISOString().slice(0, 10)}" aria-label="Data"><select name="tipo"${l.tipo === 'despesa' ? ' disabled' : ''}><option value="dinheiro">Dinheiro/Pix/cartão</option><option value="permuta">Permuta</option></select><input name="forma" placeholder="Forma (Pix, boleto…)"><input name="nota" placeholder="Nota (obrigatória na permuta)"><button class="city-pill strong">Registrar ${l.tipo === 'despesa' ? 'pagamento' : 'recebimento'}</button></form>` : ''}
          ${blocoAsaas(l)}${l.tipo === 'despesa' ? `<form class="mos-linha" data-form="lanc-meta" data-lanc="${esc(l.id)}"><select name="centro" aria-label="Centro de custo">${optCentro(l.centro)}</select><input name="fornecedor" placeholder="Fornecedor" value="${esc(l.fornecedor)}"><select name="cliente_id" aria-label="Custo de qual cliente">${optCli(l.cliente_id)}</select><button class="city-pill">Salvar classificação</button></form>` : ''}</td></tr>` : ''}`).join('') || '<tr><td colspan="4">Nada neste mês.</td></tr>'}</tbody></table>`;
    if (abaFin === 'fluxo') {
      const max = Math.max(1, ...f.fluxo.map(x => Math.max(x.entradas + x.aReceber, x.saidas + x.aPagar)));
      return topo + `<table class="mos-tabela mos-fluxo"><thead><tr><th>Mês</th><th>Entradas</th><th>Saídas</th><th>Permutas</th><th>Saldo</th></tr></thead><tbody>${f.fluxo.map(x => `<tr class="${x.futuro ? 'is-futuro' : ''}"><td>${x.mes.split('-').reverse().join('/')}${x.futuro ? '<small>previsto</small>' : ''}</td>
        <td><i class="mos-bar ent" style="width:${Math.round((x.futuro ? x.aReceber : x.entradas) / max * 100)}%"></i>${reais(x.futuro ? x.aReceber : x.entradas)}${!x.futuro && x.aReceber ? `<small>+ ${reais(x.aReceber)} em aberto</small>` : ''}</td>
        <td><i class="mos-bar sai" style="width:${Math.round((x.futuro ? x.aPagar : x.saidas) / max * 100)}%"></i>${reais(x.futuro ? x.aPagar : x.saidas)}</td><td>${x.permutas ? reais(x.permutas) : '—'}</td><td>${reais(x.saldoProjetado ?? x.saldoRealizado)}${x.saldoProjetado !== undefined ? '<small>projetado</small>' : ''}</td></tr>`).join('')}</tbody></table>
        <p class="mos-sub">Passado = o que foi registrado como pago. Futuro = o que falta receber menos o que falta pagar, pelo vencimento. O saldo considera só o que passou pelo sistema. Atrasos de meses anteriores ficam na aba Inadimplência, fora da projeção.</p>`;
    }
    if (abaFin === 'inadimplencia') return topo + `<table class="mos-tabela"><thead><tr><th>Cliente</th><th>Em atraso</th><th>Cobranças</th><th>Maior atraso</th></tr></thead><tbody>${f.inadimplencia.map(x => `<tr><td>${esc(x.cliente || '—')}</td><td>${reais(x.total)}</td><td>${x.itens}</td><td>${x.maiorAtraso} dia(s)</td></tr>`).join('') || '<tr><td colspan="4">Ninguém em atraso. 💗</td></tr>'}</tbody></table>`;
    if (abaFin === 'rentabilidade') return topo + `<form class="mos-linha" data-form="custo-hora"><label>Custo da sua hora (R$)<input name="custo_hora" inputmode="decimal" value="${valorBr(f.custoHora)}"></label><button class="city-pill">Salvar</button></form>
      <form class="mos-linha" data-form="horas"><select name="cliente_id" required aria-label="Cliente">${optCli('')}</select><input name="horas" placeholder="Horas trabalhadas" inputmode="decimal" required><input type="hidden" name="mes" value="${finMes}"><input name="nota" placeholder="Nota"><button class="city-pill">Lançar horas do mês</button></form>
      <table class="mos-tabela"><thead><tr><th>Cliente</th><th>Receita</th><th>Custos</th><th>Horas</th><th>Resultado</th><th>Margem</th></tr></thead><tbody>${f.rentabilidade.map(x => `<tr><td>${esc(x.cliente)}${x.alerta ? ` <span class="mos-tag is-alerta">${esc(x.alerta)}</span>` : ''}</td><td>${reais(x.receita)}</td><td>${reais(x.custos)}</td><td>${x.horas}h<small>${reais(x.custoHoras)}</small></td><td>${reais(x.resultado)}</td><td>${x.margem === null ? '—' : x.margem + '%'}</td></tr>`).join('') || '<tr><td colspan="6">Sem recebimentos, custos ou horas neste mês.</td></tr>'}</tbody></table>
      <p class="mos-sub">Receita = dinheiro + permuta recebidos no mês. Custos = despesas pagas alocadas ao cliente. Antes de impostos e despesas gerais.</p>`;
    return topo + `<form class="mos-linha" data-form="simulador"><label>Valor do contrato (R$)<input name="v" inputmode="decimal" value="3200"></label><label>Custos diretos (R$)<input name="c" inputmode="decimal" value="200"></label>
      <label>Horas de trabalho/mês<input name="h" inputmode="decimal" value="20"></label><label>Custo da hora (R$)<input name="ch" inputmode="decimal" value="${valorBr(f.custoHora) || '80'}"></label></form><div class="mos-cards" id="mos-sim"></div>
      <p class="mos-sub">Simulação antes de impostos e despesas indiretas não informadas. Nada é gravado.</p>`;
  }
  function simular(form) {
    const n = k => Number(String(form.elements[k].value || '0').replace(/\./g, '').replace(',', '.')) || 0;
    const v = n('v'), custos = n('c') + n('h') * n('ch'), res = v - custos, mg = v ? res / v * 100 : 0;
    el.querySelector('#mos-sim').innerHTML = `<div class="mos-card${res < 0 ? ' is-alerta' : ''}"><small>Resultado estimado</small><b>${reais(Math.round(res * 100))}</b><span>custos ${reais(Math.round(custos * 100))}</span></div><div class="mos-card${mg < 20 ? ' is-alerta' : ''}"><small>Margem estimada</small><b>${mg.toFixed(1).replace('.', ',')}%</b><span>${mg < 20 ? 'abaixo de 20%: revise preço ou escopo' : 'resultado ÷ valor do contrato'}</span></div>`;
  }

  // ---------- Atendimento (Fase 3) ----------
  let abaAt = 'caixa', chamSel = null, novoDe = null;
  const ORIGEM = { mensagem: '💬 Mensagem', solicitacao: '📋 Solicitação', ia: '🤖 IA', manual: '✍️ Manual' };
  const horaBr = iso => iso ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
  async function telaAtendimento() {
    const p = cache.at = await api('atendimento'), i = p.indicadores;
    const clientes = cache.clientesLista || (cache.clientesLista = (await api('clientes')).items);
    const optCli = (v, vazio = '—') => `<option value="">${vazio}</option>` + clientes.map(c => `<option value="${esc(c.id)}"${c.id === v ? ' selected' : ''}>${esc(c.nome)}</option>`).join('');
    const opt = (obj, v) => Object.entries(obj).map(([k, t]) => `<option value="${k}"${k === v ? ' selected' : ''}>${esc(t)}</option>`).join('');
    const abas = `<div class="mos-abas">${[['caixa', `Caixa de entrada (${p.caixa.length})`], ['chamados', `Chamados (${i.abertos})`], ['satisfacao', 'Satisfação e risco'], ['comunicados', 'Comunicados']].map(([k, t]) => `<button type="button" data-aba-at="${k}" class="${abaAt === k ? 'is-on' : ''}">${t}</button>`).join('')}</div>`;
    const topo = `<h2>Atendimento</h2><div class="mos-cards">
      <div class="mos-card"><small>Chamados abertos</small><b>${i.abertos}</b><span>${i.atrasados} fora do prazo</span></div>
      <div class="mos-card"><small>Tempo médio de resposta</small><b>${i.tempoMedioResposta === null ? '—' : i.tempoMedioResposta + ' h'}</b><span>${i.dentroDoSla === null ? 'sem respostas ainda' : i.dentroDoSla + '% dentro do prazo'}</span></div>
      <div class="mos-card"><small>CSAT</small><b>${i.csat === null ? '—' : i.csat + '%'}</b><span>${i.csatRespostas} avaliação(ões) 4 ou 5</span></div>
      <div class="mos-card"><small>NPS</small><b>${i.nps === null ? '—' : i.nps}</b><span>${i.npsRespostas} resposta(s)</span></div></div>${abas}`;
    if (chamSel) {
      const t = await api('chamado/' + encodeURIComponent(chamSel));
      return `<button type="button" class="city-pill" data-voltar-at>← Chamados</button><h2>#${t.numero} ${esc(t.titulo)} <small>${esc(t.cliente || 'sem cliente')} · ${ORIGEM[t.origem]}</small></h2>
        <p class="mos-sub">Responder até ${horaBr(t.sla.prazoResposta)}${t.sla.respostaAtrasada ? ' <span class="mos-tag is-alerta">resposta fora do prazo</span>' : ''} · resolver até ${horaBr(t.sla.prazoResolucao)}${t.sla.resolucaoAtrasada ? ' <span class="mos-tag is-alerta">resolução fora do prazo</span>' : ''}</p>
        ${t.descricao ? `<blockquote class="mos-citacao">${esc(t.descricao)}</blockquote>` : ''}
        <form class="mos-linha" data-form="chamado"><label>Status<select name="status">${opt(p.status, t.status)}</select></label><label>Tipo<select name="tipo">${opt(p.tipos, t.tipo)}</select></label>
          <label>Prioridade<select name="prioridade">${p.prioridades.map(x => `<option${x === t.prioridade ? ' selected' : ''}>${x}</option>`).join('')}</select></label>
          ${t.primeira_resposta_em ? '' : '<label class="mos-check"><input type="checkbox" name="respondido" value="1"> já respondi o cliente</label>'}<label class="mos-largo">Nota interna<input name="nota" maxlength="2000"></label><button class="city-pill strong">Salvar</button></form>
        <div class="mos-linha">${t.encaminhado.some(e => e.para === 'tarefa') ? '<span class="mos-tag is-ok">virou tarefa da Nana</span>' : '<button type="button" class="city-pill" data-cham-acao="tarefa">Virar tarefa da Nana</button>'}
          ${t.encaminhado.some(e => e.para === 'crm') ? '<span class="mos-tag is-ok">está no CRM</span>' : '<button type="button" class="city-pill" data-cham-acao="oportunidade">Virar oportunidade no CRM</button>'}
          ${t.projeto_id ? `<button type="button" class="city-pill" data-abrir='${esc(JSON.stringify({ app: 'mensagens' }))}'>Responder nas mensagens ↗</button>` : ''}</div>
        ${['resolvido', 'fechado'].includes(t.status) ? `<form class="mos-linha" data-form="csat"><label>Satisfação do cliente (1 a 5)<select name="nota">${[5, 4, 3, 2, 1].map(n => `<option${n === t.csat ? ' selected' : ''}>${n}</option>`).join('')}</select></label><input name="comentario" placeholder="O que o cliente disse"><button class="city-pill">Registrar</button></form>` : ''}
        <h3>Histórico</h3><ul class="mos-lista">${t.historico.slice().reverse().map(h => `<li><small>${horaBr(h.em)} · ${esc(h.por)}</small> ${esc(h.evento)}</li>`).join('')}</ul>`;
    }
    if (abaAt === 'caixa') return topo + `<p class="mos-sub">Tudo o que chegou pelas mensagens, solicitações e conversas da Nena e da Nany e ainda não virou chamado. A resposta continua no programa de origem (↗).</p>
      <table class="mos-tabela"><tbody>${p.caixa.map((x, n) => `<tr class="${x.naoLida ? 'is-nova' : ''}"><td>${ORIGEM[x.origem]}${x.agente ? ' · ' + x.agente : ''}<small>${horaBr(x.em)}</small></td><td><b>${esc(x.cliente)}</b>${x.projeto ? `<small>${esc(x.projeto)}</small>` : ''}<div>${esc(x.texto)}</div></td>
        <td class="mos-acoes-cel"><button type="button" class="mos-link" data-abrir='${esc(JSON.stringify(x.abrir))}'>abrir ↗</button> <button type="button" class="mos-link" data-virar="${n}">virar chamado</button></td></tr>
        ${novoDe === n ? `<tr class="mos-det"><td colspan="3"><form class="mos-linha" data-form="novo-chamado" data-n="${n}"><input name="titulo" required maxlength="160" placeholder="Título do chamado" value="${esc(x.texto.slice(0, 80))}"><select name="tipo">${opt(p.tipos, x.origem === 'solicitacao' ? 'alteracao' : 'suporte')}</select><select name="prioridade">${p.prioridades.map(y => `<option${y === 'normal' ? ' selected' : ''}>${y}</option>`).join('')}</select><button class="city-pill strong">Abrir chamado</button></form></td></tr>` : ''}`).join('') || '<tr><td>Nada pendente. 💗</td></tr>'}</tbody></table>`;
    if (abaAt === 'chamados') return topo + `<details class="mos-cat"><summary>+ Chamado manual (telefone, WhatsApp, e-mail…)</summary><form class="mos-linha" data-form="novo-chamado"><select name="cliente_id" aria-label="Cliente">${optCli('', 'Sem cliente')}</select><input name="titulo" required maxlength="160" placeholder="Título"><select name="tipo">${opt(p.tipos, 'suporte')}</select><select name="prioridade">${p.prioridades.map(y => `<option${y === 'normal' ? ' selected' : ''}>${y}</option>`).join('')}</select><input name="descricao" placeholder="O que o cliente pediu" class="mos-largo"><button class="city-pill">Abrir</button></form></details>
      <table class="mos-tabela"><thead><tr><th>#</th><th>Chamado</th><th>Status</th><th>Prazo</th></tr></thead><tbody>${p.tickets.map(t => `<tr><td>${t.numero}</td><td><button type="button" class="mos-link" data-cham="${esc(t.id)}">${esc(t.titulo)}</button><small>${esc(t.cliente || 'sem cliente')} · ${esc(p.tipos[t.tipo])} · ${t.prioridade}</small></td>
        <td>${esc(p.status[t.status])}</td><td>${(t.sla.respostaAtrasada || t.sla.resolucaoAtrasada) && !['resolvido', 'fechado'].includes(t.status) ? '<span class="mos-tag is-alerta">atrasado</span>' : ['resolvido', 'fechado'].includes(t.status) ? '✔' : horaBr(t.primeira_resposta_em ? t.sla.prazoResolucao : t.sla.prazoResposta)}</td></tr>`).join('') || '<tr><td colspan="4">Nenhum chamado ainda.</td></tr>'}</tbody></table>
      <p class="mos-sub">Prazos (resposta/resolução): urgente 4h/24h · alta 8h/48h · normal 24h/72h · baixa 48h/7 dias, contados em horas corridas.</p>`;
    if (abaAt === 'satisfacao') return topo + `<h3>Clientes com risco de cancelamento</h3><ul class="mos-lista">${p.risco.map(r => `<li><b>${esc(r.cliente)}</b>: ${r.sinais} sinal(is) (reclamações em 90 dias e NPS até 6 em 180 dias)</li>`).join('') || '<li>Nenhum sinal de risco.</li>'}</ul>
      <h3>Registrar NPS</h3><form class="mos-linha" data-form="nps"><select name="cliente_id" required aria-label="Cliente">${optCli('')}</select><label>De 0 a 10, quanto indicaria a MA RY?<select name="nota">${[10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0].map(n => `<option>${n}</option>`).join('')}</select></label><input name="comentario" placeholder="Comentário do cliente"><button class="city-pill">Registrar</button></form>
      <p class="mos-sub">CSAT e NPS são registrados por você a partir do que o cliente respondeu: o sistema não pergunta sozinho.</p>`;
    return topo + `<form class="mos-servico" data-form="comunicado"><label>Para<select name="destino"><option value="todos">Todos os clientes ativos</option>${clientes.map(c => `<option value="${esc(c.id)}">${esc(c.nome)}</option>`).join('')}</select></label><label class="mos-largo">Título<input name="titulo" required maxlength="160"></label><label class="mos-largo">Texto<textarea name="texto" required maxlength="500"></textarea></label><button class="city-pill strong">Revisar envio</button></form>
      <p class="mos-sub">O comunicado aparece nas notificações da Área do Cliente. Antes de enviar, você confirma quantas pessoas vão receber.</p>
      <h3>Enviados</h3><ul class="mos-lista">${p.comunicados.map(c => `<li><small>${horaBr(c.em)}</small> <b>${esc(c.titulo)}</b> → ${esc(c.destino)} (${c.enviados})</li>`).join('') || '<li>Nenhum ainda.</li>'}</ul>`;
  }

  // ---------- Projetos e tarefas (Fase 3) ----------
  let vistaPj = 'kanban', tarefaSel = null, filtroPj = { cliente: '', area: '', responsavel: '' }, paiNova = null;
  const PRI = { urgente: '🔴', alta: '🟠', normal: '', baixa: '⚪' };
  async function telaProjetos() {
    const clientes = cache.clientesLista || (cache.clientesLista = (await api('clientes')).items);
    const q = cache.pj = await api('tarefas-os?' + new URLSearchParams(filtroPj));
    const optCli = (v, vazio) => `<option value="">${vazio}</option>` + clientes.map(c => `<option value="${esc(c.id)}"${c.id === v ? ' selected' : ''}>${esc(c.nome)}</option>`).join('');
    if (tarefaSel) return telaTarefa(tarefaSel === 'nova' ? null : await api('tarefa-os/' + encodeURIComponent(tarefaSel)), q, optCli);
    const r = q.resumo, card = t => {
      const i = COLUNAS_PJ.indexOf(t.coluna);
      return `<div class="mos-tcard${t.atrasada ? ' is-alerta' : ''}"><button type="button" class="mos-link" data-tarefa="${esc(t.id)}">${PRI[t.prioridade]} ${esc(t.titulo)}</button>
        <small>${esc([t.area, t.cliente || t.projeto].filter(Boolean).join(' · '))}</small>
        <small>${t.prazo ? (t.atrasada ? '⚠ ' : '') + data(t.prazo) : 'sem prazo'} · ${esc(t.responsavel)}${t.estimado_h ? ` · ${t.gasto_h}/${t.estimado_h}h` : t.gasto_h ? ' · ' + t.gasto_h + 'h' : ''}${t.checklist[1] ? ` · ☑ ${t.checklist[0]}/${t.checklist[1]}` : ''}${t.subtarefas ? ' · ' + t.subtarefas + ' sub' : ''}${t.recorrencia ? ' · ↻' : ''}</small>
        ${t.bloqueada ? '<small class="mos-bloq">🔒 aguardando outra tarefa</small>' : ''}${t.estourou ? '<small class="mos-bloq">passou do tempo estimado</small>' : ''}
        <span class="mos-mover">${i > 0 ? `<button type="button" data-mover="${esc(t.id)}" data-para="${COLUNAS_PJ[i - 1]}" aria-label="Voltar para ${esc(q.colunas[i - 1][1])}">←</button>` : ''}${i < 3 ? `<button type="button" data-mover="${esc(t.id)}" data-para="${COLUNAS_PJ[i + 1]}" aria-label="Avançar para ${esc(q.colunas[i + 1][1])}">→</button>` : ''}</span></div>`;
    };
    const abas = `<div class="mos-abas">${[['kanban', 'Quadro'], ['lista', 'Lista'], ['capacidade', 'Capacidade']].map(([k, t]) => `<button type="button" data-vista-pj="${k}" class="${vistaPj === k ? 'is-on' : ''}">${t}</button>`).join('')}</div>`;
    const filtros = `<div class="mos-linha"><select data-filtro-pj="cliente" aria-label="Cliente">${optCli(filtroPj.cliente, 'Todos os clientes')}</select><select data-filtro-pj="area" aria-label="Área"><option value="">Todas as áreas</option>${q.areas.map(a => `<option${a === filtroPj.area ? ' selected' : ''}>${a}</option>`).join('')}</select>
      <select data-filtro-pj="responsavel" aria-label="Responsável"><option value="">Todos</option>${q.responsaveis.map(a => `<option${a === filtroPj.responsavel ? ' selected' : ''}>${esc(a)}</option>`).join('')}</select><button type="button" class="city-pill strong" data-tarefa="nova">+ Tarefa</button></div>`;
    const topo = `<h2>Projetos e tarefas <small>${r.abertas} aberta(s) · ${r.atrasadas} atrasada(s)${r.estouradas ? ' · ' + r.estouradas + ' passaram do tempo' : ''}</small></h2>${abas}${filtros}`;
    if (vistaPj === 'kanban') return topo + `<div class="mos-kanban mos-kanban-pj">${q.colunas.map(([k, n]) => { const its = q.itens.filter(t => t.coluna === k && !t.pai_id); return `<div class="mos-col"><h4>${n} <small>${its.length}</small></h4>${its.map(card).join('') || '<p class="mos-vazio">—</p>'}</div>`; }).join('')}</div>
      <p class="mos-sub">Subtarefas aparecem dentro da tarefa principal. Só conclui com dependências, subtarefas e checklist resolvidos. As tarefas das agentes ficam em Agentes de IA.</p>`;
    if (vistaPj === 'lista') return topo + `<table class="mos-tabela"><thead><tr><th>Tarefa</th><th>Coluna</th><th>Prazo</th><th>Horas</th></tr></thead><tbody>${q.itens.map(t => `<tr><td><button type="button" class="mos-link" data-tarefa="${esc(t.id)}">${t.pai_id ? '↳ ' : ''}${PRI[t.prioridade]} ${esc(t.titulo)}</button><small>${esc([t.area, t.cliente, t.responsavel].filter(Boolean).join(' · '))}</small></td>
      <td>${esc(q.colunas.find(c => c[0] === t.coluna)[1])}</td><td>${t.prazo ? data(t.prazo) : '—'}${t.atrasada ? ' <span class="mos-tag is-alerta">atrasada</span>' : ''}</td><td>${t.gasto_h}${t.estimado_h ? '/' + t.estimado_h : ''}h</td></tr>`).join('') || '<tr><td colspan="4">Nenhuma tarefa.</td></tr>'}</tbody></table>`;
    return topo + `<form class="mos-linha" data-form="capacidade"><label>Sua capacidade por semana (horas)<input name="horas" inputmode="decimal" value="${q.capacidade}"></label><button class="city-pill">Salvar</button></form>
      <table class="mos-tabela"><thead><tr><th>Semana</th><th>Horas que faltam</th><th>Tarefas</th></tr></thead><tbody>${q.semanas.map((s, i) => `<tr><td>${data(s.inicio)} a ${data(s.fim)}${i === 0 ? '<small>inclui atrasadas</small>' : ''}</td>
      <td><i class="mos-bar ${s.sobrecarga ? 'sai' : 'ent'}" style="width:${Math.min(100, Math.round(s.horas / s.capacidade * 100))}%"></i>${s.horas}h de ${s.capacidade}h${s.sobrecarga ? ' <span class="mos-tag is-alerta">sobrecarga</span>' : ''}</td><td>${s.tarefas}${s.semEstimativa ? `<small>${s.semEstimativa} sem estimativa de horas</small>` : ''}</td></tr>`).join('')}</tbody></table>
      <p class="mos-sub">Horas que faltam = estimado − gasto das tarefas abertas, pela semana do prazo. Tarefa sem estimativa não entra na conta: estime para enxergar a carga real.</p>`;
  }
  const COLUNAS_PJ = ['afazer', 'execucao', 'aprovacao', 'concluido'];
  function telaTarefa(t, q, optCli) {
    const outras = q.itens.filter(x => x.id !== t?.id && x.coluna !== 'concluido' && !x.pai_id);
    return `<button type="button" class="city-pill" data-voltar-pj>← ${t?.pai_id ? 'Tarefa principal' : 'Quadro'}</button><h2>${t ? esc(t.titulo) : paiNova ? 'Nova subtarefa' : 'Nova tarefa'} ${t ? `<small>${esc(q.colunas.find(c => c[0] === t.coluna)[1])}</small>` : ''}</h2>
      ${t?.bloqueios?.length && t.coluna !== 'concluido' ? `<p class="mos-sub">Para concluir falta: ${esc(t.bloqueios.join('; '))}.</p>` : ''}
      <form class="mos-servico" data-form="tarefa"><label class="mos-largo">Título<input name="titulo" required maxlength="200" value="${esc(t?.titulo || '')}"></label>
        <label>Área<select name="area"><option value="">—</option>${q.areas.map(a => `<option${a === t?.area ? ' selected' : ''}>${a}</option>`).join('')}</select></label>
        <label>Cliente<select name="cliente_id">${optCli(t?.cliente_id || filtroPj.cliente || '', 'Interno da MA RY')}</select></label>
        <label>Coluna<select name="coluna">${q.colunas.map(([k, n]) => `<option value="${k}"${k === (t?.coluna || 'afazer') ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
        <label>Prioridade<select name="prioridade">${q.prioridades.map(p => `<option${p === (t?.prioridade || 'normal') ? ' selected' : ''}>${p}</option>`).join('')}</select></label>
        <label>Responsável<input name="responsavel" maxlength="80" value="${esc(t?.responsavel || 'Mary')}"></label><label>Início<input type="date" name="inicio" value="${esc(t?.inicio || '')}"></label><label>Prazo<input type="date" name="prazo" value="${esc(t?.prazo || '')}"></label>
        <label>Tempo estimado (h)<input name="estimado_h" inputmode="decimal" value="${t?.estimado_h ?? ''}"></label>
        <label>Repetir<select name="recorrencia"><option value="">Não repete</option><option value="semanal"${t?.recorrencia === 'semanal' ? ' selected' : ''}>Toda semana</option><option value="mensal"${t?.recorrencia === 'mensal' ? ' selected' : ''}>Todo mês</option></select></label>
        <label class="mos-largo">Depende de (só começa depois delas)<select name="depende_de" multiple size="${Math.min(5, Math.max(2, outras.length))}">${outras.map(x => `<option value="${esc(x.id)}"${t?.depende_de?.includes(x.id) ? ' selected' : ''}>${esc(x.titulo)}</option>`).join('')}</select></label>
        <fieldset class="mos-largo mos-check-lista"><legend>Checklist (critério de conclusão)</legend>${(t?.checklist || []).map((i, n) => `<label class="mos-check"><input type="checkbox" name="ck_ok_${n}"${i.ok ? ' checked' : ''}><input name="ck_t_${n}" value="${esc(i.t)}" aria-label="Item ${n + 1}"></label>`).join('')}<label class="mos-check"><input type="checkbox" disabled><input name="ck_novo" placeholder="Novo item"></label></fieldset>
        <label class="mos-largo">Critérios de conclusão<textarea name="criterios" rows="2">${esc(t?.criterios || '')}</textarea></label><label class="mos-largo">Descrição<textarea name="descricao" rows="3">${esc(t?.descricao || '')}</textarea></label>
        <button class="city-pill strong">${t ? 'Salvar' : 'Criar'}</button></form>
      ${t ? `<h3>Tempo <small>${t.gasto_h}h gastas${t.estimado_h ? ' de ' + t.estimado_h + 'h estimadas' : ''}</small></h3><form class="mos-linha" data-form="tempo"><input name="horas" inputmode="decimal" placeholder="Horas" required><input name="nota" placeholder="O que foi feito"><button class="city-pill">Registrar tempo</button></form>
        ${t.cliente_id ? '<p class="mos-sub">O tempo registrado entra na rentabilidade deste cliente no Financeiro.</p>' : ''}
        ${t.pai_id ? '' : `<h3>Subtarefas</h3><ul class="mos-lista">${t.subtarefas.map(s => `<li><button type="button" class="mos-link" data-tarefa="${esc(s.id)}">${esc(s.titulo)}</button> · ${esc(q.colunas.find(c => c[0] === s.coluna)[1])}</li>`).join('') || '<li>Nenhuma.</li>'}</ul><button type="button" class="city-pill" data-nova-sub="${esc(t.id)}">+ Subtarefa</button>`}
        <h3>Histórico</h3><ul class="mos-lista">${t.historico.slice().reverse().slice(0, 40).map(h => `<li><small>${data(h.em)} · ${esc(h.por)}</small> ${esc(h.evento)}</li>`).join('')}</ul>` : ''}`;
  }
  function lerTarefa(f) {
    const d = { checklist: [] };
    for (const el2 of f.elements) {
      if (!el2.name || el2.name.startsWith('ck_') || el2.name === 'depende_de') continue;
      d[el2.name] = el2.value;
    }
    for (let n = 0; f.elements['ck_t_' + n]; n++) d.checklist.push({ t: f.elements['ck_t_' + n].value, ok: f.elements['ck_ok_' + n].checked });
    if (f.elements.ck_novo.value.trim()) d.checklist.push({ t: f.elements.ck_novo.value, ok: false });
    d.depende_de = [...f.elements.depende_de.selectedOptions].map(o => o.value);
    return d;
  }

  let estAba = 'biblioteca', estTipo = '', estFiltro = { cliente: '', q: '' }, estSel = null, estNovoTipo = 'brandkit', estPrompt = null;
  const EST_STATUS = { rascunho: 'rascunho', revisao: 'em revisão', aprovado: 'aprovado', arquivado: 'arquivado' };
  const EST_LIC = { ok: '', falta: 'falta licença', sem: 'sem licença', vencida: 'licença vencida', vence: 'licença vence em breve', interna: 'só referência interna' };
  const estArq = id => '/api/os/estudio/' + encodeURIComponent(id) + '/arquivo';
  async function telaEstudio() {
    const q = cache.est = await api('estudio?' + new URLSearchParams({ tipo: estTipo, ...estFiltro }));
    if (estSel) return telaCriativo(estSel === 'novo' ? null : await api('estudio/' + encodeURIComponent(estSel)), q);
    const optCli = v => `<option value="">MA RY e clientes</option><option value="mary"${v === 'mary' ? ' selected' : ''}>Só MA RY</option>` + q.clientes.map(c => `<option value="${esc(c.id)}"${c.id === v ? ' selected' : ''}>${esc(c.nome)}</option>`).join('');
    const abas = `<div class="mos-abas">${[['biblioteca', 'Biblioteca'], ['licencas', `Licenças${q.licencas.length ? ' (' + q.licencas.length + ')' : ''}`], ['portfolio', `Portfólio (${q.portfolio.length})`], ['prompts', 'Gerador de prompts']].map(([k, t]) => `<button type="button" data-est-aba="${k}" class="${estAba === k ? 'is-on' : ''}">${t}</button>`).join('')}</div>`;
    const topo = `<h2>Estúdio criativo <small>a aprovação autoral final é sempre sua; a Mary só apoia</small></h2>${abas}`;
    const tag = s => s && EST_LIC[s] ? ` <span class="mos-tag${s === 'vence' || s === 'interna' ? '' : ' is-alerta'}">${EST_LIC[s]}</span>` : '';
    const nomeTipo = t => q.tipos.find(x => x.id === t)?.nome || t;
    if (estAba === 'licencas') return topo + `<p class="mos-sub">Imagem e audiovisual só entram com licença informada. Sem licença ou vencida não aprova nem vai para o portfólio.</p>
      <table class="mos-tabela"><thead><tr><th>Item</th><th>Cliente</th><th>Situação</th><th>Validade</th></tr></thead><tbody>${q.licencas.map(i => `<tr><td><button type="button" class="mos-link" data-est-sel="${esc(i.id)}">${esc(i.titulo)}</button> <small>${esc(nomeTipo(i.tipo))} v${i.versao}</small></td><td>${esc(i.cliente)}</td><td>${tag(i.situacao_licenca)}</td><td>${i.licenca_validade ? data(i.licenca_validade) : '—'}</td></tr>`).join('') || '<tr><td colspan="4">Nenhuma pendência de licença.</td></tr>'}</tbody></table>`;
    if (estAba === 'portfolio') return topo + `<p class="mos-sub">Só trabalho aprovado, com licença válida e autorização escrita do cliente para divulgar.</p>
      <div class="mos-est-grade">${q.portfolio.map(i => cardEst(i, nomeTipo, tag, `<small>✔ ${esc(i.autorizacao)}</small>`)).join('') || '<p class="mos-vazio">Nada no portfólio ainda.</p>'}</div>`;
    if (estAba === 'prompts') return topo + `<form class="mos-servico" data-form="est-prompt"><label>Cliente<select name="cliente_id"><option value="">MA RY</option>${q.clientes.map(c => `<option value="${esc(c.id)}">${esc(c.nome)}</option>`).join('')}</select></label>
        <label>Formato<input name="formato" maxlength="80" placeholder="ex.: um carrossel de 5 slides"></label><label class="mos-largo">Finalidade<input name="finalidade" maxlength="300" placeholder="ex.: lançar a promoção de dezembro"></label>
        <label>Ferramenta<input name="ferramenta" maxlength="60" placeholder="ex.: Midjourney, Canva, ChatGPT"></label><label class="mos-largo">Pedido extra<textarea name="extra" rows="2"></textarea></label>
        <label class="mos-check"><input type="checkbox" name="salvar"> Salvar na biblioteca de prompts</label><label class="mos-largo">Título (se salvar)<input name="titulo" maxlength="160"></label><button class="city-pill strong">Gerar prompt</button></form>
      ${estPrompt ? `<h3>Prompt <small>${estPrompt.usou_brandkit ? 'brand kit: ' + esc(estPrompt.usou_brandkit) : 'sem brand kit cadastrado'} · ${estPrompt.fatos} fato(s) da City</small></h3><textarea class="mos-prompt" readonly rows="10">${esc(estPrompt.prompt)}</textarea>` : ''}
      <p class="mos-sub">Montado sem IA: usa o brand kit do cliente e só respostas confirmadas da The Mary City. Hipóteses e interpretações ficam de fora.</p>`;
    const chips = `<div class="mos-linha mos-est-tipos"><button type="button" data-est-tipo="" class="${estTipo ? '' : 'is-on'}">Tudo</button>${q.tipos.map(t => `<button type="button" data-est-tipo="${t.id}" class="${estTipo === t.id ? 'is-on' : ''}">${t.icone} ${esc(t.nome)} <small>${t.total}</small></button>`).join('')}</div>`;
    const filtros = `<div class="mos-linha"><select data-filtro-est="cliente" aria-label="Cliente">${optCli(estFiltro.cliente)}</select><input type="search" data-filtro-est="q" placeholder="Buscar título, tag ou texto" value="${esc(estFiltro.q)}" aria-label="Buscar">
      <select data-est-novo-tipo aria-label="Tipo do novo item">${q.tipos.map(t => `<option value="${t.id}"${t.id === (estTipo || estNovoTipo) ? ' selected' : ''}>${t.icone} ${esc(t.nome)}</option>`).join('')}</select><button type="button" class="city-pill strong" data-est-sel="novo">+ Novo</button></div>`;
    return topo + chips + filtros + `<div class="mos-est-grade">${q.itens.map(i => cardEst(i, nomeTipo, tag)).join('') || '<p class="mos-vazio">Nada aqui ainda.</p>'}</div>
      <p class="mos-sub">Aprovado fica travado: para mudar, crie uma nova versão (as anteriores ficam guardadas). Cada grupo mostra a versão final ou a mais recente.</p>`;
  }
  function cardEst(i, nomeTipo, tag, extra = '') {
    const img = i.arquivo && /^image\//.test(i.arquivo.type) ? `<img src="${estArq(i.id)}" alt="" loading="lazy">` : `<span class="mos-est-ico">${i.arquivo ? (/^audio\//.test(i.arquivo.type) ? '🎧' : '📄') : i.link ? '🔗' : '📝'}</span>`;
    return `<button type="button" class="mos-est-card" data-est-sel="${esc(i.id)}">${img}<b>${esc(i.titulo)}</b><small>${esc(nomeTipo(i.tipo))}${i.subtipo ? ' · ' + esc(i.subtipo) : ''} · ${esc(i.cliente)}</small>
      <small><span class="mos-tag${i.status === 'aprovado' ? ' is-ok' : ''}">${EST_STATUS[i.status]}</span> v${i.versao}${i.versoes > 1 ? ' de ' + i.versoes : ''}${i.final ? ' · final' : ''}${i.portfolio ? ' · portfólio' : ''}${tag(i.situacao_licenca)}</small>${extra}</button>`;
  }
  function telaCriativo(it, q) {
    const tipo = it?.tipo || estNovoTipo, d = it?.dados || {}, trav = it && (it.status === 'aprovado' || it.status === 'arquivado');
    const nome = q.tipos.find(x => x.id === tipo)?.nome || tipo, sel = (v, a) => v === a ? ' selected' : '';
    const textoRotulo = { brandkit: 'Notas da marca', referencia: 'Por que inspira', copy: 'Texto', roteiro: 'Roteiro (cena, imagem, áudio, fala, tempo)', campanha: 'Conceito', prompt: 'Prompt', personagem: 'Identidade e referências', template: 'Como usar' }[tipo] || 'Descrição';
    const outros = q.itens.filter(x => x.id !== it?.id && x.tipo !== 'campanha');
    const prev = it?.arquivo ? (/^image\//.test(it.arquivo.type) ? `<img class="mos-est-prev" src="${estArq(it.id)}" alt="">` : /^audio\//.test(it.arquivo.type) ? `<audio controls src="${estArq(it.id)}"></audio>` : `<a class="mos-link" href="${estArq(it.id)}" target="_blank" rel="noopener">Abrir ${esc(it.arquivo.name)} ↗</a>`) : '';
    return `<button type="button" class="city-pill" data-est-sel="">← Estúdio</button><h2>${it ? esc(it.titulo) : 'Novo: ' + esc(nome)} ${it ? `<small>${esc(nome)} · v${it.versao} · ${EST_STATUS[it.status]}${it.final ? ' · versão final' : ''}</small>` : ''}</h2>
      ${it?.impede_uso ? `<p class="mos-sub mos-bloq">Não pode ser aprovado nem divulgado: ${esc(it.impede_uso)}.</p>` : ''}${trav ? `<p class="mos-sub">${it.status === 'aprovado' ? 'Aprovado e travado. Para mudar, crie uma nova versão.' : 'Arquivado.'}</p>` : ''}${prev}
      <form class="mos-servico" data-form="criativo" data-tipo="${tipo}"><fieldset class="mos-largo mos-campos"${trav ? ' disabled' : ''}>
        <label class="mos-largo">Título<input name="titulo" required maxlength="160" value="${esc(it?.titulo || '')}"></label>
        <label>Cliente<select name="cliente_id"><option value="">MA RY</option>${q.clientes.map(c => `<option value="${esc(c.id)}"${sel(c.id, it?.cliente_id)}>${esc(c.nome)}</option>`).join('')}</select></label>
        ${q.subtipos[tipo] ? `<label>Tipo<select name="subtipo"><option value="">—</option>${q.subtipos[tipo].map(s => `<option${sel(s, d.subtipo)}>${s}</option>`).join('')}</select></label>` : ''}
        ${tipo === 'brandkit' ? `<label class="mos-largo">Cores (hex, separadas por vírgula)<input name="cores" value="${esc((d.cores || []).join(', '))}" placeholder="#FB0790, #FEFFC7"></label>${d.cores?.length ? `<div class="mos-largo mos-cores">${d.cores.map(c => `<i style="background:${esc(c)}" title="${esc(c)}"></i>`).join('')}</div>` : ''}
          <label class="mos-largo">Fontes<input name="fontes" value="${esc((d.fontes || []).join(', '))}"></label><label class="mos-largo">Tom de voz<input name="tom" maxlength="1000" value="${esc(d.tom || '')}"></label><label class="mos-largo">Elementos gráficos<input name="elementos" maxlength="1000" value="${esc(d.elementos || '')}"></label>` : ''}
        ${tipo === 'campanha' ? `<label class="mos-largo">Desdobramentos (peças da campanha)<select name="desdobramentos" multiple size="${Math.min(6, Math.max(2, outros.length))}">${outros.map(x => `<option value="${esc(x.id)}"${d.desdobramentos?.includes(x.id) ? ' selected' : ''}>${esc(x.titulo)}</option>`).join('')}</select></label>` : ''}
        <label class="mos-largo">${textoRotulo}<textarea name="texto" rows="${['roteiro', 'copy', 'prompt'].includes(tipo) ? 8 : 3}">${esc(it?.texto || '')}</textarea></label>
        <label>Tags<input name="tags" value="${esc(it?.tags || '')}" placeholder="separe por vírgula"></label><label>Link (https)<input name="link" type="url" value="${esc(it?.link || '')}"></label>
        <label class="mos-largo">Arquivo (imagem, GIF, PDF ou áudio, até 40 MB)${it?.arquivo ? ` · atual: ${esc(it.arquivo.name)}` : ''}<input type="file" name="arquivo"></label>
        <fieldset class="mos-largo"><legend>Licença e direitos de uso${['imagem', 'audiovisual'].includes(tipo) ? ' (obrigatório)' : ''}</legend>
          <label>Licença<select name="licenca"><option value="">${tipo === 'referencia' ? 'Só referência interna' : 'Não informada'}</option>${Object.entries(q.licencas_tipos).map(([k, v]) => `<option value="${k}"${sel(k, it?.licenca)}>${esc(v)}</option>`).join('')}</select></label>
          <label>Válida até<input type="date" name="licenca_validade" value="${esc(it?.licenca_validade || '')}"></label><label class="mos-largo">Fonte / comprovante<input name="licenca_fonte" maxlength="300" value="${esc(it?.licenca_fonte || '')}"></label><label class="mos-largo">Onde pode usar<input name="licenca_escopo" maxlength="500" value="${esc(it?.licenca_escopo || '')}"></label></fieldset>
        <button class="city-pill strong">${it ? 'Salvar' : 'Criar'}</button></fieldset></form>
      ${it ? `<h3>Aprovação <small>só você aprova</small></h3><div class="mos-linha">${it.status === 'rascunho' ? '<button type="button" class="city-pill" data-est-status="revisao">Enviar para revisão</button>' : ''}${['rascunho', 'revisao'].includes(it.status) ? `<button type="button" class="city-pill strong" data-est-status="aprovado"${it.impede_uso ? ' disabled' : ''}>Aprovar</button>` : ''}${it.status === 'revisao' ? '<button type="button" class="city-pill" data-est-status="rascunho">Voltar a rascunho</button>' : ''}
          <button type="button" class="city-pill" data-est-versao>Nova versão</button>${it.status === 'aprovado' && !it.final ? '<button type="button" class="city-pill" data-est-final>Marcar como versão final</button>' : ''}${it.status !== 'arquivado' ? '<button type="button" class="city-pill" data-est-status="arquivado">Arquivar</button>' : ''}</div>
        ${it.status === 'aprovado' && !it.impede_uso ? (it.portfolio ? `<p class="mos-sub">No portfólio · ${esc(it.portfolio_autorizacao)}</p><button type="button" class="city-pill" data-est-portfolio-sair>Retirar do portfólio</button>` : `<form class="mos-linha" data-form="est-portfolio"><input name="autorizacao" maxlength="500" placeholder="${it.cliente_id ? 'Quem autorizou divulgar, como e quando' : 'Trabalho próprio da MA RY'}"${it.cliente_id ? ' required' : ''}><button class="city-pill">Incluir no portfólio</button></form>`) : ''}
        <h3>Apoio da Mary <small>vira tarefa para a agente; ela sugere, não aprova</small></h3><form class="mos-linha" data-form="est-mary"><input name="pedido" required maxlength="2000" placeholder="ex.: sugira três direções de legenda"><button class="city-pill">Pedir apoio</button></form>
        <h3>Versões</h3><ul class="mos-lista">${it.versoes.map(v => `<li><button type="button" class="mos-link" data-est-sel="${esc(v.id)}">v${v.versao}</button> · ${EST_STATUS[v.status]}${v.final ? ' · final' : ''}${v.id === it.id ? ' · (esta)' : ''}</li>`).join('')}</ul>
        <h3>Histórico</h3><ul class="mos-lista">${it.historico.slice().reverse().slice(0, 30).map(h => `<li><small>${data(h.em)}</small> ${esc(h.evento)}</li>`).join('')}</ul>` : ''}`;
  }

  async function clique(e) {
    const b = e.target.closest('button'); if (!b) return;
    try {
      if (b.dataset.mos === 'fechar') return fechar();
      if (b.dataset.mos === 'insta') return abrirApp({ app: 'insta' });
      if (b.dataset.dep) { clienteSel = leadSel = propSel = contSel = chamSel = novoDe = tarefaSel = paiNova = estSel = null; estPrompt = null; return mostrar(b.dataset.dep); }
      if (b.dataset.calMes) { const [a, m] = calMes.split('-').map(Number), n = new Date(Date.UTC(a, m - 1 + Number(b.dataset.calMes), 1)); calMes = n.toISOString().slice(0, 7); return mostrar('calendario'); }
      if (b.dataset.cont) { contSel = b.dataset.cont; return mostrar('calendario'); }
      if (b.hasAttribute('data-voltar-cal')) { contSel = null; return mostrar('calendario'); }
      if (b.dataset.abaAt) { abaAt = b.dataset.abaAt; chamSel = novoDe = null; return mostrar('atendimento'); }
      if (b.dataset.cham) { chamSel = b.dataset.cham; return mostrar('atendimento'); }
      if (b.hasAttribute('data-voltar-at')) { chamSel = null; abaAt = 'chamados'; return mostrar('atendimento'); }
      if (b.dataset.virar !== undefined) { novoDe = novoDe === Number(b.dataset.virar) ? null : Number(b.dataset.virar); return mostrar('atendimento'); }
      if (b.dataset.chamAcao) { await api('chamado/' + encodeURIComponent(chamSel), { acao: b.dataset.chamAcao }); aviso(b.dataset.chamAcao === 'tarefa' ? 'A Nana recebeu a tarefa.' : 'Oportunidade criada no CRM.'); return mostrar('atendimento'); }
      if (b.dataset.asaasGerar) {
        const nomes = { PIX: 'um Pix', BOLETO: 'um boleto', UNDEFINED: 'uma cobrança (o cliente escolhe Pix ou boleto)' };
        const amb = cache.asaas?.ambiente === 'sandbox' ? ' no ambiente de TESTE do Asaas' : ' no Asaas em PRODUÇÃO (o cliente recebe uma cobrança real)';
        if (!confirm('Gerar ' + nomes[b.dataset.asaasGerar] + amb + '?')) return;
        await api('asaas/cobrar', { lancamento_id: b.dataset.l, tipo: b.dataset.asaasGerar });
        aviso('Cobrança gerada. O link aparece para o cliente em Meu Arquivo › Financeiro.'); return mostrar('financeiro');
      }
      if (b.dataset.asaasConferir) { const r = await api('asaas/' + encodeURIComponent(b.dataset.asaasConferir) + '/conferir', {}); aviso(r.pagamentoRegistrado ? 'Pago: pagamento registrado.' : 'Ainda não pago no Asaas (' + r.status + ').'); return mostrar('financeiro'); }
      if (b.dataset.asaasCancelar) { if (!confirm('Cancelar este boleto/Pix no Asaas? O cliente não conseguirá mais pagar por ele.')) return; await api('asaas/' + encodeURIComponent(b.dataset.asaasCancelar) + '/cancelar', {}); aviso('Cancelado no Asaas.'); return mostrar('financeiro'); }
      if (b.dataset.vistaPj) { vistaPj = b.dataset.vistaPj; return mostrar('projetos'); }
      if (b.dataset.tarefa) { tarefaSel = b.dataset.tarefa; paiNova = null; return mostrar('projetos'); }
      if (b.dataset.novaSub) { paiNova = b.dataset.novaSub; tarefaSel = 'nova'; return mostrar('projetos'); }
      if (b.hasAttribute('data-voltar-pj')) { const pai = tarefaSel && tarefaSel !== 'nova' ? (await api('tarefa-os/' + encodeURIComponent(tarefaSel))).pai_id : paiNova; tarefaSel = pai || null; paiNova = null; return mostrar('projetos'); }
      if (b.dataset.mover) { await api('tarefa-os/' + encodeURIComponent(b.dataset.mover), { coluna: b.dataset.para }); return mostrar('projetos'); }
      if (b.dataset.estAba) { estAba = b.dataset.estAba; estSel = null; return mostrar('estudio'); }
      if (b.dataset.estTipo !== undefined) { estTipo = b.dataset.estTipo; if (estTipo) estNovoTipo = estTipo; return mostrar('estudio'); }
      if (b.dataset.estSel !== undefined) { if (b.dataset.estSel === 'novo') estNovoTipo = el.querySelector('[data-est-novo-tipo]')?.value || estNovoTipo; estSel = b.dataset.estSel || null; return mostrar('estudio'); }
      if (b.dataset.estStatus) { if (b.dataset.estStatus === 'arquivado' && !confirm('Arquivar este item? Ele sai da biblioteca, do portfólio e deixa de ser a versão final.')) return; await api('estudio/' + encodeURIComponent(estSel) + '/status', { status: b.dataset.estStatus }); aviso('Feito.'); return mostrar('estudio'); }
      if (b.hasAttribute('data-est-versao')) { const r = await api('estudio/' + encodeURIComponent(estSel) + '/versao', {}); estSel = r.id; aviso('Nova versão criada como rascunho.'); return mostrar('estudio'); }
      if (b.hasAttribute('data-est-final')) { await api('estudio/' + encodeURIComponent(estSel) + '/final', {}); aviso('Marcada como versão final.'); return mostrar('estudio'); }
      if (b.hasAttribute('data-est-portfolio-sair')) { await api('estudio/' + encodeURIComponent(estSel) + '/portfolio', { incluir: false }); return mostrar('estudio'); }
      if (b.dataset.abaFin) { abaFin = b.dataset.abaFin; return mostrar('financeiro'); }
      if (b.dataset.finMes) { const [a, m] = finMes.split('-').map(Number); finMes = new Date(Date.UTC(a, m - 1 + Number(b.dataset.finMes), 1)).toISOString().slice(0, 7); return mostrar('financeiro'); }
      if (b.dataset.lanc) { lancAberto = lancAberto === b.dataset.lanc ? null : b.dataset.lanc; return mostrar('financeiro'); }
      if (b.dataset.tirarPag) { if (!confirm('Remover este pagamento? O lançamento volta a ficar em aberto.')) return; await api('pagamento/' + encodeURIComponent(b.dataset.tirarPag) + '/remover', {}); aviso('Pagamento removido.'); return mostrar('financeiro'); }
      if (b.dataset.abaCom) { abaCom = b.dataset.abaCom; return mostrar('comercial'); }
      if (b.dataset.lead) { leadSel = b.dataset.lead; return mostrar('comercial'); }
      if (b.hasAttribute('data-voltar-com')) { leadSel = null; return mostrar('comercial'); }
      if (b.dataset.prop) { propSel = b.dataset.prop; return mostrar('comercial'); }
      if (b.hasAttribute('data-voltar-lead')) { propSel = null; return mostrar('comercial'); }
      if (b.hasAttribute('data-mais-item')) { el.querySelector('.mos-itens').insertAdjacentHTML('beforeend', linhaItem()); return; }
      if (b.hasAttribute('data-tirar-item')) { if (el.querySelectorAll('.mos-item').length > 1) b.closest('.mos-item').remove(); return; }
      if (b.dataset.propAcao) {
        const acao = b.dataset.propAcao;
        if (acao === 'aceita' && !confirm('Registrar que o cliente aceitou? O lead vai para Fechado e a Nana recebe a tarefa de preparar o contrato.')) return;
        await api('proposta/' + encodeURIComponent(propSel), { acao, motivo: el.querySelector('[data-motivo]')?.value });
        aviso('Registrado.'); cache.com = null; return mostrar('comercial');
      }
      if (b.dataset.abrir) return abrirApp(JSON.parse(b.dataset.abrir));
      if (b.dataset.cliente) { clienteSel = b.dataset.cliente; return mostrar('clientes'); }
      if (b.hasAttribute('data-voltar')) { clienteSel = null; return mostrar('clientes'); }
      if (b.dataset.removerMarca) { await api('cliente/' + encodeURIComponent(clienteSel) + '/marca', { remover: b.dataset.removerMarca }); aviso('Removido.'); return mostrar('clientes'); }
      if (b.dataset.servicoAcao) { await api('servicos/' + encodeURIComponent(b.dataset.id), { acao: b.dataset.servicoAcao }); return mostrar('servicos'); }
      if (b.dataset.editarServico) {
        const x = cache.servicos.items.find(i => i.id === b.dataset.editarServico);
        const box = el.querySelector('.mos-editar'); box.innerHTML = '<h3>Editar serviço</h3>' + telaServicos({ ...cache.servicos, items: [] }).match(/<form class="mos-servico"[\s\S]*?<\/form>/)[0];
        const f = box.querySelector('form'); // preenche com os dados atuais
        f.dataset.id = x.id;
        for (const [k, v] of Object.entries({ nome: x.nome, categoria: x.categoria, modalidade: x.modalidade, preco_base: x.preco_base ? (x.preco_base / 100).toFixed(2).replace('.', ',') : '', custo: x.custo ? (x.custo / 100).toFixed(2).replace('.', ',') : '', prazo_dias: x.prazo_dias ?? '', revisoes: x.revisoes ?? '', modelo_contrato: x.modelo_contrato, escopo: x.escopo, entregaveis: x.entregaveis, checklist: x.checklist.join('\n') })) if (f.elements[k]) f.elements[k].value = v;
        box.scrollIntoView({ block: 'start' }); f.elements.nome.focus();
      }
    } catch (err) { aviso(err.message); }
  }
  async function enviar(e) {
    const f = e.target.closest('form[data-form]'); if (!f) return;
    e.preventDefault();
    if (f.dataset.form === 'simulador') return simular(f);
    const d = Object.fromEntries(new FormData(f));
    try {
      if (f.dataset.form === 'campo') await api('cliente/' + encodeURIComponent(clienteSel) + '/campo', { categoria: f.dataset.categoria, campo: d.campo, valor: d.valor, validado: f.elements.validado?.checked || false });
      if (f.dataset.form === 'marca') await api('cliente/' + encodeURIComponent(clienteSel) + '/marca', d);
      if (f.dataset.form === 'avaliacao') await api('cliente/' + encodeURIComponent(clienteSel) + '/avaliacao', d);
      if (f.dataset.form === 'servico') await api('servicos' + (f.dataset.id ? '/' + encodeURIComponent(f.dataset.id) : ''), d);
      if (f.dataset.form === 'config') await api('config', d);
      if (f.dataset.form === 'conteudo') {
        const r = await api('conteudo' + (contSel && contSel !== 'novo' ? '/' + encodeURIComponent(contSel) : ''), d);
        contSel = r.id; cache.cal = null; if (r.aviso) { await mostrar(dep); return aviso(r.aviso); }
      }
      if (f.dataset.form === 'novo-chamado') {
        const it = f.dataset.n !== undefined ? cache.at.caixa[Number(f.dataset.n)] : null;
        const r = await api('chamado', it ? { ...d, origem: it.origem, origem_ref: it.ref } : d); novoDe = null; chamSel = r.id;
      }
      if (f.dataset.form === 'chamado') await api('chamado/' + encodeURIComponent(chamSel), { ...d, respondido: f.elements.respondido?.checked || false });
      if (f.dataset.form === 'csat') await api('chamado/' + encodeURIComponent(chamSel), { acao: 'csat', nota: Number(d.nota), comentario: d.comentario });
      if (f.dataset.form === 'nps') await api('nps', { ...d, nota: Number(d.nota) });
      if (f.dataset.form === 'comunicado') {
        const pv = await api('comunicado', d);
        if (!confirm('Enviar "' + d.titulo + '" para ' + pv.destinatarios + ' cliente(s)? Aparece nas notificações da Área do Cliente.')) return;
        const r = await api('comunicado', { ...d, confirmado: true }); f.reset(); aviso('Enviado para ' + r.enviados + ' cliente(s).'); return mostrar(dep);
      }
      if (f.dataset.form === 'tarefa') {
        const dados = lerTarefa(f);
        if (tarefaSel === 'nova') { const r = await api('tarefa-os', paiNova ? { ...dados, pai_id: paiNova } : dados); tarefaSel = r.id; paiNova = null; }
        else { const r = await api('tarefa-os/' + encodeURIComponent(tarefaSel), dados); if (r.proxima) aviso('Concluída. Próxima ocorrência criada para ' + data(r.proxima.prazo) + '.'); }
      }
      if (f.dataset.form === 'criativo') {
        const fd = new FormData(f); fd.set('tipo', f.dataset.tipo); if (!f.elements.desdobramentos && f.dataset.tipo === 'campanha') fd.set('desdobramentos', '');
        const rr = await fetch('/api/os/estudio' + (estSel && estSel !== 'novo' ? '/' + encodeURIComponent(estSel) : ''), { method: 'POST', body: fd });
        const j = await rr.json().catch(() => ({})); if (!rr.ok) throw Error(j.error || 'Não foi possível salvar.'); if (j.id) estSel = j.id;
      }
      if (f.dataset.form === 'est-prompt') { estPrompt = await api('estudio/prompt', { ...d, salvar: Boolean(d.salvar) }); if (estPrompt.id) aviso('Prompt salvo na biblioteca.'); return mostrar('estudio'); }
      if (f.dataset.form === 'est-portfolio') await api('estudio/' + encodeURIComponent(estSel) + '/portfolio', { incluir: true, autorizacao: d.autorizacao });
      if (f.dataset.form === 'est-mary') { await api('estudio/' + encodeURIComponent(estSel) + '/mary', d); f.reset(); aviso('Pedido enviado à Mary (Agentes de IA › Tarefas).'); return; }
      if (f.dataset.form === 'tempo') await api('tarefa-os/' + encodeURIComponent(tarefaSel) + '/tempo', d);
      if (f.dataset.form === 'capacidade') await api('capacidade', d);
      if (f.dataset.form === 'pagamento') { const r = await api('pagamento', { ...d, lancamento_id: f.dataset.lanc }); if (r.quitado) lancAberto = null; }
      if (f.dataset.form === 'lanc-meta') await api('lancamento-meta/' + encodeURIComponent(f.dataset.lanc), d);
      if (f.dataset.form === 'despesa') await api('despesa', d);
      if (f.dataset.form === 'horas') await api('horas', d);
      if (f.dataset.form === 'custo-hora') await api('custo-hora', d);
      if (f.dataset.form === 'lead') { await api('lead', d); cache.com = null; }
      if (f.dataset.form === 'lead-etapa') await api('lead/' + encodeURIComponent(leadSel), d);
      if (f.dataset.form === 'lead-quali') { const q = {}; for (const k of Object.keys(cache.com.qualificacao)) q[k] = { nivel: d[k], nota: d[k + '_nota'] }; await api('lead/' + encodeURIComponent(leadSel), { qualificacao: q }); }
      if (f.dataset.form === 'proposta') {
        const dados = lerProposta(f);
        if (propSel === 'nova') { const r = await api('proposta', { ...dados, lead_id: leadSel }); propSel = r.id; }
        else await api('proposta/' + encodeURIComponent(propSel), { ...dados, acao: 'editar' });
      }
      if (f.dataset.form.startsWith('lead') || f.dataset.form === 'proposta') cache.com = null;
      aviso('Salvo.');
      await mostrar(dep);
    } catch (err) { aviso(err.message); }
  }
  document.addEventListener('change', e => { const fp = e.target.closest?.('[data-filtro-pj]'); if (fp) { filtroPj[fp.dataset.filtroPj] = fp.value; mostrar('projetos'); } });
  document.addEventListener('change', e => { const fe = e.target.closest?.('[data-filtro-est]'); if (fe) { estFiltro[fe.dataset.filtroEst] = fe.value; mostrar('estudio'); } const nt = e.target.closest?.('[data-est-novo-tipo]'); if (nt) estNovoTipo = nt.value; });
  document.addEventListener('change', e => { // filtros do calendário e troca de projeto num conteúdo novo
    const fc = e.target.closest?.('[data-cal-filtro]'); if (fc) { calFiltro[fc.dataset.calFiltro] = fc.value; mostrar('calendario'); return; }
    if (e.target.matches?.('form[data-form=conteudo] [name=projeto_id]') && contSel === 'novo') { calFiltro.projeto = e.target.value; mostrar('calendario'); }
  });
  document.addEventListener('change', e => { // escolher um serviço do catálogo preenche valor e recorrência
    const sel = e.target.closest?.('.mos-item [name=servico_id]'); if (!sel) return;
    const o = sel.selectedOptions[0], row = sel.closest('.mos-item');
    if (o?.dataset.valor) { row.querySelector('[name=valor]').value = (Number(o.dataset.valor) / 100).toFixed(2).replace('.', ','); row.querySelector('[name=recorrente]').checked = o.dataset.rec === '1'; }
  });
  document.addEventListener('input', e => { const s = e.target.closest?.('form[data-form=simulador]'); if (s) simular(s); });
  document.addEventListener('input', e => {
    if (!e.target.matches?.('.mos-busca')) return;
    const q = e.target.value.trim().toLowerCase();
    for (const tr of el.querySelectorAll('tr[data-busca]')) tr.hidden = q && !tr.dataset.busca.includes(q);
  });

  window.MaryCityOS = {
    async open() {
      if (!el) casca();
      el.hidden = false;
      try { cache.visao = cache.visao || await api('visao'); } catch (e) { el.querySelector('.mos-conteudo').innerHTML = `<p class="mos-erro">${esc(e.message)}</p>`; return; }
      await mostrar(dep);
    },
  };
})();
