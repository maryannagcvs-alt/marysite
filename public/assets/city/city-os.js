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
      else if (id === 'mesa') box.innerHTML = telaMesa(cache.mesa = await api('mesa'));
      else if (id === 'clientes') box.innerHTML = clienteSel ? telaFicha(await api('cliente/' + encodeURIComponent(clienteSel))) : telaClientes((await api('clientes')).items);
      else if (id === 'comercial') { cache.servicos = cache.servicos || await api('servicos'); box.innerHTML = await telaComercial(); }
      else if (id === 'calendario') box.innerHTML = await telaCalendario();
      else if (id === 'financeiro') { box.innerHTML = await telaFinanceiro(); const sim = box.querySelector('form[data-form=simulador]'); if (sim) simular(sim); }
      else if (id === 'atendimento') box.innerHTML = await telaAtendimento();
      else if (id === 'projetos') box.innerHTML = await telaProjetos();
      else if (id === 'estudio') box.innerHTML = await telaEstudio();
      else if (id === 'desenvolvimento') box.innerHTML = await telaDev();
      else if (id === 'automacoes') box.innerHTML = await telaAutomacoes();
      else if (id === 'resultados') box.innerHTML = await telaResultados();
      else if (id === 'inteligencia') box.innerHTML = await telaInteligencia();
      else if (id === 'acoes') box.innerHTML = await telaAcoes();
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
      ${blocoDossie(f.dossie)}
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

  const telaIntegracoes = l => !l ? '' : `<h3>Integrações externas <small>nunca mostramos chaves; sem credencial nada é sincronizado</small></h3><table class="mos-tabela"><thead><tr><th>Integração</th><th>Estado</th><th>O que falta</th></tr></thead><tbody>${l.map(i => `<tr><td>${esc(i.nome)}<small>${esc(i.usa)}</small></td><td><span class="mos-tag${/ativa|configurada|conectada|pronta$/.test(i.estado) ? ' is-ok' : /pendente|não/.test(i.estado) ? ' is-alerta' : ''}">${esc(i.estado)}</span></td><td>${esc(i.falta || '—')}</td></tr>`).join('')}</tbody></table><p class="mos-sub">Chaves são colocadas no arquivo de ambiente do servidor (nunca pelo chat). Depois de mudar, reinicie o servidor.</p>`;
  const telaConfig = c => `<h2>Configurações</h2><form class="mos-linha" data-form="config"><label>Meta de faturamento mensal (R$)<input name="meta_mensal" inputmode="decimal" value="${c.meta_mensal ? (c.meta_mensal / 100).toFixed(2).replace('.', ',') : ''}"></label><button class="city-pill">Salvar</button></form>
    <p class="mos-sub">A meta é comparada com o que foi efetivamente recebido no mês (não com o previsto).</p>${telaIntegracoes(c.integracoes)}`;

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
      <form class="mos-linha" data-form="lead-cliente"><label>Cliente (empresa) desta negociação<select name="cliente_id"><option value="">Ainda não é cliente</option>${(f.clientes || []).map(c => `<option value="${esc(c.id)}"${c.id === l.cliente_id ? ' selected' : ''}>${esc(c.nome)}</option>`).join('')}</select></label><button class="city-pill">Salvar vínculo</button></form>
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
      <form class="mos-servico" data-form="conteudo"><label class="mos-largo">Título interno<input name="titulo" required maxlength="160" value="${esc(d.titulo || '')}"></label><label class="mos-largo">Título que o cliente vê (Cinema)<input name="titulo_cliente" maxlength="160" value="${esc(d.titulo_cliente ?? '')}" placeholder="vazio = o cliente vê só formato e data"></label>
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

  let abaDev = 'painel', devSite = null, devProd = null, abaProd = 'cadastro', devSub = null;
  const SIT_DEV = { aberto: 'aberto', andamento: 'em andamento', resolvido: 'resolvido', fechado: 'fechado' };
  async function telaDev() {
    const q = cache.dev = await api('dev');
    const o = q.opcoes, nomeSit = (l, k) => (l.find(s => s[0] === k) || [k, k])[1];
    const optCli = v => `<option value="">MA RY (interno)</option>` + q.clientes.map(c => `<option value="${esc(c.id)}"${c.id === v ? ' selected' : ''}>${esc(c.nome)}</option>`).join('');
    if (devSite) return telaSite(devSite === 'novo' ? null : await api('site/' + encodeURIComponent(devSite)), o, optCli, nomeSit);
    if (devProd) return telaProduto(await api('produto/' + encodeURIComponent(devProd)), o, optCli, nomeSit);
    const abas = `<div class="mos-abas">${[['painel', 'Painel'], ['sites', `Sites (${q.sites.length})`], ['saas', `SaaS (${q.produtos.length})`]].map(([k, t]) => `<button type="button" data-aba-dev="${k}" class="${abaDev === k ? 'is-on' : ''}">${t}</button>`).join('')}</div>`;
    const topo = `<h2>Desenvolvimento <small>sites, e-commerce e SaaS</small></h2>${abas}`;
    const card = (t, val, sub) => `<div class="mos-card"><small>${esc(t)}</small><b>${val}</b><span>${esc(sub)}</span></div>`, r = q.resumo;
    if (abaDev === 'painel') return topo + `<div class="mos-cards">${card('Sites em desenvolvimento', r.sites_desenvolvimento, 'em desenvolvimento ou homologação')}${card('Sites mantidos', r.sites_mantidos, r.sites_entregues + ' entregue(s) definitivamente')}
        ${card('Assinantes SaaS', r.assinantes, 'assinaturas ativas')}${card('Receita SaaS', reais(r.receita_saas), 'por mês, das assinaturas ativas')}${card('Custo de infraestrutura', reais(r.custo_hospedagem), 'hospedagens + produtos, por mês')}</div>
      <h3>O que precisa da sua atenção <small>${q.atencao.length}</small></h3><ul class="mos-lista">${q.atencao.map(a => `<li>${a.nivel === 'alta' ? '🔴' : '🟠'} <button type="button" class="mos-link" ${a.tipo === 'site' ? `data-dev-site="${esc(a.ref)}"` : `data-dev-prod="${esc(a.ref)}"`}>${esc(a.texto)}</button></li>`).join('') || '<li>Nada pendente.</li>'}</ul>
      ${q.atencao.some(a => a.vence) ? '<button type="button" class="city-pill" data-dev-renovar>Criar pendências de renovação em Projetos e tarefas</button>' : ''}
      <p class="mos-sub">Vencimentos de domínio, SSL, hospedagem e licenças em até 30 dias, suporte vencido, backup sem teste de restauração há 90 dias, site fora do ar e incidentes. As pendências só são criadas quando você pede.</p>`;
    if (abaDev === 'sites') return topo + `<div class="mos-linha"><button type="button" class="city-pill strong" data-dev-site="novo">+ Site</button></div>
      <table class="mos-tabela"><thead><tr><th>Site</th><th>Situação</th><th>Lançamento</th><th>Vencimentos</th></tr></thead><tbody>${q.sites.map(s => `<tr><td><button type="button" class="mos-link" data-dev-site="${esc(s.id)}">${esc(s.nome)}</button><small>${esc([s.tipo, s.cliente].filter(Boolean).join(' · '))}</small>${s.pendencias_cliente ? `<small>${s.pendencias_cliente} área(s) sem dados do cliente</small>` : ''}</td>
        <td>${esc(nomeSit(o.site_situacoes, s.situacao))}${s.monitor?.em ? `<small>${s.monitor.ok ? '🟢 no ar' : '🔴 fora do ar'} em ${data(s.monitor.em)}</small>` : ''}</td><td>protótipo ${esc(s.prototipo)}<small>checklist ${s.checklist[0]}/${s.checklist[1]}</small></td>
        <td>${s.dominio_vence ? 'domínio ' + data(s.dominio_vence) : '—'}${s.ssl_vence ? `<small>SSL ${data(s.ssl_vence)}</small>` : ''}</td></tr>`).join('') || '<tr><td colspan="4">Nenhum site cadastrado.</td></tr>'}</tbody></table>`;
    return topo + `<div class="mos-linha"><button type="button" class="city-pill strong" data-dev-prod="novo">+ Produto</button></div><div class="mos-est-grade">${q.produtos.map(p => `<button type="button" class="mos-est-card" data-dev-prod="${esc(p.id)}"><b>${esc(p.nome)}</b><small>${esc(p.finalidade)}</small>
      <small><span class="mos-tag">${esc(nomeSit(o.produto_situacoes, p.situacao))}</span>${p.versao_atual ? ' v' + esc(p.versao_atual) : ''}</small><small>${p.assinantes} assinante(s)${p.implantacao ? ' · ' + p.implantacao + ' em implantação' : ''} · ${reais(p.receita_mensal)}/mês</small>
      ${p.abertos ? `<small>${p.abertos} item(ns) aberto(s)${p.bugs_criticos ? ` · <span class="mos-bloq">${p.bugs_criticos} crítico(s)</span>` : ''}</small>` : ''}</button>`).join('')}</div>
      <p class="mos-sub">O produto (módulos, planos, backlog, versões) fica separado da implantação de cada empresa assinante (plano, licença, versão instalada, configuração).</p>`;
  }
  const ckHtml = (l, pre) => l.map((i, n) => `<label class="mos-check"><input type="checkbox" name="${pre}_ok_${n}"${i.ok ? ' checked' : ''}><input name="${pre}_t_${n}" value="${esc(i.t)}" aria-label="Item ${n + 1}"></label>`).join('') + `<input name="${pre}_novo" placeholder="+ novo item">`;
  const ckLer = (f, pre) => { const l = []; for (let n = 0; f.elements[pre + '_t_' + n]; n++) l.push({ t: f.elements[pre + '_t_' + n].value, ok: f.elements[pre + '_ok_' + n].checked }); if (f.elements[pre + '_novo']?.value.trim()) l.push({ t: f.elements[pre + '_novo'].value, ok: false }); return l; };
  function telaSite(s, o, optCli, nomeSit) {
    const v = k => esc(s?.[k] ?? ''), sel = (a, b) => a === b ? ' selected' : '';
    return `<button type="button" class="city-pill" data-dev-voltar>← Desenvolvimento</button><h2>${s ? esc(s.nome) : 'Novo site'} ${s ? `<small>${esc(nomeSit(o.site_situacoes, s.situacao))}</small>` : ''}</h2>
      ${s ? `<div class="mos-linha">${s.url ? `<a class="mos-link" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">Abrir site ↗</a><button type="button" class="city-pill" data-dev-verificar>Verificar se está no ar</button>` : ''}${s.monitor?.em ? `<span>${s.monitor.ok ? '🟢 no ar' : '🔴 fora do ar'} · ${s.monitor.ok ? 'HTTP ' + s.monitor.status + ', ' + s.monitor.ms + ' ms' : esc(s.monitor.erro || 'HTTP ' + s.monitor.status)} · ${data(s.monitor.em)}</span>` : ''}</div>` : ''}
      <form class="mos-servico" data-form="dev-site"><label class="mos-largo">Nome<input name="nome" required maxlength="160" value="${v('nome')}"></label><label>Cliente<select name="cliente_id">${optCli(s?.cliente_id)}</select></label>
        <label>Tipo<select name="tipo"><option value="">—</option>${o.site_tipos.map(t => `<option${sel(t, s?.tipo)}>${t}</option>`).join('')}</select></label><label>Situação<select name="situacao">${o.site_situacoes.map(([k, n]) => `<option value="${k}"${sel(k, s?.situacao || 'desenvolvimento')}>${n}</option>`).join('')}</select></label>
        <label>Endereço (produção)<input name="url" type="url" value="${v('url')}"></label><label>Homologação<input name="homologacao_url" type="url" value="${v('homologacao_url')}"></label>
        <label>Domínio<input name="dominio" value="${v('dominio')}"></label><label>Domínio vence<input type="date" name="dominio_vence" value="${v('dominio_vence')}"></label><label>SSL vence<input type="date" name="ssl_vence" value="${v('ssl_vence')}"></label>
        <label>Hospedagem<input name="hospedagem" value="${v('hospedagem')}"></label><label>Custo/mês (R$)<input name="hospedagem_custo" inputmode="decimal" value="${s?.hospedagem_custo ? (s.hospedagem_custo / 100).toFixed(2).replace('.', ',') : ''}"></label><label>Hospedagem vence<input type="date" name="hospedagem_vence" value="${v('hospedagem_vence')}"></label>
        <label>Suporte contratado até<input type="date" name="suporte_ate" value="${v('suporte_ate')}"></label><label>Horas de suporte/mês<input name="suporte_horas_mes" inputmode="decimal" value="${v('suporte_horas_mes')}"></label>
        <label>Protótipo<select name="prototipo">${[['pendente', 'Aguardando aprovação'], ['ajustes', 'Cliente pediu ajustes'], ['aprovado', 'Aprovado pelo cliente']].map(([k, n]) => `<option value="${k}"${sel(k, s?.prototipo || 'pendente')}>${n}</option>`).join('')}</select></label><label>Link do protótipo<input name="prototipo_link" type="url" value="${v('prototipo_link')}"></label>
        <label>Último backup<input type="date" name="backup_ultimo" value="${v('backup_ultimo')}"></label><label>Restauração testada em<input type="date" name="restauracao_testada" value="${v('restauracao_testada')}"></label>
        <label class="mos-largo">Mapa de páginas (uma por linha)<textarea name="paginas" rows="3">${esc((s?.paginas || []).join('\n'))}</textarea></label><label class="mos-largo">Integrações (uma por linha; sem senhas)<textarea name="integracoes" rows="2">${esc((s?.integracoes || []).join('\n'))}</textarea></label>
        <fieldset class="mos-largo mos-check-lista"><legend>Checklist de lançamento (obrigatório para ir ao ar)</legend>${s ? ckHtml(s.checklist, 'ck') : '<small>Aparece depois de salvar.</small>'}</fieldset>
        <fieldset class="mos-largo"><legend>Dados recebidos do cliente</legend>${(s?.areas || o.areas_site).map(a => `<label class="mos-largo">${a}<textarea name="dc_${a}" rows="1">${esc(s?.dados_cliente?.[a]?.texto || '')}</textarea></label>`).join('')}</fieldset>
        <fieldset class="mos-largo"><legend>Auditoria e resultados</legend><label>Data<input type="date" name="au_data" value="${esc(s?.auditoria?.data || '')}"></label><label class="mos-largo">Acessibilidade<input name="au_acessibilidade" value="${esc(s?.auditoria?.acessibilidade || '')}"></label><label class="mos-largo">Desempenho<input name="au_desempenho" value="${esc(s?.auditoria?.desempenho || '')}"></label><label class="mos-largo">Visitas e conversões<input name="au_visitas" value="${esc(s?.auditoria?.visitas || '')}"></label></fieldset>
        <label class="mos-largo">Notas (nunca senhas: use OAuth ou um cofre de credenciais)<textarea name="notas" rows="2">${v('notas')}</textarea></label><button class="city-pill strong">${s ? 'Salvar' : 'Cadastrar'}</button></form>
      ${s ? `<h3>Solicitações de alteração</h3><ul class="mos-lista">${s.alteracoes.map((a, i) => `<li>${a.feita ? '✔' : '•'} ${esc(a.texto)} <small>${data(a.pedida_em)}${a.feita ? ' · feita ' + data(a.feita_em) : ''}</small>${a.feita ? '' : ` <button type="button" class="city-pill" data-dev-alt-feita="${i}">Feita</button>`}</li>`).join('') || '<li>Nenhuma.</li>'}</ul>
        <form class="mos-linha" data-form="dev-alteracao"><input name="texto" required maxlength="1000" placeholder="O que o cliente pediu para mudar"><button class="city-pill">Registrar</button></form>
        <h3>Histórico</h3><ul class="mos-lista">${s.historico.slice().reverse().slice(0, 30).map(h => `<li><small>${data(h.em)}</small> ${esc(h.evento)}</li>`).join('')}</ul>` : ''}`;
  }
  function lerSite(f) {
    const d = { dados_cliente: {}, auditoria: {} };
    for (const e of f.elements) { if (!e.name || e.name.startsWith('ck_')) continue; if (e.name.startsWith('dc_')) d.dados_cliente[e.name.slice(3)] = e.value; else if (e.name.startsWith('au_')) d.auditoria[e.name.slice(3)] = e.value; else d[e.name] = e.value; }
    if (f.elements.ck_novo) d.checklist = ckLer(f, 'ck');
    return d;
  }
  function blocoFinAssinatura(a) {
    const f = a.financeiro; if (!f) return '';
    return `<h3>Financeiro desta assinatura <small>mensalidade efetiva ${reais(f.efetivo)}${f.forma === 'permuta' ? ' · permuta' : ''}</small></h3>
      ${a.situacao === 'ativa' && !a.cliente_id ? '<p class="mos-sub mos-bloq">Sem cadastro de cliente: ligue a empresa a um cliente para a mensalidade entrar no Financeiro.</p>' : ''}
      <div class="mos-cards"><div class="mos-card"><small>Previsão (ainda não lançada)</small><b>${reais(f.previsao_valor)}</b><span>${f.previsao_meses} mês(es) da vigência · não é receita</span></div>
        <div class="mos-card"><small>Lançado no Financeiro</small><b>${reais(f.lancamentos.reduce((t, l) => t + l.valor, 0))}</b><span>${f.lancamentos.length} lançamento(s)</span></div>
        <div class="mos-card"><small>Pagamento confirmado</small><b>${reais(f.lancamentos.reduce((t, l) => t + l.pago, 0))}</b><span>só o que foi registrado ou confirmado pelo Asaas</span></div></div>
      <table class="mos-tabela"><thead><tr><th>Competência</th><th>Vencimento</th><th>Valor</th><th>Situação</th></tr></thead><tbody>${f.lancamentos.map(l => `<tr><td>${esc((l.competencia || '').split('-').reverse().join('/'))}</td><td>${data(l.vencimento)}</td><td>${reais(l.valor)}</td><td>${esc(l.estado)}</td></tr>`).join('') || '<tr><td colspan="4">Nenhum lançamento.</td></tr>'}</tbody></table>
      <p class="mos-sub">Boleto e Pix (cobrança externa) só saem quando você gera no Financeiro. Pagamento em permuta é registrado no Financeiro, com a descrição.</p>`;
  }
  function telaProduto(p, o, optCli, nomeSit) {
    const abas = `<div class="mos-abas">${[['cadastro', 'Cadastro'], ['assinantes', `Assinantes (${p.assinaturas.length})`], ['dev', `Desenvolvimento (${p.itens.filter(i => !['resolvido', 'fechado'].includes(i.situacao)).length})`], ['versoes', `Versões (${p.releases.length})`]].map(([k, t]) => `<button type="button" data-aba-prod="${k}" class="${abaProd === k ? 'is-on' : ''}">${t}</button>`).join('')}</div>`;
    const topo = `<button type="button" class="city-pill" data-dev-voltar>← SaaS</button><h2>${esc(p.nome)} <small>${esc(nomeSit(o.produto_situacoes, p.situacao))}${p.versao_atual ? ' · v' + esc(p.versao_atual) + ' em produção' : ''}</small></h2>${abas}`, sel = (a, b) => a === b ? ' selected' : '';
    if (abaProd === 'cadastro') return topo + `<form class="mos-servico" data-form="dev-produto"><label>Nome<input name="nome" required maxlength="80" value="${esc(p.nome)}"></label><label>Situação<select name="situacao">${o.produto_situacoes.map(([k, n]) => `<option value="${k}"${sel(k, p.situacao)}>${n}</option>`).join('')}</select></label>
        <label class="mos-largo">Finalidade<input name="finalidade" maxlength="300" value="${esc(p.finalidade)}"></label><label>Responsáveis<input name="responsaveis" value="${esc(p.responsaveis)}"></label><label>Custo/mês (R$)<input name="custo_mensal" inputmode="decimal" value="${p.custo_mensal ? (p.custo_mensal / 100).toFixed(2).replace('.', ',') : ''}"></label>
        <label class="mos-largo">Tecnologias<input name="tecnologias" value="${esc(p.tecnologias)}"></label><label class="mos-largo">Infraestrutura (servidores e serviços; sem senhas)<textarea name="infraestrutura" rows="2">${esc(p.infraestrutura)}</textarea></label>
        <label>Repositório<input name="repositorio" type="url" value="${esc(p.repositorio)}"></label><label>Documentação<input name="documentacao" type="url" value="${esc(p.documentacao)}"></label>
        <label class="mos-largo">Módulos (um por linha)<textarea name="modulos" rows="3">${esc(p.modulos.join('\n'))}</textarea></label>
        <fieldset class="mos-largo"><legend>Planos comerciais</legend>${[...p.planos, { nome: '', preco: 0, limites: '' }].map((x, n) => `<div class="mos-linha"><input name="pl_nome_${n}" placeholder="Plano" value="${esc(x.nome)}" aria-label="Nome do plano"><input name="pl_preco_${n}" inputmode="decimal" placeholder="Preço/mês" value="${x.preco ? (x.preco / 100).toFixed(2).replace('.', ',') : ''}" aria-label="Preço"><input name="pl_lim_${n}" placeholder="Limites e recursos" value="${esc(x.limites)}" aria-label="Limites"></div>`).join('')}</fieldset>
        <label class="mos-largo">Roadmap<textarea name="roadmap" rows="3">${esc(p.roadmap)}</textarea></label><label class="mos-largo">Notas<textarea name="notas" rows="2">${esc(p.notas)}</textarea></label><button class="city-pill strong">Salvar</button></form>`;
    if (abaProd === 'assinantes') {
      if (devSub) { const a = devSub === 'nova' ? null : p.assinaturas.find(x => x.id === devSub);
        return topo + `<button type="button" class="city-pill" data-dev-sub="">← Assinantes</button><h3>${a ? esc(a.empresa) : 'Nova assinatura'}</h3><form class="mos-servico" data-form="dev-assinatura"><label>Empresa<input name="empresa" maxlength="160" value="${esc(a?.empresa || '')}"></label><label>Cliente da MA RY<select name="cliente_id">${optCli(a?.cliente_id)}</select></label>
          <label>Plano<select name="plano"><option value="">—</option>${p.planos.map(x => `<option${sel(x.nome, a?.plano)}>${esc(x.nome)}</option>`).join('')}</select></label><label>Valor/mês (R$)<input name="valor_mensal" inputmode="decimal" value="${a?.valor_mensal ? (a.valor_mensal / 100).toFixed(2).replace('.', ',') : ''}"></label>
          <label>Situação<select name="situacao">${o.assinatura_situacoes.map(([k, n]) => `<option value="${k}"${sel(k, a?.situacao || 'implantacao')}>${n}</option>`).join('')}</select></label><label>Versão instalada<input name="versao_instalada" value="${esc(a?.versao_instalada || '')}"></label>
          <label>Licença desde<input type="date" name="licenca_inicio" value="${esc(a?.licenca_inicio || '')}"></label><label>Licença vence<input type="date" name="licenca_vence" value="${esc(a?.licenca_vence || '')}"></label><label>Usuários<input name="usuarios" inputmode="numeric" value="${a?.usuarios ?? ''}"></label><label>Unidades<input name="unidades" inputmode="numeric" value="${a?.unidades ?? ''}"></label><label>Desconto/mês (R$)<input name="desconto_mensal" inputmode="decimal" value="${a?.desconto_mensal ? (a.desconto_mensal / 100).toFixed(2).replace('.', ',') : ''}"></label><label>Recebe em<select name="forma"><option value="dinheiro">Dinheiro</option><option value="permuta"${a?.forma === 'permuta' ? ' selected' : ''}>Permuta</option></select></label><label>Dia do vencimento<input name="dia_vencimento" type="number" min="1" max="28" value="${a?.dia_vencimento || 10}"></label>
          ${a ? `<fieldset class="mos-largo mos-check-lista"><legend>Implantação (completa antes de ativar)</legend>${ckHtml(a.implantacao, 'im')}</fieldset>` : ''}
          <label class="mos-largo">Treinamento<textarea name="treinamento" rows="2">${esc(a?.treinamento || '')}</textarea></label>
          ${a?.situacao === 'cancelada' ? `<p class="mos-sub mos-largo">Cancelada: ${esc(a.cancelamento.motivo || '')} · dados ${esc({ entregue: 'exportados e entregues', recusada: 'exportação recusada', nao_solicitada: 'exportação não solicitada' }[a.cancelamento.exportacao] || '')}</p>` : `<fieldset class="mos-largo"><legend>Se for cancelar</legend><label class="mos-largo">Motivo<input name="motivo_cancelamento" maxlength="500"></label><label>Exportação dos dados<select name="exportacao"><option value="">—</option><option value="entregue">Exportados e entregues</option><option value="recusada">Cliente recusou</option><option value="nao_solicitada">Não solicitada</option></select></label><label class="mos-check"><input type="checkbox" name="acessos_revogados"> Acessos revogados</label></fieldset>`}
          <label class="mos-largo">Notas (sem senhas)<textarea name="notas" rows="2">${esc(a?.notas || '')}</textarea></label><button class="city-pill strong">${a ? 'Salvar' : 'Cadastrar'}</button></form>
          ${a ? blocoFinAssinatura(a) : ''}${a ? `<h3>Itens desta implantação</h3><ul class="mos-lista">${p.itens.filter(i => i.assinatura_id === a.id).map(i => `<li>${esc(i.titulo)} · ${SIT_DEV[i.situacao]}</li>`).join('') || '<li>Nenhum.</li>'}</ul><h3>Histórico</h3><ul class="mos-lista">${a.historico.slice().reverse().map(h => `<li><small>${data(h.em)}</small> ${esc(h.evento)}</li>`).join('')}</ul>` : ''}`; }
      return topo + `<div class="mos-linha"><button type="button" class="city-pill strong" data-dev-sub="nova">+ Assinatura</button></div><table class="mos-tabela"><thead><tr><th>Empresa</th><th>Plano</th><th>Situação</th><th>Licença</th></tr></thead><tbody>${p.assinaturas.map(a => `<tr><td><button type="button" class="mos-link" data-dev-sub="${esc(a.id)}">${esc(a.empresa)}</button>${a.cliente ? `<small>${esc(a.cliente)}</small>` : ''}</td><td>${esc(a.plano || '—')}<small>${reais(a.valor_mensal)}/mês</small></td><td>${esc(nomeSit(o.assinatura_situacoes, a.situacao))}${a.versao_instalada ? `<small>v${esc(a.versao_instalada)}</small>` : ''}</td><td>${a.licenca_vence ? 'até ' + data(a.licenca_vence) : '—'}</td></tr>`).join('') || '<tr><td colspan="4">Nenhum assinante.</td></tr>'}</tbody></table>`;
    }
    if (abaProd === 'dev') {
      if (devSub) { const i = devSub === 'novo' ? null : p.itens.find(x => x.id === devSub);
        return topo + `<button type="button" class="city-pill" data-dev-sub="">← Itens</button><form class="mos-servico" data-form="dev-item"><label class="mos-largo">Título<input name="titulo" required maxlength="200" value="${esc(i?.titulo || '')}"></label>
          <label>Tipo<select name="tipo">${o.dev_tipos.map(([k, n]) => `<option value="${k}"${sel(k, i?.tipo || 'backlog')}>${n}</option>`).join('')}</select></label><label>Severidade<select name="severidade">${o.severidades.map(s => `<option${sel(s, i?.severidade || 'media')}>${s}</option>`).join('')}</select></label>
          <label>Situação<select name="situacao">${Object.entries(SIT_DEV).map(([k, n]) => `<option value="${k}"${sel(k, i?.situacao || 'aberto')}>${n}</option>`).join('')}</select></label><label>Pertence a<select name="assinatura_id"><option value="">Produto (todas as empresas)</option>${p.assinaturas.map(a => `<option value="${esc(a.id)}"${sel(a.id, i?.assinatura_id)}>Implantação: ${esc(a.empresa)}</option>`).join('')}</select></label>
          <label>Sprint<input name="sprint" maxlength="40" value="${esc(i?.sprint || '')}"></label><label>Versão alvo<input name="versao_alvo" maxlength="30" value="${esc(i?.versao_alvo || '')}"></label>
          <label class="mos-largo">Descrição<textarea name="descricao" rows="4">${esc(i?.descricao || '')}</textarea></label><label class="mos-largo">Critérios de aceite<textarea name="criterios" rows="3">${esc(i?.criterios || '')}</textarea></label>
          <button class="city-pill strong">${i ? 'Salvar' : 'Registrar'}</button></form><p class="mos-sub">Incidente ou bug crítico vira tarefa urgente para a Nana. Requisito só fecha com critérios de aceite.</p>
          ${i ? `<h3>Histórico</h3><ul class="mos-lista">${i.historico.slice().reverse().map(h => `<li><small>${data(h.em)}</small> ${esc(h.evento)}</li>`).join('')}</ul>` : ''}`; }
      const nTipo = k => (o.dev_tipos.find(t => t[0] === k) || [k, k])[1];
      return topo + `<div class="mos-linha"><button type="button" class="city-pill strong" data-dev-sub="novo">+ Item</button></div><table class="mos-tabela"><thead><tr><th>Item</th><th>Tipo</th><th>Situação</th><th>Sprint/versão</th></tr></thead><tbody>${p.itens.map(i => `<tr><td><button type="button" class="mos-link" data-dev-sub="${esc(i.id)}">${i.severidade === 'critica' ? '🔴 ' : i.severidade === 'alta' ? '🟠 ' : ''}${esc(i.titulo)}</button><small>${i.empresa ? 'implantação: ' + esc(i.empresa) : 'produto'}</small></td><td>${esc(nTipo(i.tipo))}</td><td>${SIT_DEV[i.situacao]}</td><td>${esc([i.sprint, i.versao_alvo && 'v' + i.versao_alvo].filter(Boolean).join(' · ') || '—')}</td></tr>`).join('') || '<tr><td colspan="4">Nada registrado.</td></tr>'}</tbody></table>`;
    }
    return topo + `<form class="mos-linha" data-form="dev-release"><input name="versao" required maxlength="30" placeholder="Versão (ex.: 1.4.0)"><input name="notas" maxlength="6000" placeholder="O que muda"><button class="city-pill strong">+ Versão</button></form>
      <table class="mos-tabela"><thead><tr><th>Versão</th><th>Homologação</th><th>Produção</th><th></th></tr></thead><tbody>${p.releases.map(r => `<tr><td>v${esc(r.versao)}<small>${esc(r.notas)}</small>${r.pendentes.length ? `<small class="mos-bloq">${r.pendentes.length} item(ns) aberto(s)</small>` : ''}</td><td>${r.homologacao_em ? data(r.homologacao_em) : '—'}</td><td>${r.producao_em ? data(r.producao_em) + (r.rollback_em ? ` <span class="mos-tag is-alerta">revertida ${data(r.rollback_em)}</span>` : '') : '—'}</td>
        <td>${r.homologacao_em ? '' : `<button type="button" class="city-pill" data-rel="${esc(r.id)}" data-rel-acao="homologacao">Homologação</button>`}${r.homologacao_em && (!r.producao_em || r.rollback_em) ? `<button type="button" class="city-pill" data-rel="${esc(r.id)}" data-rel-acao="producao">Produção</button>` : ''}${r.producao_em && !r.rollback_em ? `<button type="button" class="city-pill" data-rel="${esc(r.id)}" data-rel-acao="rollback">Reverter</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="4">Nenhuma versão.</td></tr>'}</tbody></table>
      <p class="mos-sub">Produção só depois da homologação e sem item aberto do produto marcado para aquela versão. Itens de implantação de um cliente não travam o produto.</p>`;
  }

  let abaAuto = 'painel', autoSel = null, autoToken = null, rotinaRes = null;
  async function telaAutomacoes() {
    const q = cache.auto = await api('automacoes');
    const sit = k => (q.opcoes.situacoes.find(s => s[0] === k) || [k, k])[1];
    if (autoSel) return telaAutomacao(autoSel === 'nova' ? null : await api('automacao/' + encodeURIComponent(autoSel)), q, sit);
    const abas = `<div class="mos-abas">${[['painel', 'Monitoramento'], ['lista', `Automações (${q.automacoes.length})`], ['rotinas', 'Rotinas da MA RY']].map(([k, t]) => `<button type="button" data-aba-auto="${k}" class="${abaAuto === k ? 'is-on' : ''}">${t}</button>`).join('')}</div>`;
    const topo = `<h2>Automações</h2>${abas}`, r = q.resumo;
    const card = (t, val, sub) => `<div class="mos-card"><small>${esc(t)}</small><b>${val}</b><span>${esc(sub)}</span></div>`;
    if (abaAuto === 'painel') return topo + `<div class="mos-cards">${card('Automações ativas', r.ativas, 'em operação')}${card('Tempo economizado', (r.economia_h_mes ?? 0).toLocaleString('pt-BR') + ' h/mês', 'antes × depois, das ativas com números')}${card('Custo das ativas', reais(r.custo_mensal), 'por mês')}${card('Falhas em 30 dias', r.falhas_30d, r.intervencoes + ' pedem intervenção')}</div>
      <h3>Precisa de intervenção humana <small>${q.intervencoes.length}</small></h3><ul class="mos-lista">${q.intervencoes.map(e => `<li>🔴 <b>${esc(e.nome)}</b>: ${esc(e.mensagem || 'falhou')}${e.afetados ? ` <small>afetados: ${esc(e.afetados)}</small>` : ''} <small>${data(e.em)} · ${esc(e.origem)}</small> <button type="button" class="city-pill" data-auto-resolver="${esc(e.id)}" data-a="${esc(e.automacao_id)}">Resolvido</button></li>`).join('') || '<li>Nenhuma falha pendente.</li>'}</ul>
      <table class="mos-tabela"><thead><tr><th>Automação</th><th>Situação</th><th>Últimos 30 dias</th><th>Última execução</th></tr></thead><tbody>${q.automacoes.filter(a => ['ativa', 'teste', 'pausada'].includes(a.situacao)).map(a => `<tr><td><button type="button" class="mos-link" data-auto-sel="${esc(a.id)}">${esc(a.nome)}</button><small>${esc(a.cliente)}</small></td><td>${esc(sit(a.situacao))}</td>
        <td>${a.monitor.execucoes_30d} execução(ões)${a.monitor.sucesso === null ? '' : `<small>${a.monitor.sucesso}% de sucesso</small>`}</td><td>${a.monitor.ultima ? (a.monitor.ultima.ok ? '🟢 ' : '🔴 ') + data(a.monitor.ultima.em) : '—'}</td></tr>`).join('') || '<tr><td colspan="4">Nenhuma automação em operação.</td></tr>'}</tbody></table>
      <p class="mos-sub">As execuções chegam pela própria ferramenta (n8n, Make, Zapier…) no endereço com token de cada automação, ou você registra à mão. Sem registro, o painel não inventa: mostra zero.</p>`;
    if (abaAuto === 'lista') return topo + `<div class="mos-linha"><button type="button" class="city-pill strong" data-auto-sel="nova">+ Automação</button></div><table class="mos-tabela"><thead><tr><th>Automação</th><th>Situação</th><th>Economia</th><th>Custo</th></tr></thead><tbody>${q.automacoes.map(a => `<tr><td><button type="button" class="mos-link" data-auto-sel="${esc(a.id)}">${esc(a.nome)}</button><small>${esc([a.cliente, a.ferramenta].filter(Boolean).join(' · '))}</small></td><td>${esc(sit(a.situacao))}</td><td>${a.economia_h_mes === null ? '—' : a.economia_h_mes.toLocaleString('pt-BR') + ' h/mês'}</td><td>${a.custo_mensal ? reais(a.custo_mensal) + '/mês' : '—'}</td></tr>`).join('') || '<tr><td colspan="4">Nenhuma automação cadastrada.</td></tr>'}</tbody></table>`;
    return topo + `<p class="mos-sub">Cada rotina começa desligada. "Só sugerir" lista o que encontrou; "Executar" age, até o limite por rodada. Ligadas, rodam a cada 6 horas. Decisões financeiras e de relacionamento ficam travadas em sugerir.</p>
      <table class="mos-tabela"><thead><tr><th>Quando…</th><th>Faz</th><th>Configuração</th><th>Última rodada</th></tr></thead><tbody>${q.rotinas.map(x => `<tr><td>${esc(x.quando)}</td><td>${esc(x.faz)}${x.travada ? `<small>🔒 ${esc(x.travada)}</small>` : ''}</td>
        <td><label class="mos-check"><input type="checkbox" data-rotina-ativa="${x.id}"${x.ativa ? ' checked' : ''}> Ligada</label><select data-rotina-modo="${x.id}" aria-label="Modo"${x.travada ? ' disabled' : ''}><option value="sugerir"${x.modo === 'sugerir' ? ' selected' : ''}>Só sugerir</option><option value="executar"${x.modo === 'executar' ? ' selected' : ''}>Executar</option></select><label>Limite<input type="number" min="1" max="50" value="${x.limite}" data-rotina-limite="${x.id}" class="mos-num"></label></td>
        <td>${x.ultima ? data(x.ultima) + `<small>${esc(x.resultado)}</small>` : '—'}<button type="button" class="city-pill" data-rotina-rodar="${x.id}">Rodar agora</button></td></tr>`).join('')}</tbody></table>
      ${rotinaRes ? `<h3>Resultado: ${esc(q.rotinas.find(x => x.id === rotinaRes.id)?.quando || '')} <small>${rotinaRes.executar ? 'executado' : 'só sugestões'}</small></h3><ul class="mos-lista">${rotinaRes.itens.map(i => `<li>${i.feito ? '✔' : '•'} ${esc(i.texto)}</li>`).join('') || '<li>Nada encontrado.</li>'}</ul>` : ''}
      <h3>Já acontece sozinho em outros departamentos</h3><ul class="mos-lista">${q.ja_acontece.map(([a, b, c]) => `<li>${esc(a)} → ${esc(b)} <small>${esc(c)}</small></li>`).join('')}</ul>
      <h3>Depende das agentes de IA (aguardando crédito da API)</h3><ul class="mos-lista">${q.depende_ia.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
      <h3>Registro das rodadas</h3><ul class="mos-lista">${q.log.map(l => `<li><small>${data(l.em)} · ${esc(l.origem)} · ${esc(l.modo)}</small> ${esc(q.rotinas.find(x => x.id === l.rotina)?.quando || l.rotina)}: ${l.itens.length} item(ns)</li>`).join('') || '<li>Nenhuma rodada ainda.</li>'}</ul>`;
  }
  function telaAutomacao(a, q, sit) {
    const v = k => esc(a?.[k] ?? ''), sel = (x, y) => x === y ? ' selected' : '';
    return `<button type="button" class="city-pill" data-auto-sel="">← Automações</button><h2>${a ? esc(a.nome) : 'Nova automação'} ${a ? `<small>${esc(sit(a.situacao))}${a.economia_h_mes !== null ? ' · economiza ' + a.economia_h_mes.toLocaleString('pt-BR') + ' h/mês' : ''}</small>` : ''}</h2>
      <form class="mos-servico" data-form="automacao"><label class="mos-largo">Nome<input name="nome" required maxlength="160" value="${v('nome')}"></label><label>Cliente<select name="cliente_id"><option value="">MA RY (interna)</option>${q.clientes.map(c => `<option value="${esc(c.id)}"${sel(c.id, a?.cliente_id)}>${esc(c.nome)}</option>`).join('')}</select></label>
        <label>Situação<select name="situacao">${q.opcoes.situacoes.map(([k, n]) => `<option value="${k}"${sel(k, a?.situacao || 'mapeamento')}>${n}</option>`).join('')}</select></label>
        <fieldset class="mos-largo"><legend>Mapeamento do processo</legend><label class="mos-largo">Processo atual<textarea name="processo" rows="3">${v('processo')}</textarea></label><label class="mos-largo">Tarefa repetitiva<input name="tarefa_repetitiva" value="${v('tarefa_repetitiva')}"></label>
          <label>Quantas vezes<input name="frequencia_qtd" inputmode="decimal" value="${v('frequencia_qtd')}"></label><label>Por<select name="frequencia_por">${[['dia', 'dia útil'], ['semana', 'semana'], ['mes', 'mês']].map(([k, n]) => `<option value="${k}"${sel(k, a?.frequencia_por || 'semana')}>${n}</option>`).join('')}</select></label>
          <label>Minutos antes (manual)<input name="minutos_antes" inputmode="decimal" value="${v('minutos_antes')}"></label><label>Minutos depois (automático)<input name="minutos_depois" inputmode="decimal" value="${v('minutos_depois')}"></label>
          <label class="mos-largo">Sistemas usados (um por linha)<textarea name="sistemas" rows="2">${esc((a?.sistemas || []).join('\n'))}</textarea></label><label>Responsável<input name="responsavel" value="${v('responsavel')}"></label><label class="mos-largo">Exceções<textarea name="excecoes" rows="2">${v('excecoes')}</textarea></label>
          <label class="mos-largo">Dados envolvidos<input name="dados" value="${v('dados')}"></label><label>Sensibilidade<select name="sensibilidade">${[['baixa', 'Sem dados pessoais'], ['pessoais', 'Dados pessoais'], ['sensiveis', 'Dados sensíveis'], ['financeiros', 'Dados financeiros']].map(([k, n]) => `<option value="${k}"${sel(k, a?.sensibilidade || 'baixa')}>${n}</option>`).join('')}</select></label></fieldset>
        <fieldset class="mos-largo"><legend>Funcionamento</legend><label class="mos-largo">Gatilho<input name="gatilho" value="${v('gatilho')}"></label><label class="mos-largo">Condições (uma por linha)<textarea name="condicoes" rows="2">${esc((a?.condicoes || []).join('\n'))}</textarea></label><label class="mos-largo">Ações (uma por linha)<textarea name="acoes" rows="3">${esc((a?.acoes || []).join('\n'))}</textarea></label>
          <label>Ferramenta<input name="ferramenta" placeholder="n8n, Make, Zapier…" value="${v('ferramenta')}"></label><label>Custo/mês (R$)<input name="custo_mensal" inputmode="decimal" value="${a?.custo_mensal ? (a.custo_mensal / 100).toFixed(2).replace('.', ',') : ''}"></label><label class="mos-largo">Tratamento de erros<textarea name="erros" rows="2">${v('erros')}</textarea></label></fieldset>
        <label class="mos-largo">Notas (nunca senhas ou chaves)<textarea name="notas" rows="2">${v('notas')}</textarea></label><button class="city-pill strong">${a ? 'Salvar' : 'Cadastrar'}</button></form>
      ${a ? `<h3>Registro de execuções <small>${a.monitor.execucoes_30d} em 30 dias${a.monitor.sucesso === null ? '' : ' · ' + a.monitor.sucesso + '% de sucesso'}</small></h3>
        ${autoToken ? `<div class="mos-asaas"><b>Endereço para a ferramenta (copie agora; o token não aparece de novo):</b><label class="mos-largo">POST<input readonly value="${esc(location.origin + autoToken.endereco)}"></label><label class="mos-largo">Cabeçalho Authorization<input readonly value="Bearer ${esc(autoToken.token)}"></label><small>Corpo JSON: {"ok": true} ou {"ok": false, "mensagem": "…", "afetados": "…", "intervencao": true}</small></div>`
          : `<button type="button" class="city-pill" data-auto-token>${a.tem_token ? 'Gerar token novo (o atual deixa de valer)' : 'Gerar endereço com token para a ferramenta'}</button>`}
        <form class="mos-linha" data-form="auto-exec"><select name="ok" aria-label="Resultado"><option value="true">Funcionou</option><option value="false">Falhou</option></select><input name="mensagem" placeholder="O que aconteceu"><input name="afetados" placeholder="Dados afetados"><button class="city-pill">Registrar à mão</button></form>
        <ul class="mos-lista">${a.execucoes.map(e => `<li>${e.ok ? '🟢' : '🔴'} <small>${data(e.em)} · ${esc(e.origem)}</small> ${esc(e.mensagem)}${e.afetados ? ` <small>afetados: ${esc(e.afetados)}</small>` : ''}${e.intervencao && !e.resolvida_em ? ` <button type="button" class="city-pill" data-auto-resolver="${esc(e.id)}" data-a="${esc(a.id)}">Resolvido</button>` : ''}</li>`).join('') || '<li>Nenhuma execução registrada.</li>'}</ul>
        <h3>Histórico</h3><ul class="mos-lista">${a.historico.slice().reverse().slice(0, 30).map(h => `<li><small>${data(h.em)}</small> ${esc(h.evento)}</li>`).join('')}</ul>` : ''}`;
  }

  let abaRes = 'painel', filtroRes = { cliente: '', de: '', ate: '' }, campSel = null, impRes = null, impForm = null, metSel = null;
  async function telaResultados() {
    const q = cache.res = await api('resultados?' + new URLSearchParams(filtroRes));
    const optCli = (v, vazio) => (vazio ? `<option value="">${vazio}</option>` : '') + q.clientes.map(c => `<option value="${esc(c.id)}"${c.id === v ? ' selected' : ''}>${esc(c.nome)}</option>`).join('');
    const num = v => (v ?? 0).toLocaleString('pt-BR'), pct = v => v == null ? '—' : v.toLocaleString('pt-BR') + '%', din = v => v == null ? '—' : reais(v);
    const filtros = `<div class="mos-linha"><select data-filtro-res="cliente" aria-label="Cliente">${optCli(filtroRes.cliente, 'Todos os clientes')}</select><label>De<input type="date" data-filtro-res="de" value="${esc(q.de)}"></label><label>Até<input type="date" data-filtro-res="ate" value="${esc(q.ate)}"></label>
      <a class="city-pill" href="/api/os/relatorio-resultados?${esc(new URLSearchParams({ cliente: q.cliente, de: q.de, ate: q.ate }).toString())}" target="_blank" rel="noopener">Relatório para o cliente ↗</a></div>`;
    const abas = `<div class="mos-abas">${[['painel', 'Painel'], ['registros', `Registros (${q.registros.length})`], ['pago', `Tráfego pago (${q.campanhas.length})`], ['importar', 'Importar CSV'], ['cliente', 'Para o cliente']].map(([k, t]) => `<button type="button" data-aba-res="${k}" class="${abaRes === k ? 'is-on' : ''}">${t}</button>`).join('')}</div>`;
    const topo = `<h2>Resultados <small>${esc(q.de.split('-').reverse().join('/'))} a ${esc(q.ate.split('-').reverse().join('/'))}</small></h2>${abas}${filtros}`;
    const card = (t, val, sub) => `<div class="mos-card"><small>${esc(t)}</small><b>${val}</b><span>${esc(sub)}</span></div>`;
    const tabela = (t, l) => l.length ? `<h3>${t}</h3><table class="mos-tabela"><thead><tr><th></th><th>Publicações</th><th>Alcance médio</th><th>Engajamento</th><th>Salvamentos/pub.</th></tr></thead><tbody>${l.map(g => `<tr><td>${esc(g.nome)}</td><td>${g.posts}</td><td>${num(g.alcance_medio)}</td><td>${pct(g.engajamento)}</td><td>${num(g.salvamentos_medios)}</td></tr>`).join('')}</tbody></table>` : '';
    if (abaRes === 'painel') { const o = q.organico, p = q.pago;
      return topo + `<h3>Orgânico</h3><div class="mos-cards">${card('Publicações', o.posts, q.anterior.posts + ' no período anterior')}${card('Alcance', num(o.totais.alcance), num(o.totais.impressoes) + ' impressões')}${card('Engajamento', pct(o.indicadores.engajamento), 'curtidas + comentários + salvos + compart. ÷ alcance')}${card('Salvamentos', num(o.totais.salvamentos), num(o.totais.compartilhamentos) + ' compartilhamentos')}${card('Novos seguidores', num(o.totais.seguidores), num(o.totais.visitas_perfil) + ' visitas ao perfil')}</div>
        <h3>Pago <small>verba de mídia, separada da gestão</small></h3>${p.posts ? `<div class="mos-cards">${card('Investimento em mídia', reais(p.totais.gasto), 'pago às plataformas')}${card('CPL', din(p.indicadores.cpl), p.indicadores.cpl_confirmado ? 'confirmado: ' + reais(p.indicadores.cpl_confirmado) : 'custo por lead da plataforma')}${card('Leads', num(p.totais.leads), p.temConfirmados ? num(p.totais.leads_confirmados) + ' confirmados pelo cliente' : 'cliente ainda não confirmou')}${card('CTR', pct(p.indicadores.ctr), 'CPC ' + din(p.indicadores.cpc) + ' · CPM ' + din(p.indicadores.cpm))}${card('ROAS', p.indicadores.roas == null ? '—' : p.indicadores.roas.toLocaleString('pt-BR'), 'receita atribuída ÷ mídia')}</div>` : '<p class="mos-sub">Sem anúncios registrados no período.</p>'}
        <h3>O que os números dizem e o que fazer</h3><ul class="mos-lista mos-leituras">${q.leituras.map((l, n) => `<li class="is-${l.tipo}"><b>${esc(l.texto)}</b><br>→ ${esc(l.acao)}${l.tipo === 'info' && /não há dados/.test(l.texto) ? '' : ` <button type="button" class="city-pill" data-virar-leitura="${n}">Virar ação</button>`}</li>`).join('')}</ul>
        ${tabela('Por formato', q.por.formato)}${tabela('Por pilar', q.por.pilar)}${tabela('Por tema', q.por.tema)}${tabela('Por horário', q.por.horario)}${tabela('Por objetivo', q.por.objetivo)}${tabela('Por canal', q.por.canal)}
        <p class="mos-sub">Só números informados ou importados: ainda não há integração automática com Instagram, Meta Ads ou Google Ads. As leituras seguem regras fixas e só aparecem com pelo menos 3 publicações por grupo comparado.</p>`; }
    if (abaRes === 'cliente') {
      const rels = (await api('relatorio-cliente' + (filtroRes.cliente ? '?cliente=' + encodeURIComponent(filtroRes.cliente) : ''))).relatorios;
      const nomeCli = id => q.clientes.find(c => c.id === id)?.nome || '';
      const ST = { rascunho: ['rascunho (o cliente não vê)', ''], liberado: ['liberado ao cliente', 'is-ok'], retirado: ['retirado', 'is-alerta'] };
      return topo + (filtroRes.cliente ? `<form class="mos-servico" data-form="rel-cliente"><label class="mos-largo">Título<input name="titulo" maxlength="160" placeholder="Resultados de ${esc(q.de.split('-').reverse().join('/'))} a ${esc(q.ate.split('-').reverse().join('/'))}"></label>
          <label class="mos-largo">Recado da MA RY para o cliente<textarea name="comentario" rows="3" maxlength="3000"></textarea></label>
          <fieldset class="mos-largo"><legend>Leituras que o cliente vai ver (só as que você marcar)</legend>${q.leituras.filter(l => !/não há dados/.test(l.texto)).length ? q.leituras.map((l, n) => /não há dados/.test(l.texto) ? '' : `<label class="mos-check"><input type="checkbox" name="leitura" value="${n}"> ${esc(l.texto)}</label>`).join('') : '<p class="mos-vazio">Nenhuma leitura com dados suficientes neste período.</p>'}</fieldset>
          <button class="city-pill strong">Gerar rascunho com o período do filtro</button></form>` : '<p class="mos-sub">Escolha o cliente no filtro acima para gerar um relatório do período.</p>') +
        `<table class="mos-tabela"><thead><tr><th>Relatório</th><th>Período</th><th>Situação</th><th></th></tr></thead><tbody>${rels.map(x => `<tr><td>${esc(x.titulo)}<small>${esc(nomeCli(x.cliente_id))}</small></td><td>${data(x.de)} a ${data(x.ate)}</td><td><span class="mos-tag ${ST[x.status][1]}">${ST[x.status][0]}</span>${x.liberado_em ? `<small>em ${data(x.liberado_em)}</small>` : ''}</td>
          <td><a class="city-pill" href="/api/os/relatorio-cliente/${esc(x.id)}/ver" target="_blank" rel="noopener">Revisar ↗</a>${x.status === 'rascunho' ? `<button type="button" class="city-pill" data-rel-atualizar="${esc(x.id)}">Atualizar números</button><button type="button" class="city-pill strong" data-rel-liberar="${esc(x.id)}">Liberar</button>` : ''}${x.status === 'liberado' ? `<button type="button" class="city-pill" data-rel-retirar="${esc(x.id)}">Retirar</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="4">Nenhum relatório.</td></tr>'}</tbody></table>
        <p class="mos-sub">O cliente vê, em "Meus resultados", só o que você liberou: indicadores dos serviços contratados e só métricas que foram medidas. Liberado não muda: para corrigir, retire e gere outro. O PDF continua disponível.</p>`;
    }
    if (abaRes === 'registros') { const r = metSel && metSel !== 'novo' ? q.registros.find(x => x.id === metSel) : null, val = k => r?.valores?.[k] ?? '', sel = (a, b) => a === b ? ' selected' : '';
      const camps = q.campanhas.filter(c => !filtroRes.cliente || c.cliente_id === filtroRes.cliente);
      const form = metSel ? `<form class="mos-servico" data-form="metrica"><label>Cliente<select name="cliente_id" required>${optCli(r?.cliente_id || filtroRes.cliente, 'Escolha')}</select></label><label>Data<input type="date" name="data" required value="${esc(r?.data || '')}"></label>
        <label>Tipo<select name="tipo"><option value="organico">Orgânico</option><option value="pago"${sel('pago', r?.tipo)}>Pago</option></select></label><label>Canal<input name="canal" value="${esc(r?.canal || 'Instagram')}"></label>
        ${q.conteudos.length ? `<label class="mos-largo">Publicação do calendário (preenche formato, pilar e horário)<select name="conteudo_id"><option value="">—</option>${q.conteudos.map(c => `<option value="${esc(c.id)}"${sel(c.id, r?.conteudo_id)}>${esc((c.data || '').split('-').reverse().join('/'))} · ${esc(c.formato)} · ${esc(c.titulo)}</option>`).join('')}</select></label>` : ''}
        <label>Campanha de anúncio<select name="campanha_id"><option value="">—</option>${camps.map(c => `<option value="${esc(c.id)}"${sel(c.id, r?.campanha_id)}>${esc(c.nome)}</option>`).join('')}</select></label><label class="mos-largo">Referência (post, anúncio)<input name="referencia" value="${esc(r?.referencia || '')}"></label>
        <label>Formato<input name="formato" value="${esc(r?.formato || '')}"></label><label>Tema<input name="tema" value="${esc(r?.tema || '')}"></label><label>Pilar<input name="pilar" value="${esc(r?.pilar || '')}"></label><label>Objetivo<input name="objetivo" value="${esc(r?.objetivo || '')}"></label><label>Horário<input type="time" name="horario" value="${esc(r?.horario || '')}"></label>
        <fieldset class="mos-largo mos-metricas"><legend>Métricas (deixe em branco o que não tiver)</legend>${q.metricas.map(([k, n]) => `<label>${esc(n)}<input name="${k}" inputmode="decimal" value="${['receita', 'gasto'].includes(k) && val(k) !== '' ? (val(k) / 100).toFixed(2).replace('.', ',') : esc(val(k))}"></label>`).join('')}</fieldset>
        <button class="city-pill strong">${r ? 'Salvar' : 'Registrar'}</button>${r ? '<button type="button" class="city-pill" data-met-excluir>Excluir registro</button>' : ''}<button type="button" class="city-pill" data-met-sel="">Cancelar</button></form>` : '<div class="mos-linha"><button type="button" class="city-pill strong" data-met-sel="novo">+ Registrar resultado</button></div>';
      return topo + form + `<table class="mos-tabela"><thead><tr><th>Data</th><th>Publicação</th><th>Alcance</th><th>Engaj./Leads</th></tr></thead><tbody>${q.registros.map(x => `<tr><td>${esc(x.data.split('-').reverse().join('/'))}<small>${x.tipo === 'pago' ? 'pago' : 'orgânico'} · ${esc(x.origem)}</small></td><td><button type="button" class="mos-link" data-met-sel="${esc(x.id)}">${esc(x.referencia || x.formato || 'sem título')}</button><small>${esc([x.cliente, x.canal, x.formato, x.pilar].filter(Boolean).join(' · '))}</small></td><td>${num(x.valores.alcance ?? x.valores.impressoes)}</td><td>${x.tipo === 'pago' ? num(x.valores.leads) + ' leads' : num((x.valores.curtidas || 0) + (x.valores.comentarios || 0) + (x.valores.salvamentos || 0) + (x.valores.compartilhamentos || 0)) + ' interações'}</td></tr>`).join('') || '<tr><td colspan="4">Nenhum registro no período.</td></tr>'}</tbody></table>`; }
    if (abaRes === 'pago') { const c = campSel && campSel !== 'nova' ? q.campanhas.find(x => x.id === campSel) : null, sel = (a, b) => a === b ? ' selected' : '';
      const form = campSel ? `<form class="mos-servico" data-form="campanha-ads"><label class="mos-largo">Nome<input name="nome" required value="${esc(c?.nome || '')}"></label><label>Cliente<select name="cliente_id" required>${optCli(c?.cliente_id || filtroRes.cliente, 'Escolha')}</select></label>
        <label>Plataforma<select name="plataforma">${q.plataformas_ads.map(x => `<option${sel(x, c?.plataforma)}>${x}</option>`).join('')}</select></label><label>Status<select name="status">${q.status_ads.map(x => `<option${sel(x, c?.status || 'planejada')}>${x}</option>`).join('')}</select></label>
        <label>Início<input type="date" name="inicio" value="${esc(c?.inicio || '')}"></label><label>Fim<input type="date" name="fim" value="${esc(c?.fim || '')}"></label><label>Verba de mídia (R$)<input name="verba" inputmode="decimal" value="${c?.verba ? (c.verba / 100).toFixed(2).replace('.', ',') : ''}"></label><label>Meta de CPL (R$)<input name="meta_cpl" inputmode="decimal" value="${c?.meta_cpl ? (c.meta_cpl / 100).toFixed(2).replace('.', ',') : ''}"></label>
        <label class="mos-largo">Objetivo<input name="objetivo" value="${esc(c?.objetivo || '')}"></label><label class="mos-largo">Público e segmentação<textarea name="publico" rows="2">${esc(c?.publico || '')}</textarea></label><label class="mos-largo">Rastreamento (pixel, eventos, UTM)<textarea name="rastreamento" rows="2">${esc(c?.rastreamento || '')}</textarea></label><label class="mos-largo">Hipótese / teste A/B<textarea name="hipotese" rows="2">${esc(c?.hipotese || '')}</textarea></label>
        <button class="city-pill strong">${c ? 'Salvar' : 'Cadastrar'}</button><button type="button" class="city-pill" data-camp-sel="">Cancelar</button></form>` : '<div class="mos-linha"><button type="button" class="city-pill strong" data-camp-sel="nova">+ Campanha</button></div>';
      return topo + form + `<table class="mos-tabela"><thead><tr><th>Campanha</th><th>Mídia</th><th>Indicadores</th><th>Leads</th></tr></thead><tbody>${q.campanhas.map(x => `<tr><td><button type="button" class="mos-link" data-camp-sel="${esc(x.id)}">${esc(x.nome)}</button><small>${esc([x.plataforma, x.cliente, x.status].join(' · '))}</small>${x.alertas.map(a => `<small class="mos-bloq">⚠ ${esc(a)}</small>`).join('')}</td>
        <td>${reais(x.totais.gasto)}${x.verba ? `<small>de ${reais(x.verba)}</small>` : ''}</td><td>CTR ${pct(x.indicadores.ctr)}<small>CPC ${din(x.indicadores.cpc)} · CPL ${din(x.indicadores.cpl)} · ROAS ${x.indicadores.roas ?? '—'}</small></td><td>${num(x.totais.leads)}<small>${num(x.totais.leads_confirmados)} confirmados</small></td></tr>`).join('') || '<tr><td colspan="4">Nenhuma campanha.</td></tr>'}</tbody></table>
        <p class="mos-sub">Os números de cada campanha vêm dos registros pagos ligados a ela (aba Registros ou importação). Alertas: verba estourada, CPL 20% acima da meta, anúncio rejeitado, campanha ativa depois do fim.</p>`; }
    return topo + `<form class="mos-servico" data-form="importar-res"><label>Cliente<select name="cliente_id" required>${optCli(impForm?.cliente_id || filtroRes.cliente, 'Escolha')}</select></label><label>Tipo<select name="tipo"><option value="organico">Orgânico</option><option value="pago"${impForm?.tipo === 'pago' ? ' selected' : ''}>Pago</option></select></label>
        <label class="mos-largo">Cole o CSV exportado da plataforma (com cabeçalho; vírgula ou ponto e vírgula)<textarea name="texto" rows="8" required placeholder="data;formato;pilar;horario;referencia;alcance;curtidas;comentarios;salvamentos">${esc(impForm?.texto || '')}</textarea></label><button class="city-pill strong">Ver prévia</button></form>
      ${impRes ? `<h3>Prévia <small>${impRes.total} linha(s) prontas · ${impRes.erros.length} com problema</small></h3>${impRes.ignoradas.length ? `<p class="mos-sub">Colunas ignoradas: ${esc(impRes.ignoradas.join(', '))}</p>` : ''}
        <ul class="mos-lista">${impRes.previa.map(o => `<li>${esc(o.data.split('-').reverse().join('/'))} · ${esc(o.referencia || o.formato || '')} <small>${esc(Object.entries(o).filter(([k]) => !['cliente_id', 'tipo', 'origem', 'data', 'referencia', 'formato'].includes(k)).map(([k, v]) => k + ' ' + v).join(' · '))}</small></li>`).join('')}</ul>
        ${impRes.erros.length ? `<ul class="mos-lista">${impRes.erros.map(e => `<li class="mos-bloq">Linha ${e.linha}: ${esc(e.erro)}</li>`).join('')}</ul>` : ''}${impRes.total ? `<button type="button" class="city-pill strong" data-imp-confirmar>Importar ${impRes.total} linha(s)</button>` : ''}` : ''}
      <p class="mos-sub">Colunas reconhecidas em português ou inglês (data, formato, pilar, tema, horário, alcance/reach, impressões, curtidas/likes, comentários, salvamentos/saves, compartilhamentos/shares, cliques, leads, gasto/spend…). Linha já importada (mesmo cliente, data, canal e referência) não entra de novo.</p>`;
  }

  let intelCli = null, abaIntel = 'banco';
  const ST_INTEL = { hipotese: ['hipótese', 'is-alerta'], informado: ['informado pelo cliente', ''], validado: ['validado', 'is-ok'], descartado: ['descartado', ''] };
  const tagIntel = s => `<span class="mos-tag ${ST_INTEL[s]?.[1] || ''}">${ST_INTEL[s]?.[0] || esc(s)}</span>`;
  async function telaInteligencia() {
    if (!intelCli) {
      const q = await api('inteligencia');
      return `<h2>Inteligência <small>o briefing da The Mary City como dado estruturado</small></h2>
        <table class="mos-tabela"><thead><tr><th>Cliente</th><th>Briefing</th><th>Cobertura</th><th>Atenção</th></tr></thead><tbody>${q.clientes.map(c => `<tr><td><button type="button" class="mos-link" data-intel-cli="${esc(c.id)}">${esc(c.nome)}</button><small>${c.itens} item(ns) de inteligência${c.hipoteses ? ' · ' + c.hipoteses + ' hipótese(s)' : ''}</small></td>
          <td>${c.progresso ? c.progresso.percent + '%' : '—'}<small>${c.respostas} resposta(s)</small></td><td><i class="mos-bar ent" style="width:${c.cobertura}%"></i>${c.cobertura}%<small>${c.lacunas} categoria(s) sem resposta</small></td>
          <td>${c.contradicoes ? `<span class="mos-tag is-alerta">${c.contradicoes} contradição(ões)</span>` : ''}${c.desatualizadas ? `<small>${c.desatualizadas} resposta(s) com mais de 6 meses</small>` : ''}${!c.contradicoes && !c.desatualizadas ? '—' : ''}</td></tr>`).join('') || '<tr><td colspan="4">Nenhum cliente.</td></tr>'}</tbody></table>
        <p class="mos-sub">Cobertura = quantos dos 15 usos administrativos (público, concorrentes, objeções, sazonalidade…) já têm resposta no briefing.</p>`;
    }
    const f = cache.intel = await api('inteligencia/' + encodeURIComponent(intelCli));
    const abas = `<div class="mos-abas">${[['banco', 'Banco de inteligência'], ['diagnosticos', 'Diagnósticos'], ['swot', 'SWOT e público'], ['oportunidades', `Oportunidades (${f.oportunidades.length})`]].map(([k, t]) => `<button type="button" data-aba-intel="${k}" class="${abaIntel === k ? 'is-on' : ''}">${t}</button>`).join('')}</div>`;
    const topo = `<button type="button" class="city-pill" data-intel-cli="">← Clientes</button><h2>${esc(f.cliente)} <small>briefing ${f.progresso ? f.progresso.percent + '%' : 'não iniciado'} · ${f.total_respostas} resposta(s)${f.contradicoes ? ' · ' + f.contradicoes + ' contradição(ões)' : ''}</small></h2>
      <div class="mos-linha">${f.importaveis ? `<button type="button" class="city-pill" data-intel-importar>Trazer SWOT, dores, objeções e concorrentes do briefing</button>` : ''}<a class="city-pill" href="/api/os/inteligencia/${esc(f.cliente_id)}/relatorio" target="_blank" rel="noopener">Exportar diagnóstico ↗</a></div>${abas}`;
    const item = i => `<li>${tagIntel(i.status)} <b>${esc(i.titulo)}</b>${i.texto ? ' — ' + esc(i.texto) : ''}${i.tipo === 'persona' ? `<small>${esc(Object.entries(i.dados).filter(([, v]) => v).map(([k, v]) => k + ': ' + v).join(' · '))}</small>` : ''}
      <small>${esc(i.origem === 'city' ? 'briefing' : i.origem === 'sugestao' ? 'sugestão do sistema' : 'MA RY')} · ${esc(i.responsavel)} · ${data(i.criado)}${i.validado_em ? ' · validado ' + data(i.validado_em) + ': ' + esc(i.validado_nota) : ''}</small>
      ${i.status !== 'validado' && i.status !== 'descartado' ? `<button type="button" class="city-pill" data-intel-validar="${esc(i.id)}">Validar</button>` : ''}${i.status !== 'descartado' ? `<button type="button" class="city-pill" data-virar-acao="${esc(i.id)}">Virar ação</button>` : ''}${i.status !== 'descartado' ? `<button type="button" class="city-pill" data-intel-descartar="${esc(i.id)}">Descartar</button>` : ''}</li>`;
    const vivos = t => f.itens.filter(i => i.tipo === t && i.status !== 'descartado');
    if (abaIntel === 'banco') return topo + `${f.lacunas.length ? `<p class="mos-sub">Faltam informações de: ${esc(f.lacunas.join(', '))}. Peça complemento ao cliente pelo editor da City.</p>` : ''}
      <div class="mos-intel-grade">${f.categorias.map(c => `<section class="mos-intel-cat${c.falta ? ' is-falta' : ''}"><h4>${esc(c.nome)} <small>${esc(c.uso)}</small></h4>${c.respostas.length ? `<ul class="mos-lista">${c.respostas.map(r => `<li><small>${esc(r.pergunta)}</small> ${esc(r.resposta || r.especial || '—')} ${tagIntel(r.status)}${r.desatualizado ? ' <span class="mos-tag">mais de 6 meses</span>' : ''}<small>${esc(r.origem)} · ${r.atualizado ? data(r.atualizado) : ''}</small></li>`).join('')}</ul>` : '<p class="mos-vazio">Sem resposta no briefing.</p>'}</section>`).join('')}</div>`;
    if (abaIntel === 'diagnosticos') return topo + f.diagnosticos.map(d => `<section class="mos-intel-cat"><h4>${esc(d.nome)} <small>${d.pontos === null ? 'dados insuficientes (precisa de 3 critérios respondidos)' : d.pontos + '/100 · ' + esc(d.nivel)} · ${d.respondidos} de ${d.total} respondidos</small></h4>
        <ul class="mos-lista">${d.criterios.map(c => `<li>${c.situacao === 'sim' ? '✔' : c.situacao === 'não' ? '✖' : '…'} ${esc(c.rotulo)}${c.resposta ? ` <small>${esc(c.resposta)}</small>` : ' <small>sem resposta</small>'}</li>`).join('')}</ul>
        <form class="mos-linha" data-form="intel-diag" data-dimensao="${d.id}"><select name="nota" aria-label="Sua avaliação"><option value="">Sua avaliação…</option>${['inicial', 'em desenvolvimento', 'estruturado'].map(n => `<option${d.avaliacao?.nota === n ? ' selected' : ''}>${n}</option>`).join('')}</select><input name="comentario" placeholder="Comentário" value="${esc(d.avaliacao?.comentario || '')}"><button class="city-pill">Salvar</button></form></section>`).join('') + '<p class="mos-sub">A nota é calculada só com as respostas do briefing (sem resposta não conta). Sua avaliação fica ao lado e é a que vale.</p>';
    if (abaIntel === 'swot') return topo + `<div class="mos-swot">${[['forca', 'Forças'], ['fraqueza', 'Fraquezas'], ['oportunidade', 'Oportunidades'], ['ameaca', 'Ameaças']].map(([t, n]) => `<section><h4>${n}</h4><ul class="mos-lista">${vivos(t).map(item).join('') || '<li class="mos-vazio">—</li>'}</ul></section>`).join('')}</div>
      ${[['persona', 'Personas'], ['dor', 'Dores'], ['desejo', 'Desejos'], ['objecao', 'Objeções'], ['concorrente', 'Concorrentes'], ['jornada', 'Jornada do consumidor'], ['nota', 'Observações estratégicas']].map(([t, n]) => `<h3>${n}</h3><ul class="mos-lista">${vivos(t).map(item).join('') || '<li class="mos-vazio">—</li>'}</ul>`).join('')}
      <h3>Novo item</h3><form class="mos-servico" data-form="intel-item"><label>Tipo<select name="tipo">${f.tipos.map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></label><label>Como entra<select name="status"><option value="hipotese">Hipótese</option><option value="informado">Informado pelo cliente</option><option value="validado">Validado por mim</option></select></label>
        <label class="mos-largo">Título<input name="titulo" required maxlength="200"></label><label class="mos-largo">Detalhe<textarea name="texto" rows="2"></textarea></label>
        <fieldset class="mos-largo"><legend>Se for persona</legend>${['idade', 'contexto', 'dores', 'desejos', 'objecoes', 'canais', 'gatilhos'].map(k => `<label>${k}<input name="${k}"></label>`).join('')}</fieldset><button class="city-pill strong">Adicionar</button></form>
      <p class="mos-sub">Hipótese não vira fato sozinha: o que vem de sugestão nasce como hipótese, e validar pede que você diga como confirmou. Editar um item validado faz ele voltar para "informado".</p>`;
    return topo + `<p class="mos-sub">Sugestões por regras fixas a partir do briefing (sem IA). Registradas, entram como hipótese para você avaliar.</p><ul class="mos-lista">${f.oportunidades.map(o => `<li><b>${esc(o.titulo)}</b> <small>${esc(o.motivo)}</small>${o.registrado ? ' <span class="mos-tag">registrada</span>' : ` <button type="button" class="city-pill" data-intel-oport="${esc(o.titulo)}">Registrar como hipótese</button>`}</li>`).join('') || '<li class="mos-vazio">Nada sugerido com os dados atuais.</li>'}</ul>
      <h3>Oportunidades registradas</h3><ul class="mos-lista">${vivos('servico').map(item).join('') || '<li class="mos-vazio">—</li>'}</ul>`;
  }

  // ---- Dossiê consolidado (só leitura; cada bloco diz onde editar) ----
  function blocoDossie(d) {
    if (!d) return '';
    const li = (l, f) => l.length ? `<ul class="mos-lista">${l.map(f).join('')}</ul>` : '<p class="mos-vazio">—</p>';
    const st = s => `<span class="mos-tag${s === 'validado' || s === 'aprovado' ? ' is-ok' : s === 'hipotese' ? ' is-alerta' : ''}">${esc(s)}</span>`;
    const sec = (t, fonte, corpo) => `<details class="mos-cat"><summary>${t} <small>fonte: ${esc(fonte)}</small></summary>${corpo}</details>`;
    const e = d.estrategia, x = d.execucao;
    return `<h3>Dossiê empresarial consolidado <small>lido dos departamentos, sem cópia</small></h3>
      ${sec('Estratégia: SWOT, personas, dores, concorrentes', e.fonte, `${li(e.swot, i => `<li>${esc(i.tipo)}: ${esc(i.titulo)} ${st(i.status)}</li>`)}${li(e.personas, i => `<li>Persona: ${esc(i.titulo)} ${st(i.status)}</li>`)}${li(e.dores_desejos_objecoes, i => `<li>${esc(i.tipo)}: ${esc(i.titulo)} ${st(i.status)}</li>`)}${li(e.concorrentes, i => `<li>Concorrente: ${esc(i.titulo)} ${st(i.status)}</li>`)}
        ${e.diagnosticos.length ? `<p class="mos-sub">Diagnósticos: ${esc(e.diagnosticos.map(g => g.dimensao + ' ' + g.nota).join(' · '))}</p>` : ''}<button type="button" class="city-pill" data-ir-intel>Abrir na Inteligência</button>`)}
      ${sec(`Oportunidades e ações <small>${e.acoes.length}</small>`, 'Inteligência e Ações estratégicas', `${li(e.oportunidades, i => `<li>${esc(i.titulo)} ${st(i.status)}</li>`)}${li(e.acoes, a => `<li>${esc(a.titulo)} <span class="mos-tag">${esc(a.status)}</span><small>${esc(a.departamento)}${a.vinculo_tipo ? ' → ' + esc(a.vinculo_tipo) : ''}</small></li>`)}`)}
      ${sec('Identidade visual', d.identidade_visual.fonte, li(d.identidade_visual.brandkits, b => `<li>${esc(b.titulo)} v${b.versao} ${st(b.status)}${b.final ? ' · final' : ''}<small>${esc((b.dados.cores || []).join(' ') + ' ' + (b.dados.fontes || []).join(', '))}</small></li>`) + li(d.identidade_visual.criativos, c => `<li>${esc(c.tipo)}: ${c.n} (${c.aprovados || 0} aprovados)</li>`))}
      ${sec('Comercial e contratos', d.comercial.fonte + ' · ' + d.contratos.fonte, li(d.comercial.leads, l => `<li>Negociação: ${esc(l.nome)} · ${esc(l.etapa)}</li>`) + li(d.comercial.propostas, p => `<li>Proposta: ${esc(p.titulo)} v${p.versao} · ${esc(p.status)} · ${reais(p.total)}</li>`) + li(d.contratos.documentos, c => `<li>${esc(c.titulo)} · ${esc(c.estado)}</li>`))}
      ${sec('Serviços contratados e projetos', d.servicos.fonte, li(d.servicos.projetos, p => `<li><b>${esc(p.titulo)}</b> · ${esc((p.servicos || []).join(', ') || 'sem serviço')}${p.contrato ? `<small>${esc(p.contrato)}</small>` : ''}</li>`) + li(d.servicos.recorrencias, r => `<li>${esc(r.descricao)} · ${reais(r.valor)}/mês${r.ativo ? '' : ' (encerrada)'}</li>`))}
      ${sec(`Execução <small>${x.entregas.length} entrega(s) · ${x.tarefas_cliente.length + x.tarefas_internas.length} tarefa(s)</small>`, x.fonte, li(x.entregas, f => `<li>${esc(f.nome)} v${f.versao} · ${f.aprovada ? 'aprovada' : 'aguardando'}<small>${esc(f.projeto)}</small></li>`) + li(x.tarefas_cliente, t => `<li>${t.concluida ? '✔' : '•'} ${esc(t.titulo)}<small>quadro do cliente · ${esc(t.responsavel || 'sem responsável')}</small></li>`) + li(x.tarefas_internas, t => `<li>${t.coluna === 'concluido' ? '✔' : '•'} ${esc(t.titulo)}<small>interna · ${esc(t.area || '')}</small></li>`))}
      ${sec('Conteúdo e resultados', d.conteudo.fonte + ' · ' + d.resultados.fonte, li(d.conteudo.conteudos, c => `<li>${esc(c.etapa)}: ${c.n}</li>`) + li(d.resultados.registros, r => `<li>${r.tipo === 'pago' ? 'Pago' : 'Orgânico'}: ${r.n} registro(s), último ${data(r.ultimo)}</li>`) + li(d.resultados.campanhas, c => `<li>Campanha ${esc(c.nome)} · ${esc(c.plataforma)} · ${esc(c.status)}</li>`))}
      ${sec('Relacionamento', d.relacionamento.fonte, li(d.relacionamento.chamados, t => `<li>#${t.numero} ${esc(t.titulo)} · ${esc(t.status)}${t.csat ? ' · CSAT ' + t.csat : ''}</li>`) + li(d.relacionamento.nps, n => `<li>NPS ${n.nota} · ${data(n.em)}${n.comentario ? ' · ' + esc(n.comentario) : ''}</li>`) + li(d.relacionamento.solicitacoes, s => `<li>Solicitação: ${esc(s.titulo)} · ${esc(s.status)}</li>`))}
      ${sec('Tecnologia e automações', d.tecnologia.fonte, li(d.tecnologia.sites, s => `<li>Site ${esc(s.nome)} · ${esc(s.situacao)}${s.dominio_vence ? ' · domínio até ' + data(s.dominio_vence) : ''}</li>`) + li(d.tecnologia.assinaturas, a => `<li>${esc(a.produto)} · ${esc(a.plano || 'sem plano')} · ${esc(a.situacao)}</li>`) + li(d.tecnologia.automacoes, a => `<li>Automação ${esc(a.nome)} · ${esc(a.situacao)}</li>`))}`;
  }

  // ---- Central de ações estratégicas ----
  let acaoSel = null, filtroAcao = { status: '', cliente: '' };
  async function telaAcoes() {
    const q = cache.acoes = await api('acoes?' + new URLSearchParams(filtroAcao));
    const nomeSt = k => (q.status.find(s => s[0] === k) || [k, k])[1];
    if (acaoSel) {
      const a = acaoSel === 'nova' ? null : await api('acao/' + encodeURIComponent(acaoSel));
      if (!a) return `<button type="button" class="city-pill" data-acao-sel="">← Ações</button><h2>Nova recomendação</h2><form class="mos-servico" data-form="acao"><label class="mos-largo">Título<input name="titulo" required maxlength="200"></label>
        <label>Cliente<select name="cliente_id"><option value="">MA RY (interna)</option>${q.clientes.map(c => `<option value="${esc(c.id)}">${esc(c.nome)}</option>`).join('')}</select></label><label>Departamento<select name="departamento">${q.departamentos.map(d => `<option>${d}</option>`).join('')}</select></label><label>Prioridade<select name="prioridade">${['normal', 'alta', 'urgente', 'baixa'].map(p => `<option>${p}</option>`).join('')}</select></label>
        <label class="mos-largo">Problema identificado<textarea name="problema" rows="2"></textarea></label><label class="mos-largo">Oportunidade<textarea name="oportunidade" rows="2"></textarea></label><label class="mos-largo">Evidência<textarea name="evidencia" rows="2"></textarea></label><label class="mos-largo">Recomendação<textarea name="recomendacao" rows="2"></textarea></label>
        <label class="mos-check"><input type="checkbox" name="baseada_em_hipotese"> Baseada em hipótese (ainda não confirmada)</label><button class="city-pill strong">Registrar</button></form>`;
      const aberta = !['rejeitada', 'concluida'].includes(a.status);
      return `<button type="button" class="city-pill" data-acao-sel="">← Ações</button><h2>${esc(a.titulo)} <small>${esc(nomeSt(a.status))} · ${esc(a.departamento)} · prioridade ${esc(a.prioridade)}</small></h2>
        ${a.baseada_em_hipotese ? '<p class="mos-sub mos-bloq">Baseada em hipótese: pode virar ação, mas não vira fato nem conhecimento oficial sem validação.</p>' : ''}
        <dl class="mos-dl">${[['Informação de origem', a.origem_texto], ['Problema', a.problema], ['Oportunidade', a.oportunidade], ['Evidência', a.evidencia], ['Recomendação', a.recomendacao], ['Serviço', a.servico], ['Decisão', a.decisao], ['Resultado', a.resultado]].filter(([, v]) => v).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}${a.vinculo_tipo ? `<dt>Vinculada a</dt><dd>${esc((q.conversoes.find(c => c[0] === a.vinculo_tipo) || [, a.vinculo_tipo])[1])}</dd>` : ''}</dl>
        ${aberta ? `<div class="mos-linha">${['proposta', 'adiada'].includes(a.status) ? '<button type="button" class="city-pill strong" data-acao-dec="aceitar">Aceitar</button>' : ''}${a.status !== 'convertida' ? '<button type="button" class="city-pill" data-acao-dec="rejeitar">Rejeitar</button><button type="button" class="city-pill" data-acao-dec="adiar">Adiar</button>' : ''}${a.status === 'convertida' ? '<button type="button" class="city-pill strong" data-acao-dec="concluir">Concluir com resultado</button>' : ''}</div>` : ''}
        ${aberta && !a.vinculo_id ? `<h3>Converter em ação operacional</h3><form class="mos-servico" data-form="acao-converter"><label>Vira<select name="tipo">${q.conversoes.map(([k, n]) => `<option value="${k}"${k === 'conhecimento' && a.baseada_em_hipotese ? ' disabled' : ''}>${n}</option>`).join('')}</select></label>
          <label>Prazo (tarefa)<input type="date" name="prazo"></label><label>Formato (pauta)<select name="formato">${['Post', 'Carrossel', 'Reels', 'Stories', 'Vídeo'].map(f => `<option>${f}</option>`).join('')}</select></label><label>Pilar (pauta)<input name="pilar"></label>
          <label>Produto (requisito)<select name="produto_id"><option value="">—</option>${q.produtos.map(p => `<option value="${esc(p.id)}">${esc(p.nome)}</option>`).join('')}</select></label><label>Tipo (criativo)<select name="tipo_criativo">${['campanha', 'copy', 'roteiro', 'referencia', 'template'].map(t => `<option>${t}</option>`).join('')}</select></label>
          <button class="city-pill strong">Converter</button></form><p class="mos-sub">A conversão grava no departamento (sem cópia) e só acontece uma vez. Base de conhecimento entra como interna: publicar é outra decisão.</p>` : ''}
        <h3>Histórico das decisões</h3><ul class="mos-lista">${a.historico.slice().reverse().map(h => `<li><small>${data(h.em)}</small> ${esc(h.evento)}</li>`).join('')}</ul>`;
    }
    return `<h2>Ações estratégicas <small>recomendação → decisão → execução → resultado</small></h2>
      <div class="mos-linha"><select data-filtro-acao="status" aria-label="Situação"><option value="">Todas (${Object.values(q.contagem).reduce((a, b) => a + b, 0)})</option>${q.status.map(([k, n]) => `<option value="${k}"${filtroAcao.status === k ? ' selected' : ''}>${n} (${q.contagem[k]})</option>`).join('')}</select>
        <select data-filtro-acao="cliente" aria-label="Cliente"><option value="">Todos os clientes</option>${q.clientes.map(c => `<option value="${esc(c.id)}"${filtroAcao.cliente === c.id ? ' selected' : ''}>${esc(c.nome)}</option>`).join('')}</select><button type="button" class="city-pill strong" data-acao-sel="nova">+ Recomendação</button></div>
      <table class="mos-tabela"><thead><tr><th>Ação</th><th>Situação</th><th>Departamento</th><th>Prioridade</th></tr></thead><tbody>${q.acoes.map(a => `<tr><td><button type="button" class="mos-link" data-acao-sel="${esc(a.id)}">${esc(a.titulo)}</button><small>${esc(a.cliente)}${a.baseada_em_hipotese ? ' · hipótese' : ''}</small></td><td>${esc(nomeSt(a.status))}${a.voltou ? ' <span class="mos-tag is-alerta">voltou da espera</span>' : ''}</td><td>${esc(a.departamento)}${a.vinculo_tipo ? `<small>→ ${esc(a.vinculo_tipo)}</small>` : ''}</td><td>${esc(a.prioridade)}</td></tr>`).join('') || '<tr><td colspan="4">Nenhuma ação.</td></tr>'}</tbody></table>
      <p class="mos-sub">Vem da Inteligência (botão "Virar ação"), das leituras de Resultados ou é escrita por você. Nada vira ação sem a sua decisão.</p>`;
  }

  // ---- Minha Mesa: a rotina num lugar só; "Abrir" leva ao registro original ----
  const ICO_MESA = { tarefas: '✅', aprovacoes: '🔎', revisoes: '✏️', comercial: '🤝', solicitacoes: '💬', reunioes: '📅', financeiro: '💰', tecnico: '🛠️', decisoes: '🎯' };
  function telaMesa(m) {
    return `<h2>Minha Mesa <small>${m.total} item(ns)${m.atrasados ? ' · ' + m.atrasados + ' atrasado(s)' : ''}</small></h2>
      <p class="mos-sub">Tudo o que espera por você hoje e nos próximos dias, juntado de cada departamento. Nada é copiado: "Abrir" leva ao registro original, onde você resolve.</p>
      ${m.total ? m.grupos.filter(g => g.itens.length).map(g => `<section class="mos-intel-cat"><h4>${ICO_MESA[g.id] || ''} ${esc(g.nome)} <small>${g.itens.length}</small></h4><ul class="mos-lista">${g.itens.map((i, k) => `<li>${i.atrasado ? '<span class="mos-tag is-alerta">atrasado</span> ' : i.alerta ? '<span class="mos-tag is-alerta">atenção</span> ' : ''}<b>${esc(i.titulo)}</b>${i.detalhe ? ` <small>${esc(i.detalhe)}</small>` : ''}${i.prazo ? ` <small>· ${data(i.prazo)}</small>` : ''} <button type="button" class="city-pill" data-mesa-ir="${g.id}:${k}">Abrir</button></li>`).join('')}</ul></section>`).join('') : '<p class="mos-vazio">Mesa limpa: nada pendente agora. ✨</p>'}`;
  }
  async function irMesa(chave) {
    const [g, k] = chave.split(':'); const i = cache.mesa.grupos.find(x => x.id === g)?.itens[Number(k)]; if (!i) return;
    const ir = i.ir;
    if (ir.janela) return abrirApp({ janela: ir.janela });
    if (ir.tarefa) { tarefaSel = ir.tarefa; vistaPj = 'kanban'; }
    if (ir.lead) { leadSel = ir.lead; abaCom = 'funil'; propSel = ir.proposta || null; }
    if (ir.chamado) { abaAt = 'chamados'; chamSel = ir.chamado; }
    if (ir.dep === 'atendimento' && !ir.chamado) abaAt = 'caixa';
    if (ir.acao) acaoSel = ir.acao;
    if (ir.criativo) estSel = ir.criativo;
    if (ir.produto) { devProd = ir.produto; abaProd = 'dev'; devSite = null; }
    if (ir.site) { devSite = ir.site; devProd = null; }
    if (ir.automacao) autoSel = ir.automacao;
    if (ir.aba && ir.dep === 'resultados') abaRes = ir.aba;
    if (ir.conteudo) contSel = ir.conteudo;
    if (ir.lancamento) { abaFin = 'lancamentos'; lancAberto = ir.lancamento; }
    return mostrar(ir.dep);
  }
  async function clique(e) {
    const b = e.target.closest('button'); if (!b) return;
    try {
      if (b.dataset.mos === 'fechar') return fechar();
      if (b.dataset.mos === 'insta') return abrirApp({ app: 'insta' });
      if (b.dataset.dep) { clienteSel = leadSel = propSel = contSel = chamSel = novoDe = tarefaSel = paiNova = estSel = null; estPrompt = null; devSite = devProd = devSub = null; autoSel = autoToken = rotinaRes = null; campSel = metSel = impRes = impForm = null; intelCli = null; acaoSel = null; return mostrar(b.dataset.dep); }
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
      if (b.dataset.abaDev) { abaDev = b.dataset.abaDev; return mostrar('desenvolvimento'); }
      if (b.dataset.devSite) { devSite = b.dataset.devSite; devProd = null; return mostrar('desenvolvimento'); }
      if (b.dataset.devProd) {
        if (b.dataset.devProd === 'novo') { const nome = prompt('Nome do novo produto:'); if (!nome) return; const r = await api('produto', { nome }); devProd = r.id; }
        else devProd = b.dataset.devProd;
        devSite = devSub = null; abaProd = 'cadastro'; return mostrar('desenvolvimento');
      }
      if (b.hasAttribute('data-dev-voltar')) { if (devProd) abaDev = 'saas'; else if (devSite) abaDev = 'sites'; devSite = devProd = devSub = null; return mostrar('desenvolvimento'); }
      if (b.dataset.abaProd) { abaProd = b.dataset.abaProd; devSub = null; return mostrar('desenvolvimento'); }
      if (b.dataset.devSub !== undefined) { devSub = b.dataset.devSub || null; return mostrar('desenvolvimento'); }
      if (b.hasAttribute('data-dev-renovar')) { const r = await api('dev/renovacoes', {}); aviso(r.criadas ? r.criadas + ' pendência(s) criada(s) em Projetos e tarefas.' : 'Nenhuma nova: as pendências já existiam.'); return; }
      if (b.hasAttribute('data-dev-verificar')) { aviso('Verificando…'); const r = await api('site/' + encodeURIComponent(devSite) + '/verificar', {}); aviso(r.ok ? 'No ar: HTTP ' + r.status + ' em ' + r.ms + ' ms.' : 'Fora do ar: ' + (r.erro || 'HTTP ' + r.status)); return mostrar('desenvolvimento'); }
      if (b.dataset.devAltFeita !== undefined) { await api('site/' + encodeURIComponent(devSite) + '/alteracao', { indice: Number(b.dataset.devAltFeita), texto: 'feita' }); return mostrar('desenvolvimento'); }
      if (b.dataset.relAcao) { if (b.dataset.relAcao !== 'homologacao' && !confirm(b.dataset.relAcao === 'producao' ? 'Registrar esta versão em produção?' : 'Registrar que esta versão foi revertida?')) return; await api('release/' + encodeURIComponent(b.dataset.rel), { acao: b.dataset.relAcao }); aviso('Registrado.'); return mostrar('desenvolvimento'); }
      if (b.dataset.abaAuto) { abaAuto = b.dataset.abaAuto; rotinaRes = null; return mostrar('automacoes'); }
      if (b.dataset.autoSel !== undefined) { autoSel = b.dataset.autoSel || null; autoToken = null; return mostrar('automacoes'); }
      if (b.hasAttribute('data-auto-token')) { if (b.textContent.includes('novo') && !confirm('Gerar um token novo? A ferramenta para de registrar até você trocar o token nela.')) return; autoToken = await api('automacao/' + encodeURIComponent(autoSel) + '/token', {}); return mostrar('automacoes'); }
      if (b.dataset.autoResolver) { await api('automacao/' + encodeURIComponent(b.dataset.a) + '/resolver', { execucao_id: b.dataset.autoResolver }); aviso('Marcado como resolvido.'); return mostrar('automacoes'); }
      if (b.dataset.rotinaRodar) { rotinaRes = { id: b.dataset.rotinaRodar, ...await api('rotina/' + b.dataset.rotinaRodar + '/rodar', {}) }; return mostrar('automacoes'); }
      if (b.dataset.abaRes) { abaRes = b.dataset.abaRes; campSel = metSel = null; return mostrar('resultados'); }
      if (b.dataset.relLiberar) { if (!confirm('Liberar este relatório para o cliente? Ele recebe um aviso e passa a ver em "Meus resultados".')) return; await api('relatorio-cliente/' + encodeURIComponent(b.dataset.relLiberar) + '/liberar', {}); aviso('Liberado ao cliente.'); return mostrar('resultados'); }
      if (b.dataset.relRetirar) { if (!confirm('Retirar este relatório da área do cliente?')) return; await api('relatorio-cliente/' + encodeURIComponent(b.dataset.relRetirar) + '/retirar', {}); aviso('Retirado.'); return mostrar('resultados'); }
      if (b.dataset.relAtualizar) { await api('relatorio-cliente/' + encodeURIComponent(b.dataset.relAtualizar), { atualizar: true }); aviso('Números atualizados no rascunho.'); return mostrar('resultados'); }
      if (b.dataset.metSel !== undefined) { metSel = b.dataset.metSel || null; return mostrar('resultados'); }
      if (b.dataset.campSel !== undefined) { campSel = b.dataset.campSel || null; return mostrar('resultados'); }
      if (b.hasAttribute('data-met-excluir')) { if (!confirm('Excluir este registro de resultado? Não dá para desfazer.')) return; await api('metrica/' + encodeURIComponent(metSel) + '/excluir', {}); metSel = null; aviso('Excluído.'); return mostrar('resultados'); }
      if (b.hasAttribute('data-imp-confirmar')) { const r = await api('resultados/importar', { ...impForm, confirmar: true }); impRes = impForm = null; aviso(r.importados + ' linha(s) importada(s).'); abaRes = 'painel'; return mostrar('resultados'); }
      if (b.dataset.intelCli !== undefined) { intelCli = b.dataset.intelCli || null; abaIntel = 'banco'; return mostrar('inteligencia'); }
      if (b.dataset.abaIntel) { abaIntel = b.dataset.abaIntel; return mostrar('inteligencia'); }
      if (b.hasAttribute('data-intel-importar')) { const r = await api('inteligencia/' + encodeURIComponent(intelCli) + '/importar', {}); aviso(r.importados ? r.importados + ' item(ns) trazido(s) do briefing.' : 'Nada novo para trazer.'); abaIntel = 'swot'; return mostrar('inteligencia'); }
      if (b.dataset.intelValidar) { const nota = prompt('Como você confirmou? (ex.: cliente confirmou na reunião de 12/11)'); if (!nota) return; await api('intel-item/' + encodeURIComponent(b.dataset.intelValidar) + '/validar', { nota }); aviso('Validado.'); return mostrar('inteligencia'); }
      if (b.dataset.intelDescartar) { if (!confirm('Descartar este item?')) return; await api('intel-item/' + encodeURIComponent(b.dataset.intelDescartar) + '/descartar', {}); return mostrar('inteligencia'); }
      if (b.dataset.intelOport) { await api('inteligencia/' + encodeURIComponent(intelCli) + '/oportunidade', { titulo: b.dataset.intelOport }); aviso('Registrada como hipótese.'); return mostrar('inteligencia'); }
      if (b.dataset.acaoSel !== undefined) { acaoSel = b.dataset.acaoSel || null; return mostrar('acoes'); }
      if (b.hasAttribute('data-ir-intel')) { intelCli = clienteSel; abaIntel = 'swot'; return mostrar('inteligencia'); }
      if (b.dataset.virarAcao) { const r = await api('acao', { origem_tipo: 'intel', origem_ref: b.dataset.virarAcao }); acaoSel = r.id; if (r.repetida) aviso('Já existe uma ação aberta para este item.'); return mostrar('acoes'); }
      if (b.dataset.virarLeitura !== undefined) { const l = cache.res.leituras[Number(b.dataset.virarLeitura)]; const r = await api('acao', { origem_tipo: 'resultado', titulo: l.acao.slice(0, 200), recomendacao: l.acao, problema: l.tipo === 'alerta' ? l.texto : '', oportunidade: l.tipo !== 'alerta' ? l.texto : '', evidencia: 'Resultados de ' + cache.res.de.split('-').reverse().join('/') + ' a ' + cache.res.ate.split('-').reverse().join('/') + ': ' + l.texto, cliente_id: filtroRes.cliente, departamento: 'resultados' }); acaoSel = r.id; return mostrar('acoes'); }
      if (b.dataset.acaoDec) {
        const dec = b.dataset.acaoDec, corpo = {};
        if (dec === 'rejeitar') { corpo.decisao = prompt('Motivo da rejeição:'); if (!corpo.decisao) return; }
        if (dec === 'adiar') { const v = prompt('Adiar até (dd/mm/aaaa):'); if (!v) return; const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(v.trim()); if (!m) return aviso('Data inválida.'); corpo.ate = m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0'); }
        if (dec === 'concluir') { corpo.resultado = prompt('Qual foi o resultado?'); if (!corpo.resultado) return; }
        if (dec === 'aceitar') corpo.decisao = prompt('Observação da decisão (opcional):') || '';
        await api('acao/' + encodeURIComponent(acaoSel) + '/' + dec, corpo); aviso('Decisão registrada.'); return mostrar('acoes');
      }
      if (b.dataset.mesaIr) return irMesa(b.dataset.mesaIr);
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
      if (f.dataset.form === 'dev-site') { const r = await api('site' + (devSite && devSite !== 'novo' ? '/' + encodeURIComponent(devSite) : ''), lerSite(f)); if (r.id) devSite = r.id; }
      if (f.dataset.form === 'dev-alteracao') await api('site/' + encodeURIComponent(devSite) + '/alteracao', d);
      if (f.dataset.form === 'dev-produto') { const planos = []; for (let n = 0; f.elements['pl_nome_' + n]; n++) planos.push({ nome: f.elements['pl_nome_' + n].value, preco: f.elements['pl_preco_' + n].value, limites: f.elements['pl_lim_' + n].value }); const x = {}; for (const k of Object.keys(d)) if (!k.startsWith('pl_')) x[k] = d[k]; await api('produto/' + encodeURIComponent(devProd), { ...x, planos }); }
      if (f.dataset.form === 'dev-assinatura') {
        if (d.situacao === 'cancelada' && !confirm('Cancelar a assinatura de ' + (d.empresa || 'esta empresa') + '?')) return;
        const x = { ...d, produto_id: devProd, acessos_revogados: f.elements.acessos_revogados?.checked || false }; if (f.elements.im_novo) x.implantacao = ckLer(f, 'im'); for (const k of Object.keys(x)) if (k.startsWith('im_')) delete x[k];
        const r = await api('assinatura' + (devSub && devSub !== 'nova' ? '/' + encodeURIComponent(devSub) : ''), x); if (r.id) devSub = r.id;
        if (r.financeiro) { await mostrar(dep); return aviso(r.financeiro); }
      }
      if (f.dataset.form === 'dev-item') { const novo = devSub === 'novo'; const r = await api('dev-item' + (devSub && devSub !== 'novo' ? '/' + encodeURIComponent(devSub) : ''), { ...d, produto_id: devProd }); if (r.id) devSub = r.id; if (r.tarefa && novo) { aviso('Registrado. A Nana recebeu uma tarefa urgente.'); return mostrar(dep); } }
      if (f.dataset.form === 'dev-release') { await api('release', { ...d, produto_id: devProd }); f.reset(); }
      if (f.dataset.form === 'automacao') { const r = await api('automacao' + (autoSel && autoSel !== 'nova' ? '/' + encodeURIComponent(autoSel) : ''), d); if (r.id) autoSel = r.id; }
      if (f.dataset.form === 'auto-exec') { await api('automacao/' + encodeURIComponent(autoSel) + '/execucao', d); f.reset(); }
      if (f.dataset.form === 'metrica') { await api('metrica' + (metSel && metSel !== 'novo' ? '/' + encodeURIComponent(metSel) : ''), d); metSel = null; }
      if (f.dataset.form === 'campanha-ads') { await api('campanha-ads' + (campSel && campSel !== 'nova' ? '/' + encodeURIComponent(campSel) : ''), d); campSel = null; }
      if (f.dataset.form === 'rel-cliente') { await api('relatorio-cliente', { titulo: d.titulo, comentario: d.comentario, cliente_id: filtroRes.cliente, de: cache.res.de, ate: cache.res.ate, leituras: [...f.querySelectorAll('[name=leitura]:checked')].map(i => Number(i.value)) }); aviso('Rascunho gerado. Revise e libere.'); return mostrar('resultados'); }
      if (f.dataset.form === 'importar-res') { impForm = d; impRes = await api('resultados/importar', d); return mostrar('resultados'); }
      if (f.dataset.form === 'intel-diag') await api('inteligencia/' + encodeURIComponent(intelCli) + '/diagnostico', { ...d, dimensao: f.dataset.dimensao });
      if (f.dataset.form === 'intel-item') { await api('inteligencia/' + encodeURIComponent(intelCli) + '/item', d); f.reset(); }
      if (f.dataset.form === 'acao') { const r = await api('acao', { ...d, baseada_em_hipotese: Boolean(d.baseada_em_hipotese) }); acaoSel = r.id; }
      if (f.dataset.form === 'acao-converter') { await api('acao/' + encodeURIComponent(acaoSel) + '/converter', d); aviso('Convertida: já está no departamento.'); return mostrar('acoes'); }
      if (f.dataset.form === 'tempo') await api('tarefa-os/' + encodeURIComponent(tarefaSel) + '/tempo', d);
      if (f.dataset.form === 'capacidade') await api('capacidade', d);
      if (f.dataset.form === 'pagamento') { const r = await api('pagamento', { ...d, lancamento_id: f.dataset.lanc }); if (r.quitado) lancAberto = null; }
      if (f.dataset.form === 'lanc-meta') await api('lancamento-meta/' + encodeURIComponent(f.dataset.lanc), d);
      if (f.dataset.form === 'despesa') await api('despesa', d);
      if (f.dataset.form === 'horas') await api('horas', d);
      if (f.dataset.form === 'custo-hora') await api('custo-hora', d);
      if (f.dataset.form === 'lead') { await api('lead', d); cache.com = null; }
      if (f.dataset.form === 'lead-cliente') await api('lead/' + encodeURIComponent(leadSel), { cliente_id: d.cliente_id });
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
  document.addEventListener('change', async e => { const t = e.target, rid = t.dataset?.rotinaAtiva || t.dataset?.rotinaModo || t.dataset?.rotinaLimite; if (!rid) return;
    try { await api('rotina/' + rid, t.dataset.rotinaAtiva ? { ativa: t.checked } : t.dataset.rotinaModo ? { modo: t.value } : { limite: t.value }); aviso('Rotina atualizada.'); } catch (err) { aviso(err.message); } mostrar('automacoes'); });
  document.addEventListener('change', e => { const fr = e.target.closest?.('[data-filtro-res]'); if (fr) { filtroRes[fr.dataset.filtroRes] = fr.value; mostrar('resultados'); } });
  document.addEventListener('change', e => { const fa = e.target.closest?.('[data-filtro-acao]'); if (fa) { filtroAcao[fa.dataset.filtroAcao] = fa.value; mostrar('acoes'); } });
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
