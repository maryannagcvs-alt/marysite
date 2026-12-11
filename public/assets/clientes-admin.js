// Central da MA RY: janelas Clientes (ficha, arquivo, contratos, documentos, internos, dados da MA RY) e Financeiro.
(function clientesAdmin() {
  const boxC = document.querySelector('#central-clientes'), boxF = document.querySelector('#central-financeiro');
  if (!boxC || !window.MaryArquivo) return;
  const { api, esc, when } = MaryArquivo;
  const brl = n => Number(n || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const openWindow = w => document.querySelector(`#xp-start-menu [data-xp-action="${w}"], #xp-start-menu [data-xp-section="${w}"]`)?.click();
  let clientes = [], atual = null, aba = 'arquivo', convite = null; // convite: { id, url } do cliente recém-criado

  async function lista() {
    try { clientes = (await api('clientes')).items; } catch (e) { boxC.textContent = e.message; return; }
    if (!atual && clientes[0]) atual = clientes[0].id;
    draw();
  }
  function draw() {
    const c = clientes.find(x => x.id === atual);
    boxC.innerHTML = `<div class="cl-wrap"><aside class="cl-side"><button type="button" class="cl-empresa" data-aba-global="empresa">🏢 Dados da MA RY</button><button type="button" class="cl-empresa" data-aba-global="internos">🔒 Área interna</button>
      ${clientes.map(x => `<button type="button" class="cl-item ${x.id === atual ? 'is-current' : ''} ${x.ativo === 0 ? 'is-off' : ''}" data-cliente="${esc(x.id)}"><strong>${esc(x.nome || x.email)}</strong><small>${esc(x.email)}${x.ativou ? '' : ' · convite pendente'}${x.ativo === 0 ? ' · desativado' : ''}</small>${x.pendencias ? `<span class="cl-badge">${x.pendencias}</span>` : ''}</button>`).join('') || '<p class="at-empty">Crie um projeto para cadastrar o primeiro cliente.</p>'}</aside>
      <section class="cl-main">${c && convite?.id === c.id && convite.url ? `<p class="cl-convite" role="status">Cliente criado. Envie este link para ele criar a senha: <input readonly value="${esc(convite.url)}" aria-label="Link de convite" onclick="this.select()"> <button type="button" data-copiar-convite>Copiar link</button></p>` : ''}${c ? `<header class="cl-head"><div><strong>${esc(c.nome || c.email)}</strong><small>Portal individual e arquivo digital</small></div><button type="button" data-ativo="${c.ativo === 0 ? 1 : 0}">${c.ativo === 0 ? 'Reativar acesso' : 'Desativar acesso'}</button></header>
        <div class="at-filters">${[['arquivo', 'Arquivo e pendências'], ['contratos', 'Contratos'], ['documentos', 'Enviar documento']].map(([k, l]) => `<button type="button" data-aba="${k}" aria-pressed="${aba === k}">${l}</button>`).join('')}</div><div class="cl-body"></div>` : ''}</section></div>`;
    const body = boxC.querySelector('.cl-body'); if (!body) return;
    if (aba === 'arquivo') MaryArquivo.render(body, { cliente: atual, admin: true, openWindow });
    if (aba === 'contratos') contratos(body);
    if (aba === 'documentos') documentos(body);
  }

  /** Depois de criar um cliente em Meus projetos: abre Clientes já na ficha cadastral dele, com o link de convite à vista. */
  window.MaryClientes = {
    async abrirFicha(clienteId, conviteUrl) {
      atual = clienteId; aba = 'arquivo'; convite = { id: clienteId, url: conviteUrl || '' };
      openWindow('clientes');
      await lista();
      for (let i = 0; i < 30; i++) { const b = boxC.querySelector('.cl-body [data-ficha]'); if (b) { b.click(); for (let j = 0; j < 20 && !boxC.querySelector('.arq-ficha'); j++) await new Promise(r => setTimeout(r, 100)); boxC.querySelector('.arq-ficha')?.scrollIntoView({ block: 'start', behavior: 'smooth' }); boxC.querySelector('.arq-ficha [name=nome]')?.focus({ preventScroll: true }); break; } await new Promise(r => setTimeout(r, 100)); }
    },
  };
  boxC.addEventListener('click', e => {
    if (!e.target.closest('[data-copiar-convite]')) return;
    const inp = boxC.querySelector('.cl-convite input');
    navigator.clipboard?.writeText(inp.value).then(() => { e.target.textContent = 'Copiado!'; }, () => { inp.select(); });
  });

  // ---------- Contratos ----------
  async function contratos(body) {
    const docs = (await api('documentos')).items.filter(d => d.cliente_id === atual && d.chave === 'contrato');
    const ESTADO = { em_elaboracao: 'Em elaboração', aguardando_assinatura: 'Aguardando assinatura do cliente', assinado_cliente: 'Assinado pelo cliente — conferir', assinado: 'Assinado pelas partes' };
    body.innerHTML = `<form class="ct-form"><h3>Gerar contrato a partir do modelo</h3>
      <label>Modelo<select name="modelo"><option value="social-media">Social media (mensal)</option><option value="solucoes">Soluções: site, software, automação</option></select></label>
      <label>Valor (R$)<input name="valor" placeholder="1.518,00" required></label>
      <label>Dia de vencimento<input name="dia_vencimento" type="number" min="1" max="28" value="10"></label>
      <label>Forma de pagamento<input name="forma_pagamento" value="Pix"></label>
      <label>Início<input name="inicio" type="date"></label>
      <label>Vigência (meses)<input name="prazo_meses" type="number" min="1" value="6"></label>
      <label>Revisões por peça<input name="revisoes" type="number" min="0" max="20" value="2"></label>
      <label>Prazo de aprovação (dias úteis)<input name="prazo_aprovacao_dias" type="number" min="1" value="2"></label>
      <label>Aviso prévio (dias)<input name="aviso_previo_dias" type="number" min="0" value="30"></label>
      <label>Prazo de entrega (soluções)<input name="prazo_entrega" placeholder="60 dias"></label>
      <label>Garantia (dias, soluções)<input name="garantia_dias" type="number" value="90"></label>
      <label>Condições de pagamento (soluções)<input name="condicoes_pagamento" placeholder="50% na assinatura e 50% na entrega"></label>
      <label>Foro<input name="foro" placeholder="São Paulo/SP"></label>
      <label class="ct-wide">Escopo (um item por linha)<textarea name="escopo" placeholder="12 posts por mês no Instagram&#10;Planejamento editorial mensal"></textarea></label>
      <label class="ct-wide">Não incluído (um por linha, opcional)<textarea name="nao_incluso"></textarea></label>
      <div class="kb-buttons ct-wide"><button type="button" data-previa>Ver prévia</button><button class="primary">Gerar contrato</button></div><p class="ct-msg ct-wide" role="status"></p></form>
      <div class="ct-previa" hidden></div>
      <h3>Contratos deste cliente</h3>${docs.map(d => `<article class="arq-item"><div><strong>${esc(d.titulo)}</strong><small>v${d.versao} · ${esc(ESTADO[d.estado] || d.estado)}${d.substituido ? ' · substituído' : ''} · ${when(d.enviado_em)}</small></div><div class="arq-acoes"><a href="/api/documentos/${esc(d.id)}/imprimir" target="_blank" rel="noopener">Abrir / PDF</a>${d.estado === 'em_elaboracao' && !d.substituido ? `<button type="button" data-enviar="${esc(d.id)}">Enviar ao cliente</button>` : ''}${d.assinado_upload_id ? `<a href="/api/documentos/${esc(d.id)}/arquivo-assinado" target="_blank" rel="noopener">PDF assinado</a>` : ''}${d.estado === 'assinado_cliente' ? `<label class="arq-upload">Enviar versão assinada pelas partes<input type="file" accept="application/pdf" data-final="${esc(d.id)}"></label>` : ''}</div></article>`).join('') || '<p class="arq-vazio">Nenhum contrato gerado.</p>'}`;
    const form = body.querySelector('.ct-form'), msg = body.querySelector('.ct-msg');
    const params = () => ({ ...Object.fromEntries(new FormData(form)), cliente_id: atual });
    body.querySelector('[data-previa]').addEventListener('click', async () => {
      try { const r = await api('contratos/previa', params()); const pv = body.querySelector('.ct-previa'); pv.hidden = false; pv.innerHTML = `<div class="ct-folha">${r.html}</div>`; msg.textContent = r.faltando.length ? 'Faltam: ' + r.faltando.join(', ') + '. Complete a ficha do cliente ou os Dados da MA RY.' : 'Tudo preenchido. ✔'; } catch (e) { msg.textContent = e.message; }
    });
    form.addEventListener('submit', async e => { e.preventDefault(); try { const r = await api('contratos/gerar', params()); msg.textContent = r.faltando.length ? 'Gerado como rascunho. Faltam: ' + r.faltando.join(', ') : 'Contrato gerado. Confira e clique em "Enviar ao cliente".'; contratos(body); } catch (err) { msg.textContent = err.message; } });
    body.onclick = async e => { const b = e.target.closest('[data-enviar]'); if (!b) return; try { await api(`contratos/${b.dataset.enviar}/enviar`, {}); contratos(body); } catch (err) { alert(err.message); } };
    body.onchange = async e => { const inp = e.target.closest('[data-final]'); if (!inp?.files[0]) return; const fd = new FormData(); fd.set('arquivo', inp.files[0]); try { await api(`contratos/${inp.dataset.final}/assinado-final`, fd); contratos(body); } catch (err) { alert(err.message); } };
  }

  // ---------- Enviar documento ----------
  async function documentos(body) {
    const d = await api('documentos');
    const projetos = d.projetos.filter(p => p.client_id === atual);
    const pastas = ['01 · Cadastro', '02 · Contratos e documentos', '03 · Briefings', '04 · Estratégia e planejamento', '05 · Identidade e materiais', '06 · Conteúdos e campanhas', '07 · Aprovações e revisões', '08 · Relatórios e resultados', '09 · Financeiro', '10 · Atendimento', '11 · Entregas finais'];
    body.innerHTML = `<form class="ct-form"><h3>Enviar documento para o arquivo do cliente</h3>
      <label>Título<input name="titulo" required maxlength="160"></label>
      <label>Pasta<select name="pasta">${pastas.map((p, i) => `<option value="${String(i + 1).padStart(2, '0')}" ${i === 1 ? 'selected' : ''}>${p}</option>`).join('')}</select></label>
      <label>Tipo<select name="tipo"><option value="proposta">Proposta</option><option value="contrato">Contrato / aditivo</option><option value="documento" selected>Documento</option><option value="briefing">Briefing</option><option value="relatorio">Relatório</option><option value="outro">Outro</option></select></label>
      <label>Visibilidade<select name="visibilidade"><option value="consulta">Cliente consulta</option><option value="confirmacao">Cliente confirma o recebimento</option><option value="privado">Interno (cliente não vê)</option></select></label>
      <label>Situação<select name="estado"><option value="final">Final</option><option value="em_revisao">Em revisão</option><option value="aprovado">Aprovado</option></select></label>
      <label>Projeto<select name="projeto_id"><option value="">—</option>${projetos.map(p => `<option value="${esc(p.id)}">${esc(p.title)}</option>`).join('')}</select></label>
      <label class="ct-wide">Arquivo (até 20 MB)<input type="file" name="arquivo" required></label>
      <div class="kb-buttons ct-wide"><button class="primary">Enviar</button></div><p class="ct-msg ct-wide" role="status"></p></form>`;
    body.querySelector('form').addEventListener('submit', async e => {
      e.preventDefault(); const fd = new FormData(e.target); fd.set('cliente_id', atual);
      try { await api('documentos', fd); e.target.reset(); body.querySelector('.ct-msg').textContent = 'Documento enviado. O cliente foi avisado (se não for interno).'; } catch (err) { body.querySelector('.ct-msg').textContent = err.message; }
    });
  }

  // ---------- Dados da MA RY e área interna ----------
  async function empresa() {
    const e = await api('empresa');
    const campos = [['nome', 'Nome / razão social'], ['documento', 'CNPJ ou CPF'], ['email', 'E-mail'], ['endereco', 'Endereço'], ['cidade', 'Cidade'], ['uf', 'UF'], ['cep', 'CEP']];
    boxC.querySelector('.cl-main').innerHTML = `<form class="ct-form"><h3>Dados da MA RY (contratada)</h3><p class="arq-desc ct-wide">Usados em todos os contratos. Nada é preenchido por suposição.</p><label>Tipo<select name="tipo"><option value="pj" ${e.tipo !== 'pf' ? 'selected' : ''}>Empresa</option><option value="pf" ${e.tipo === 'pf' ? 'selected' : ''}>Pessoa física</option></select></label>${campos.map(([k, l]) => `<label>${l}<input name="${k}" value="${esc(e[k] || '')}"></label>`).join('')}<div class="kb-buttons ct-wide"><button class="primary">Salvar</button></div><p class="ct-msg ct-wide" role="status"></p></form>`;
    boxC.querySelector('form').addEventListener('submit', async ev => { ev.preventDefault(); try { await api('empresa', Object.fromEntries(new FormData(ev.target))); boxC.querySelector('.ct-msg').textContent = 'Salvo.'; } catch (err) { boxC.querySelector('.ct-msg').textContent = err.message; } });
  }
  async function internos() {
    const d = await api('internos');
    boxC.querySelector('.cl-main').innerHTML = `<form class="ct-form"><h3>Área interna (o cliente nunca vê)</h3><label>Tipo<select name="tipo">${Object.entries(d.tipos).map(([k, v]) => `<option value="${k}">${esc(v.nome)} · acesso: ${v.acesso.join(', ')}</option>`).join('')}</select></label><label>Cliente<select name="cliente_id"><option value="">Geral</option>${clientes.map(c => `<option value="${esc(c.id)}">${esc(c.nome || c.email)}</option>`).join('')}</select></label><label class="ct-wide">Título<input name="titulo"></label><label class="ct-wide">Conteúdo<textarea name="conteudo" required></textarea></label><div class="kb-buttons ct-wide"><button class="primary">Guardar</button></div></form>
      ${d.items.map(i => `<article class="arq-item is-interno"><div><strong>${esc(i.titulo)}</strong><small>${esc(d.tipos[i.tipo]?.nome || i.tipo)}${i.email ? ' · ' + esc(i.email) : ''} · ${when(i.criado)}</small><p>${esc(i.conteudo)}</p></div><div class="arq-acoes"><button type="button" data-int-del="${esc(i.id)}">Excluir</button></div></article>`).join('')}`;
    boxC.querySelector('form').addEventListener('submit', async ev => { ev.preventDefault(); await api('internos', Object.fromEntries(new FormData(ev.target))); internos(); });
  }

  boxC.addEventListener('click', async e => {
    const c = e.target.closest('[data-cliente]'), a = e.target.closest('[data-aba]'), g = e.target.closest('[data-aba-global]'), at = e.target.closest('[data-ativo]'), del = e.target.closest('[data-int-del]');
    try {
      if (c) { atual = c.dataset.cliente; aba = 'arquivo'; draw(); }
      if (a) { aba = a.dataset.aba; draw(); }
      if (g) g.dataset.abaGlobal === 'empresa' ? empresa() : internos();
      if (at) { if (at.dataset.ativo === '0' && !confirm('Desativar o acesso deste cliente? Ele sai da conta na hora.')) return; await api(`clientes/${atual}/ativo`, { ativo: at.dataset.ativo === '1' }); lista(); }
      if (del && confirm('Excluir este registro interno?')) { await api(`internos/${del.dataset.intDel}/excluir`, {}); internos(); }
    } catch (error) { alert(error.message); }
  });

  // ---------- Financeiro ----------
  async function financeiro() {
    let d; try { d = await api('financeiro'); } catch (e) { boxF.textContent = e.message; return; }
    const r = d.resumo, opts = d.clientes.map(c => `<option value="${esc(c.id)}">${esc(c.name || c.email)}</option>`).join('');
    const SIT = { pago: 'Pago', pendente: 'Pendente', vencido: 'Vencido' };
    boxF.innerHTML = `<div class="fin-wrap"><div class="contract-summary fin-cards">${[['A receber', r.a_receber_pendente], ['Vencido', r.vencido], ['Recebido no mês', r.recebido_no_mes], ['Despesas do mês', r.despesas_do_mes], ['Resultado do mês', r.resultado_do_mes]].map(([l, v]) => `<div class="contract-stat"><strong>${brl(v)}</strong>${l}</div>`).join('')}</div><p class="arq-desc">${esc(r.observacao)}</p>
      <details><summary>Nova mensalidade recorrente</summary><form class="ct-form" data-fin="recorrencia"><label>Cliente<select name="cliente_id" required>${opts}</select></label><label>Descrição<input name="descricao" value="Mensalidade social media"></label><label>Valor (R$)<input name="valor" required></label><label>Dia do vencimento<input name="dia_vencimento" type="number" min="1" max="28" value="10"></label><label>Início<input name="inicio" type="date" required></label><label>Fim (opcional)<input name="fim" type="date"></label><div class="kb-buttons ct-wide"><button class="primary">Criar</button></div></form></details>
      <details><summary>Lançamento avulso ou despesa</summary><form class="ct-form" data-fin="lancamento"><label>Tipo<select name="tipo"><option value="receber">A receber</option><option value="despesa">Despesa</option></select></label><label>Cliente (a receber)<select name="cliente_id"><option value="">—</option>${opts}</select></label><label>Descrição<input name="descricao" required></label><label>Valor (R$)<input name="valor" required></label><label>Vencimento<input name="vencimento" type="date" required></label><div class="kb-buttons ct-wide"><button class="primary">Lançar</button></div></form></details>
      <h3>Lançamentos</h3><div class="fin-list">${d.lancamentos.map(l => `<article class="arq-item fin-${l.situacao}"><div><strong>${esc(l.descricao)}</strong><small>${l.tipo === 'despesa' ? 'Despesa' : esc(l.name || l.email || '')} · ${brl(l.valor / 100)} · vence ${when(l.vencimento)} · ${SIT[l.situacao]}${l.pago_em ? ' em ' + when(l.pago_em) : ''}</small></div><div class="arq-acoes">${l.pago_em ? `<button type="button" data-l="${esc(l.id)}" data-a="desfazer">Desfazer pagamento</button>${l.comprovante_id ? `<a href="/api/comprovante/${esc(l.id)}" target="_blank" rel="noopener">Comprovante</a>` : ''}` : `<label class="arq-upload">Marcar pago (+ comprovante opcional)<input type="file" accept="application/pdf,image/*" data-pagar="${esc(l.id)}"></label><button type="button" data-l="${esc(l.id)}" data-a="pagar">Pago sem comprovante</button>`}<button type="button" data-l="${esc(l.id)}" data-a="excluir">Excluir</button></div></article>`).join('') || '<p class="arq-vazio">Nenhum lançamento.</p>'}</div>
      ${d.recorrencias.length ? '<h3>Recorrências</h3>' + d.recorrencias.map(x => `<article class="arq-item"><div><strong>${esc(x.descricao)}</strong><small>${esc(x.name || x.email)} · ${brl(x.valor / 100)} · dia ${x.dia_vencimento} · desde ${when(x.inicio)}${x.ativo ? '' : ' · encerrada'}</small></div>${x.ativo ? `<div class="arq-acoes"><button type="button" data-encerrar="${esc(x.id)}">Encerrar</button></div>` : ''}</article>`).join('') : ''}</div>`;
  }
  boxF?.addEventListener('submit', async e => { e.preventDefault(); try { await api('financeiro/' + e.target.dataset.fin, Object.fromEntries(new FormData(e.target))); financeiro(); } catch (err) { alert(err.message); } });
  boxF?.addEventListener('click', async e => {
    const b = e.target.closest('[data-l]'), enc = e.target.closest('[data-encerrar]');
    try {
      if (b) { if (b.dataset.a === 'excluir' && !confirm('Excluir este lançamento?')) return; await api(`financeiro/lancamento/${b.dataset.l}`, { action: b.dataset.a }); financeiro(); }
      if (enc && confirm('Encerrar esta recorrência? As parcelas já geradas continuam.')) { await api(`financeiro/encerrar-recorrencia/${enc.dataset.encerrar}`, {}); financeiro(); }
    } catch (err) { alert(err.message); }
  });
  boxF?.addEventListener('change', async e => { const inp = e.target.closest('[data-pagar]'); if (!inp?.files[0]) return; const fd = new FormData(); fd.set('action', 'pagar'); fd.set('comprovante', inp.files[0]); try { await api(`financeiro/lancamento/${inp.dataset.pagar}`, fd); financeiro(); } catch (err) { alert(err.message); } });

  document.addEventListener('click', e => { if (e.target.closest('[data-xp-action="clientes"]')) lista(); if (e.target.closest('[data-xp-action="financeiro"]')) financeiro(); });
  window.MaryCentralClientes = { lista, financeiro };
})();
