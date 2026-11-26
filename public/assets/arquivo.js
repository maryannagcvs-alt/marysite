// Arquivo digital do cliente (11 pastas, pendências, busca, ficha, contrato e Contas e Integrações).
// Usado na janela "Meu Arquivo" do cliente e, com ?cliente=, na janela Clientes da MA RY.
(function () {
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const when = iso => iso ? new Date(iso.length === 10 ? iso + 'T12:00:00Z' : iso).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' }) : '';
  async function api(path, body) {
    const opt = body === undefined ? {} : body instanceof FormData ? { method: 'POST', body } : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
    const r = await fetch('/api/' + path, opt); const d = await r.json().catch(() => ({})); if (!r.ok) throw Error(d.error || 'Erro'); return d;
  }
  const FICHA = [['tipo', 'Tipo', 'select'], ['nome', 'Nome / razão social'], ['documento', 'CPF / CNPJ'], ['representante', 'Representante legal (empresa)'], ['representante_cpf', 'CPF do representante'], ['email', 'E-mail principal'], ['telefone', 'Telefone'], ['email_faturamento', 'E-mail de faturamento'], ['endereco', 'Endereço'], ['cidade', 'Cidade'], ['uf', 'UF'], ['cep', 'CEP']];

  function render(box, { cliente = null, admin = false, openWindow = () => {} } = {}) {
    const q = cliente ? `cliente=${encodeURIComponent(cliente)}` : '';
    const withQ = p => p + (q ? (p.includes('?') ? '&' : '?') + q : '');
    let pasta = 'raiz', data = null, busca = '', painel = 'tarefas', menuAberto = '';
    const hist = [], fwd = [];
    const go = p => { if (p === pasta && !busca) return draw(); hist.push(pasta); fwd.length = 0; pasta = p; busca = ''; draw(); };
    const PASTA_SVG = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M4 11h15l4 4h21v25H4z" fill="#e3a52a" stroke="#9c6b12"/><path d="M4 18h40v22H4z" fill="#fbdc83" stroke="#9c6b12"/><path d="M6 20h36" stroke="#fff9" stroke-width="2"/></svg>';
    const DOC_SVG = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M7 3h13l6 6v20H7z" fill="#fff" stroke="#6a87b8"/><path d="M20 3v6h6" fill="#dce8fb" stroke="#6a87b8"/><path d="M10 14h12M10 18h12M10 22h8" stroke="#9fb3d6" stroke-width="1.5"/></svg>';
    const raizNome = () => admin ? 'Arquivo do cliente' : 'Meu Arquivo';
    const nomeAtual = () => busca ? 'Resultados da pesquisa' : pasta === 'raiz' ? raizNome() : pasta === 'pendencias' ? 'Pendências' : pasta === 'acessos' ? 'Contas e Integrações' : (p => p ? p.id + ' · ' + p.nome : pasta)(data.pastas.find(x => x.id === pasta));
    const MENUS = () => [
      ['Arquivo', [...(admin ? [] : [['Nova solicitação', 'data-janela="solicitacoes"']]), ['Fechar', 'data-x="fechar"']]],
      ['Editar', [['Atualizar ficha cadastral', 'data-ficha']]],
      ['Exibir', [[(painel === 'pastas' ? '✓ ' : '') + 'Pastas', 'data-x="pastas"'], ['Atualizar', 'data-x="atualizar"']]],
      ['Favoritos', [['Pendências', 'data-pasta="pendencias"'], ['02 · Contratos e documentos', 'data-pasta="02"'], ['Contas e Integrações', 'data-pasta="acessos"']]],
      ['Ferramentas', [['Pesquisar', 'data-x="pesquisar"'], ['Contas e Integrações', 'data-pasta="acessos"']]],
      ['Ajuda', [['Ajuda e suporte', 'data-janela="help"'], ...(admin ? [] : [['Perguntar à Nany', 'data-janela="nany"']])]]];
    function chrome() {
      const menus = MENUS().map(([m, its]) => '<div class="xpe-menu"><button type="button" data-menu="' + m + '" aria-expanded="' + (menuAberto === m) + '">' + m + '</button>' +
        (menuAberto === m ? '<div class="xpe-drop" role="menu">' + its.map(([t, a]) => '<button type="button" role="menuitem" ' + a + '>' + esc(t) + '</button>').join('') + '</div>' : '') + '</div>').join('');
      const dis = c => c ? '' : ' disabled';
      return '<div class="xpe-menubar" role="menubar">' + menus + '<span class="xpe-flag" aria-hidden="true"></span></div>' +
        '<div class="xpe-toolbar"><button type="button" data-x="voltar"' + dis(hist.length) + '><i class="xpe-i xpe-back"></i>Voltar</button>' +
        '<button type="button" data-x="avancar"' + dis(fwd.length) + ' aria-label="Avançar"><i class="xpe-i xpe-fwd"></i></button>' +
        '<button type="button" data-x="acima"' + dis(pasta !== 'raiz' || busca) + ' aria-label="Acima"><i class="xpe-i xpe-up"></i></button><span class="xpe-sep"></span>' +
        '<button type="button" data-x="pesquisar" aria-pressed="' + (painel === 'pesquisa') + '"><i class="xpe-i xpe-search"></i>Pesquisar</button>' +
        '<button type="button" data-x="pastas" aria-pressed="' + (painel === 'pastas') + '"><i class="xpe-i xpe-folders"></i>Pastas</button></div>' +
        '<div class="xpe-address"><span>Endereço</span><div class="xpe-addr-box"><i class="xpe-i xpe-mini"></i>' + esc(raizNome() + (pasta === 'raiz' && !busca ? '' : ' › ' + nomeAtual())) + '</div><button type="button" data-x="atualizar">Ir</button></div>';
    }
    function lado() {
      if (painel === 'pastas') return nav();
      const pend = data.pendencias.filter(p => admin || p.quem === 'cliente').length;
      const atual = /^\d\d$/.test(pasta) ? data.pastas.find(x => x.id === pasta) : null;
      const box = (t, body) => '<details class="xpe-panel" open><summary>' + t + '</summary><div>' + body + '</div></details>';
      const busca1 = painel === 'pesquisa' ? box('Pesquisar', '<form class="arq-busca" role="search"><label>Todo ou parte do nome:<input name="q" value="' + esc(busca) + '"></label><button>Pesquisar</button></form>') : '';
      const tarefas = '<button type="button" data-pasta="pendencias"><i class="xpe-i xpe-flagi"></i>Ver pendências' + (pend ? ' <b>' + pend + '</b>' : '') + '</button>' +
        '<button type="button" data-ficha><i class="xpe-i xpe-edit"></i>' + (admin ? 'Ver ficha cadastral' : 'Atualizar minha ficha') + '</button>' +
        '<button type="button" data-pasta="acessos"><i class="xpe-i xpe-key"></i>Contas e Integrações</button>' +
        (admin ? '' : '<button type="button" data-janela="solicitacoes"><i class="xpe-i xpe-mail"></i>Mandar mensagem à MA RY</button>');
      const locais = '<button type="button" data-pasta="raiz"><i class="xpe-i xpe-mini"></i>' + raizNome() + '</button>' +
        (admin ? '' : '<button type="button" data-janela="overview"><i class="xpe-i xpe-mini"></i>Meus Projetos</button><button type="button" data-janela="nany"><i class="xpe-i xpe-nany"></i>Nany</button>') +
        '<a href="/"><i class="xpe-i xpe-web"></i>Site da MA RY</a>';
      const total = data.pastas.reduce((n, p) => n + p.itens.length, 0);
      const det = '<strong>' + esc(nomeAtual()) + '</strong><small>' + (atual ? esc(atual.desc) + '<br>' + atual.itens.length + ' item(ns)' : pasta === 'raiz' ? data.pastas.length + ' pastas · ' + total + ' itens' : '') + '</small>';
      return '<aside class="xpe-side">' + busca1 + box('Tarefas de arquivo', tarefas) + box('Outros locais', locais) + box('Detalhes', det) + '</aside>';
    }
    box.classList.add('arq');

    async function load() {
      try { data = await api(withQ('arquivo')); } catch (e) { box.textContent = e.message; return; }
      draw();
    }
    function nav() {
      const pend = data.pendencias.filter(p => admin || p.quem === 'cliente').length;
      return `<nav class="arq-nav" aria-label="Pastas">
        <button type="button" data-pasta="raiz"><span class="arq-folder" aria-hidden="true"></span>${raizNome()}</button>
        <button type="button" data-pasta="pendencias" aria-current="${pasta === 'pendencias'}">⚑ Pendências <b>${pend || ''}</b></button>
        ${data.pastas.map(p => `<button type="button" data-pasta="${p.id}" aria-current="${pasta === p.id}"><span class="arq-folder" aria-hidden="true"></span>${p.id} · ${esc(p.nome)} <small>${p.itens.length || ''}</small></button>`).join('')}
        <button type="button" data-pasta="acessos" aria-current="${pasta === 'acessos'}">🔐 Contas e Integrações</button>
      </nav>`;
    }
    function item(i) {
      const acoes = [];
      if (i.fonte === 'documento') {
        acoes.push(i.gerado ? `<a href="/api/documentos/${esc(i.id)}/imprimir" target="_blank" rel="noopener">Abrir / salvar PDF</a>` : `<a href="/api/documentos/${esc(i.id)}/arquivo" target="_blank" rel="noopener">Abrir</a>`);
        if (i.estado === 'Aguardando assinatura' && !admin) acoes.push(`<label class="arq-upload">Enviar PDF assinado<input type="file" accept="application/pdf" data-assinar="${esc(i.id)}"></label>`);
        if (i.assinado) acoes.push(`<a href="/api/documentos/${esc(i.id)}/arquivo-assinado" target="_blank" rel="noopener">Versão assinada</a>`);
        if (i.pedeConfirmacao && !admin && i.estado !== 'Aguardando assinatura') acoes.push(`<button type="button" data-confirmar="${esc(i.id)}">Confirmar recebimento</button>`);
      }
      if (i.fonte === 'arquivo') acoes.push(i.link ? `<a href="${esc(i.link)}" target="_blank" rel="noopener noreferrer">Abrir link</a>` : `<a href="/api/file/${esc(i.projeto)}/${esc(i.id)}" target="_blank" rel="noopener">Abrir</a>`);
      if (i.fonte === 'financeiro' && i.pagar && /^https:\/\/([a-z0-9-]+\.)*asaas\.com\//.test(i.pagar)) acoes.push(`<a href="${esc(i.pagar)}" target="_blank" rel="noopener noreferrer">Pagar (Pix ou boleto)</a>`);
      if (i.fonte === 'financeiro' && i.comprovante) acoes.push(`<a href="/api/comprovante/${esc(i.id)}" target="_blank" rel="noopener">Comprovante</a>`);
      if (i.fonte === 'briefing') acoes.push(`<button type="button" data-janela="briefing">Abrir briefing</button>`);
      if (i.fonte === 'alinhamento') acoes.push(`<button type="button" data-janela="overview">Ver alinhamento</button>`);
      if (i.fonte === 'solicitacao') acoes.push(`<button type="button" data-janela="solicitacoes">Ver solicitação</button>`);
      if (i.fonte === 'ficha') acoes.push(`<button type="button" data-ficha>Ver e atualizar</button>`);
      return `<article class="arq-item${i.interno ? ' is-interno' : ''}"><span class="xpe-doc">${DOC_SVG}</span><div class="arq-item-txt"><strong>${esc(i.titulo)}</strong><small>${esc(i.estado || '')}${i.versao > 1 ? ' · v' + i.versao : ''}${i.substituido ? ' · versão anterior' : ''}${i.data ? ' · ' + when(i.data) : ''}${i.interno ? ' · interno' : ''}</small></div><div class="arq-acoes">${acoes.join('')}</div></article>`;
    }
    async function draw() {
      let main = '';
      if (busca) {
        const r = await api(withQ('arquivo/busca?q=' + encodeURIComponent(busca)));
        main = `<h3>Resultados para "${esc(busca)}"</h3>` + (r.items.map(i => `<p class="arq-onde">${esc(i.pasta)} · ${esc(i.pastaNome)}</p>` + item(i)).join('') || '<p class="arq-vazio">Nada encontrado.</p>');
      } else if (pasta === 'raiz') {
        const pend = data.pendencias.filter(p => admin || p.quem === 'cliente').length;
        main = (pend ? '<button type="button" class="xpe-aviso" data-pasta="pendencias">⚑ ' + pend + (pend === 1 ? ' coisa depende ' : ' coisas dependem ') + (admin ? 'do cliente ou da MA RY' : 'de você') + ' · ver pendências</button>' : '') +
          '<h4 class="xpe-grupo">Pastas do arquivo</h4><div class="xpe-grid">' +
          data.pastas.map(p => '<button type="button" class="xpe-ico" data-pasta="' + p.id + '" title="' + esc(p.desc) + '">' + PASTA_SVG + '<span>' + p.id + ' · ' + esc(p.nome) + (p.itens.length ? ' <small>(' + p.itens.length + ')</small>' : '') + '</span></button>').join('') +
          '<button type="button" class="xpe-ico" data-pasta="acessos"><svg viewBox="0 0 48 48" aria-hidden="true"><rect x="8" y="20" width="32" height="22" rx="3" fill="#f7c95c" stroke="#9c6b12"/><path d="M15 20v-6a9 9 0 0 1 18 0v6" fill="none" stroke="#7a7a7a" stroke-width="4"/><circle cx="24" cy="30" r="3" fill="#7a4a12"/></svg><span>Contas e Integrações</span></button></div>';
      } else if (pasta === 'pendencias') {
        const grupos = [['cliente', admin ? 'Dependem do cliente' : 'O que depende de você'], ...(admin ? [['mary', 'Dependem da MA RY']] : [])];
        main = '<h3>Pendências</h3>' + grupos.map(([k, t]) => { const it = data.pendencias.filter(p => p.quem === k); return `<h4>${t}</h4>` + (it.length ? '<ul class="arq-pend">' + it.map(p => `<li><span>${esc(p.titulo)}</span><button type="button" data-ir="${esc(p.pasta)}" data-janela="${esc(p.janela)}">Resolver</button></li>`).join('') + '</ul>' : '<p class="arq-vazio">Nada pendente aqui. 💗</p>'); }).join('');
      } else if (pasta === 'acessos') {
        main = await acessosHtml();
      } else {
        const p = data.pastas.find(x => x.id === pasta);
        main = `<h3>${p.id} · ${esc(p.nome)}</h3><p class="arq-desc">${esc(p.desc)}</p>` + (p.itens.map(item).join('') || '<p class="arq-vazio">Ainda não há nada nesta pasta.</p>');
        if (pasta === '01' && !p.itens.length) main += '<button type="button" data-ficha>Preencher ficha cadastral</button>';
      }
      box.innerHTML = chrome() + `<div class="arq-wrap xpe-body">${lado()}<section class="arq-main">${main}<p class="arq-status" role="status"></p></section></div>`;
    }
    const status = t => { const s = box.querySelector('.arq-status'); if (s) s.textContent = t; };

    async function fichaForm() {
      const { ficha } = await api(withQ('ficha'));
      const f = ficha || {};
      box.querySelector('.arq-main').innerHTML = `<h3>Ficha cadastral</h3><p class="arq-desc">Esses dados preenchem o seu contrato. Depois do contrato enviado, nome e CPF/CNPJ só mudam com a MA RY.</p>
        <form class="arq-ficha">${FICHA.map(([k, l, t]) => t === 'select' ? `<label>${l}<select name="${k}"><option value="pj" ${f.tipo !== 'pf' ? 'selected' : ''}>Empresa (CNPJ)</option><option value="pf" ${f.tipo === 'pf' ? 'selected' : ''}>Pessoa física (CPF)</option></select></label>` : `<label>${l}<input name="${k}" value="${esc(f[k] || '')}" maxlength="${k === 'endereco' ? 240 : 140}"></label>`).join('')}<button class="primary">Salvar ficha</button></form><p class="arq-status" role="status"></p>`;
    }

    async function acessosHtml() {
      const d = await api(withQ('acessos'));
      const estados = Object.entries(d.estados).filter(([k]) => admin || k !== 'conectado');
      return `<h3>Contas e Integrações</h3><p class="arq-desc">Autorize por convite ou permissão oficial (ex.: parceiro no Meta Business Suite). <strong>Nunca envie senhas</strong> por aqui nem pela Nany.</p>
        ${d.items.map(a => `<form class="arq-acesso" data-acesso="${esc(a.id)}"><strong>${esc(a.plataforma)}</strong><span class="arq-estado st-${esc(a.estado)}">${esc(d.estados[a.estado])}</span>
          <label>Usuário ou @<input name="identificador" value="${esc(a.identificador)}"></label><label>Link público<input name="link" value="${esc(a.link)}" placeholder="https://"></label><label>Finalidade<input name="finalidade" value="${esc(a.finalidade)}"></label>
          <label>Situação<select name="estado">${estados.map(([k, v]) => `<option value="${k}" ${k === a.estado ? 'selected' : ''}>${v}</option>`).join('')}${!admin && a.estado === 'conectado' ? '<option value="conectado" selected>Conectado</option>' : ''}</select></label>${a.observacao ? `<small>Obs.: ${esc(a.observacao)}</small>` : ''}<button>Salvar</button></form>`).join('') || '<p class="arq-vazio">Nenhuma conta cadastrada.</p>'}
        <form class="arq-acesso arq-novo"><strong>Adicionar conta</strong><label>Plataforma<input name="plataforma" list="arq-sugestoes" required></label><datalist id="arq-sugestoes">${d.sugestoes.map(([p]) => `<option value="${esc(p)}">`).join('')}</datalist><label>Usuário ou @<input name="identificador"></label><label>Finalidade<input name="finalidade"></label><button>Adicionar</button></form>
        ${d.sugestoes.length ? '<p class="arq-desc">Sugeridas para o seu serviço: ' + d.sugestoes.map(([p, f]) => `<b>${esc(p)}</b> (${esc(f)})`).join('; ') + '.</p>' : ''}`;
    }

    box.addEventListener('click', async e => {
      const mb = e.target.closest('[data-menu]'), x = e.target.closest('[data-x]');
      if (mb) { menuAberto = menuAberto === mb.dataset.menu ? '' : mb.dataset.menu; draw(); return; }
      const fecharMenu = !!menuAberto; menuAberto = '';
      if (x) {
        const a = x.dataset.x;
        if (a === 'voltar' && hist.length) { fwd.push(pasta); pasta = hist.pop(); busca = ''; }
        else if (a === 'avancar' && fwd.length) { hist.push(pasta); pasta = fwd.pop(); busca = ''; }
        else if (a === 'acima') { if (busca) busca = ''; else if (pasta !== 'raiz') { hist.push(pasta); pasta = 'raiz'; } }
        else if (a === 'pastas') painel = painel === 'pastas' ? 'tarefas' : 'pastas';
        else if (a === 'pesquisar') painel = painel === 'pesquisa' ? 'tarefas' : 'pesquisa';
        else if (a === 'atualizar') return load();
        else if (a === 'fechar') { draw(); return box.closest('[data-xp-window]')?.querySelector('[data-xp-close]')?.click(); }
        await draw(); if (painel === 'pesquisa' && a === 'pesquisar') box.querySelector('.arq-busca input')?.focus(); return;
      }
      const pb = e.target.closest('[data-pasta]'), ir = e.target.closest('[data-ir]'), jan = e.target.closest('[data-janela]'), conf = e.target.closest('[data-confirmar]'), fi = e.target.closest('[data-ficha]');
      try {
        if (pb) go(pb.dataset.pasta);
        else if (ir && /^\d\d$|^acessos$/.test(ir.dataset.ir) && ['arquivo', 'acessos'].includes(ir.dataset.janela)) { hist.push(pasta); fwd.length = 0; pasta = ir.dataset.ir; if (pasta === '01') { await draw(); fichaForm(); } else draw(); }
        else if (jan) { if (fecharMenu) draw(); openWindow(jan.dataset.janela); }
        else if (conf) { await api(withQ(`documentos/${conf.dataset.confirmar}/confirmar`), {}); await load(); status('Recebimento confirmado.'); }
        else if (fi) { if (pasta !== '01') { hist.push(pasta); fwd.length = 0; pasta = '01'; } await draw(); fichaForm(); }
        else if (fecharMenu) draw();
      } catch (error) { status(error.message); }
    });
    box.addEventListener('change', async e => {
      const inp = e.target.closest('[data-assinar]'); if (!inp || !inp.files[0]) return;
      if (inp.files[0].type !== 'application/pdf') { status('Envie o arquivo em PDF.'); return; }
      const fd = new FormData(); fd.set('arquivo', inp.files[0]);
      try { status('Enviando…'); await api(`documentos/${inp.dataset.assinar}/assinado`, fd); await load(); status('Contrato assinado enviado! A MA RY vai conferir e assinar também. 💗'); } catch (error) { status(error.message); }
    });
    box.addEventListener('submit', async e => {
      e.preventDefault(); const form = e.target, f = Object.fromEntries(new FormData(form));
      try {
        if (form.classList.contains('arq-busca')) { busca = String(f.q || '').trim(); draw(); return; }
        if (form.classList.contains('arq-ficha')) { await api(withQ('ficha'), f); await load(); pasta = '01'; draw(); return; }
        if (form.dataset.acesso) { await api(withQ('acessos/' + form.dataset.acesso), f); }
        else if (form.classList.contains('arq-novo')) { await api(withQ('acessos'), f); }
        pasta = 'acessos'; await load();
      } catch (error) { status(error.message); }
    });
    load();
    document.addEventListener('click', e => { if (menuAberto && !e.composedPath().includes(box)) { menuAberto = ''; draw(); } });
    return { reload: load, go };
  }
  window.MaryArquivo = { render, api, esc, when };
})();
