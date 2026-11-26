// Editor da MA RY City (só para a administradora). Carregado sob demanda pelo city.js.
(() => {
  let ctx, cat, aba = 'perguntas', filtro = { predio: '', busca: '', inativas: false, lixeira: false }, editando = null, projetoSel = '';
  const $ = s => ctx.root.querySelector(s);
  const box = () => $('#city-admin-content');
  const J = v => v === null || v === undefined ? '' : JSON.stringify(v, null, 1);
  const opsTexto = ops => (ops || []).map(o => [o.id, o.label, o.emoji || '', o.desc || '', o.group || '', o.image || ''].join(' | ').replace(/( \| )+$/, '')).join('\n');
  function opsDeTexto(t, antigas) {
    return t.split('\n').map(l => l.trim()).filter(Boolean).map(l => {
      const [id, label, emoji = '', desc = '', group = '', image = ''] = l.split('|').map(s => s.trim());
      const velha = (antigas || []).find(o => o.id === id);
      return { id, label: label || id, emoji, desc, group, image, ...(velha?.when ? { when: velha.when } : {}) };
    });
  }
  async function carregar() { cat = await ctx.api('admin' + (filtro.lixeira ? '?lixeira=1' : '')); }

  async function open(c) {
    ctx = c;
    $('#city-admin').hidden = false;
    box().innerHTML = '<p>Carregando o editor…</p>';
    await carregar();
    desenhar();
    if (!box()._ok) { box()._ok = true; box().addEventListener('click', clique); box().addEventListener('submit', enviar); box().addEventListener('change', mudou); }
  }
  function desenhar() {
    const abas = [['perguntas', 'Perguntas'], ['simular', 'Simular jornada'], ['importar', 'Importar e exportar'], ['clientes', 'Clientes e respostas'], ['mapa', 'Mapa e cenários']];
    box().innerHTML = `<div class="city-admin-heading"><span class="city-guide-portrait" data-guide="nana" aria-hidden="true"></span><h2>Administração · MA RY City</h2></div>
      <nav class="cqa-abas">${abas.map(([id, t]) => `<button type="button" class="city-pill${aba === id ? ' strong' : ''}" data-aba="${id}">${t}</button>`).join('')}</nav><div id="cqa-corpo"></div>`;
    ({ perguntas: telaPerguntas, simular: telaSimular, importar: telaImportar, clientes: telaClientes, mapa: telaMapa })[aba]();
  }
  const corpo = () => $('#cqa-corpo');
  const nomePredio = id => cat.buildings.find(b => b.id === id)?.name || id;

  // ───────── perguntas ─────────
  function telaPerguntas() {
    const qs = cat.questions.filter(q => (!filtro.predio || q.building === filtro.predio) && (filtro.inativas || q.active) && (!filtro.lixeira || q.deleted) &&
      (!filtro.busca || (q.prompt + ' ' + q.id + ' ' + q.key + ' ' + q.category).toLowerCase().includes(filtro.busca.toLowerCase())))
      .sort((a, b) => a.building.localeCompare(b.building) || a.position - b.position);
    const porPredio = Object.fromEntries(cat.buildings.map(b => [b.id, cat.questions.filter(q => q.building === b.id && q.active && !q.deleted).length]));
    const cond = q => q.condition || q.segments.length || q.depends.length || cat.questions.some(p => (p.branches || []).some(r => (r.show || []).includes(q.id)));
    corpo().innerHTML = `<p class="cq-dica">${cat.questions.filter(q => q.active && !q.deleted).length} perguntas ativas · ${cat.buildings.map(b => `${ctx.esc(b.name)}: ${porPredio[b.id]}`).join(' · ')}</p>
      <div class="cqa-filtros"><select data-f="predio"><option value="">Todos os estabelecimentos</option>${cat.buildings.map(b => `<option value="${b.id}" ${filtro.predio === b.id ? 'selected' : ''}>${ctx.esc(b.name)}</option>`).join('')}</select>
      <input type="search" data-f="busca" placeholder="Buscar pergunta, id ou chave" value="${ctx.esc(filtro.busca)}">
      <label><input type="checkbox" data-f="inativas" ${filtro.inativas ? 'checked' : ''}> Mostrar desativadas</label><label><input type="checkbox" data-f="lixeira" ${filtro.lixeira ? 'checked' : ''}> Só excluídas</label>
      <button type="button" class="city-pill strong" data-q-nova>+ Nova pergunta</button></div>
      ${editando ? formPergunta(editando) : ''}
      <table class="cqa-tabela"><thead><tr><th>Ordem</th><th>Pergunta</th><th>Tipo</th><th>Regras</th><th>Ações</th></tr></thead><tbody>
      ${qs.slice(0, 400).map(q => `<tr class="${q.active ? '' : 'cqa-inativa'}"><td>${filtro.predio ? `<button type="button" data-mv="-1" data-id="${ctx.esc(q.id)}" aria-label="Subir">↑</button><button type="button" data-mv="1" data-id="${ctx.esc(q.id)}" aria-label="Descer">↓</button>` : ''} ${q.position}</td>
        <td><strong>${ctx.esc(q.prompt)}</strong><br><small>${ctx.esc(nomePredio(q.building))} · ${ctx.esc(q.category)} · <code>${ctx.esc(q.id)}</code>${q.key !== q.id ? ` · chave <code>${ctx.esc(q.key)}</code>` : ''} · v${q.version}</small></td>
        <td>${ctx.esc(cat.tipos[q.type] || q.type)}</td>
        <td>${[q.required ? 'obrigatória' : 'opcional', 'peso ' + q.weight, cond(q) ? 'condicional' : '', q.segments.length ? 'segmento: ' + q.segments.join(', ') : '', q.sensitivity !== 'interna' ? q.sensitivity : '', q.active ? '' : 'desativada', q.deleted ? 'excluída' : ''].filter(Boolean).map(t => `<span class="cqa-tag">${ctx.esc(t)}</span>`).join(' ')}</td>
        <td class="cqa-acoes"><button type="button" data-q-edit="${ctx.esc(q.id)}">Editar</button><button type="button" data-q-acao="${q.active ? 'desativar' : 'ativar'}" data-id="${ctx.esc(q.id)}">${q.active ? 'Desativar' : 'Ativar'}</button><button type="button" data-q-acao="duplicar" data-id="${ctx.esc(q.id)}">Duplicar</button>${q.deleted ? `<button type="button" data-q-acao="restaurar" data-id="${ctx.esc(q.id)}">Restaurar</button>` : `<button type="button" data-q-acao="excluir" data-id="${ctx.esc(q.id)}">Excluir</button>`}<button type="button" data-q-versoes="${ctx.esc(q.id)}">Versões</button></td></tr>`).join('')}
      </tbody></table>${qs.length > 400 ? '<p class="cq-dica">Mostrando 400. Filtre por estabelecimento para ver o resto.</p>' : ''}<div id="cqa-versoes"></div>`;
  }
  function formPergunta(q) {
    const novo = !q.id;
    const chk = (nome, lista, sel) => lista.map(([v, t]) => `<label><input type="checkbox" name="${nome}" value="${ctx.esc(v)}" ${sel.includes(v) || sel.includes(Number(v)) ? 'checked' : ''}> ${ctx.esc(t)}</label>`).join('');
    return `<form id="cqa-form" class="cqa-form"><h3>${novo ? 'Nova pergunta' : 'Editar ' + ctx.esc(q.id) + ' · versão ' + q.version}</h3>
      <p class="cq-dica">Ao salvar, a versão anterior fica guardada e as respostas antigas continuam ligadas à versão em que foram dadas.</p>
      <div class="cqa-grid">
        <label>Identificador ${novo ? '(opcional)' : ''}<input name="id" value="${ctx.esc(q.id || '')}" ${novo ? '' : 'readonly'} placeholder="ex.: publico.hobbies"></label>
        <label>Chave semântica (o mesmo dado em vários lugares = mesma chave)<input name="key" value="${ctx.esc(q.key || '')}"></label>
        <label>Estabelecimento (mudar aqui transfere a pergunta)<select name="building">${cat.buildings.map(b => `<option value="${b.id}" ${q.building === b.id ? 'selected' : ''}>${ctx.esc(b.name)}</option>`).join('')}</select></label>
        <label>Categoria<input name="category" value="${ctx.esc(q.category || '')}"></label><label>Subcategoria<input name="subcategory" value="${ctx.esc(q.subcategory || '')}"></label>
        <label>Ordem<input name="position" type="number" min="0" value="${q.position ?? ''}"></label>
      </div>
      <label>Texto da pergunta (use {empresa.nome} para reaproveitar respostas)<input name="prompt" required maxlength="500" value="${ctx.esc(q.prompt || '')}"></label>
      <label>Fala do personagem (introdução)<input name="intro" maxlength="600" value="${ctx.esc(q.intro || '')}"></label>
      <div class="cqa-grid">
        <label>Tipo de interação<select name="type">${cat.ordemTipos.map(t => `<option value="${t}" ${q.type === t ? 'selected' : ''}>${ctx.esc(cat.tipos[t])}</option>`).join('')}</select></label>
        <label>Mínimo de seleções<input name="min" type="number" min="0" max="80" value="${q.min || 0}"></label><label>Máximo (0 = uma só nos cartões)<input name="max" type="number" min="0" max="80" value="${q.max || 0}"></label>
        <label>Peso estratégico (1 a 5)<input name="weight" type="number" min="1" max="5" value="${q.weight ?? 3}"></label>
        <label>Sensibilidade<select name="sensitivity">${Object.entries(cat.sensibilidade).map(([v, t]) => `<option value="${v}" ${q.sensitivity === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label>Natureza no dossiê<select name="nature">${Object.entries(cat.naturezas).map(([v, t]) => `<option value="${v}" ${q.nature === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      </div>
      <label>Alternativas, uma por linha: <code>id | Rótulo | emoji | descrição | grupo | imagem</code> (imagem = endereço, ex.: /galeria/… ou /assets/…)<textarea name="options" rows="6">${ctx.esc(opsTexto(q.options))}</textarea></label>
      <div class="cqa-linha"><label><input type="checkbox" name="required" ${q.required !== false ? 'checked' : ''}> Obrigatória</label><label><input type="checkbox" name="active" ${q.active !== false ? 'checked' : ''}> Ativa</label><label><input type="checkbox" name="askEvidence" ${q.askEvidence ? 'checked' : ''}> Perguntar se é fato, percepção ou dado</label></div>
      <fieldset><legend>Serviços</legend>${chk('services', cat.servicos.map((t, i) => [String(i), t]), (q.services || [0, 1, 2, 3, 4]).map(String))}</fieldset>
      <fieldset><legend>Segmentos (nenhum = todos)</legend>${chk('segments', Object.entries(cat.segmentos), q.segments || [])}</fieldset>
      <fieldset><legend>Opções especiais</legend>${chk('specials', Object.entries(cat.especiais).map(([k, v]) => [k, v.label]), q.specials || [])}</fieldset>
      <details open><summary>Condições e ramificações</summary>
        <div class="cqa-construtor"><span>Montar condição:</span><input id="cqa-c-k" placeholder="chave, ex.: empresa.momento" list="cqa-chaves"><select id="cqa-c-op"><option value="in">é um de</option><option value="nin">não é nenhum de</option><option value="hasAny">inclui algum de</option><option value="answered">foi respondida</option><option value="special">marcou especial</option><option value="gte">é maior ou igual a</option></select><input id="cqa-c-v" placeholder="valores separados por vírgula"><button type="button" data-c-add>Acrescentar</button></div>
        <datalist id="cqa-chaves">${[...new Set(cat.questions.map(x => x.key))].map(k => `<option value="${ctx.esc(k)}">`).join('')}</datalist>
        <label>Condições de exibição (JSON). Ex.: <code>{"k":"empresa.momento","in":["planejando"]}</code>, <code>{"all":[…]}</code>, <code>{"svc":["site"]}</code><textarea name="condition" rows="3">${ctx.esc(J(q.condition))}</textarea></label>
        <label>Dependências (chaves que precisam ter resposta; "Não se aplica" nelas esconde esta)<input name="depends" value="${ctx.esc((q.depends || []).join(', '))}"></label>
        <label>Ramificações (JSON): <code>[{"if":{"k":"web.blocos","has":"loja"},"show":["loja.qtd"]}]</code><textarea name="branches" rows="2">${ctx.esc(J(q.branches && q.branches.length ? q.branches : null))}</textarea></label>
        <label>Perguntas complementares (ids que aparecem logo depois desta)<input name="followups" value="${ctx.esc((q.followups || []).join(', '))}"></label>
        <label>Jornadas específicas (nomes livres, separados por vírgula)<input name="journeys" value="${ctx.esc((q.journeys || []).join(', '))}"></label>
      </details>
      <label>Orientação da Nany<textarea name="guidance" rows="2">${ctx.esc(q.guidance || '')}</textarea></label>
      <label>Exemplos (um por linha)<textarea name="examples" rows="2">${ctx.esc((q.examples || []).join('\n'))}</textarea></label>
      <label>Configuração do tipo (JSON: escala, sliders, matriz, cadastro…)<textarea name="config" rows="3">${ctx.esc(J(q.config && Object.keys(q.config).length ? q.config : null))}</textarea></label>
      <p class="cqa-linha"><button class="city-pill strong" type="submit">Salvar pergunta</button><button class="city-pill" type="button" data-q-cancel>Cancelar</button>${novo ? '' : `<label>Mover para <select data-q-mover="${ctx.esc(q.id)}"><option value="">—</option>${cat.buildings.filter(b => b.id !== q.building).map(b => `<option value="${b.id}">${ctx.esc(b.name)}</option>`).join('')}</select></label>`}</p></form>`;
  }

  // ───────── simulação ─────────
  function telaSimular() {
    corpo().innerHTML = `<form id="cqa-sim" class="cqa-form"><p>Escolha serviços e algumas respostas para ver a jornada que um cliente receberia. Nada é gravado.</p>
      <fieldset><legend>Serviços contratados</legend>${cat.servicos.map((t, i) => `<label><input type="checkbox" name="svc" value="${i}" ${i < 2 ? 'checked' : ''}> ${ctx.esc(t)}</label>`).join('')}</fieldset>
      <input type="hidden" name="mode" value="detalhado">
      <label>Respostas, uma por linha: <code>chave = valor</code> (lista: valores separados por vírgula)<textarea name="answers" rows="6">empresa.segmento = alimentacao\nempresa.momento = planejando\nconteudo.aparecer = nunca</textarea></label>
      <button class="city-pill strong" type="submit">Simular</button></form><div id="cqa-sim-res"></div>`;
  }
  // ───────── importar / exportar ─────────
  function telaImportar() {
    corpo().innerHTML = `<div class="cqa-form"><h3>Exportar banco de perguntas</h3><p class="cq-exportar"><a class="city-pill" href="/api/cidade/admin/exportar?formato=json">JSON completo</a><a class="city-pill" href="/api/cidade/admin/exportar?formato=csv">Planilha (CSV)</a></p>
      <h3>Importar perguntas</h3><p>Aceita o JSON exportado, CSV (vírgula ou ponto e vírgula) ou planilha Excel (.xlsx, primeira aba). Colunas reconhecidas: id, key, building, category, prompt, type, options, required, services, segments, condition, weight… (também em português: pergunta, estabelecimento, tipo, alternativas, obrigatoria, servicos, condicao, peso). Alternativas na planilha: <code>id=Rótulo</code> separadas por <code>|</code>.</p>
      <p>Perguntas com o mesmo id são atualizadas com nova versão; as outras são criadas. Primeiro veja a prévia; nada muda até aplicar.</p>
      <form id="cqa-import"><input type="file" name="file" accept=".json,.csv,.xlsx" required><button class="city-pill" type="submit" name="modo" value="previa">Ver prévia</button><button class="city-pill strong" type="submit" name="modo" value="aplicar">Aplicar importação</button></form><div id="cqa-import-res"></div></div>`;
  }
  // ───────── clientes ─────────
  async function telaClientes() {
    corpo().innerHTML = '<p>Carregando projetos…</p>';
    const { projects } = await ctx.api('admin/projetos');
    if (!projetoSel) projetoSel = ctx.projectId;
    corpo().innerHTML = `<table class="cqa-tabela"><thead><tr><th>Projeto</th><th>Cliente</th><th>Progresso</th><th>Situação</th><th></th></tr></thead><tbody>
      ${projects.map(p => `<tr${p.id === projetoSel ? ' class="cqa-sel"' : ''}><td>${ctx.esc(p.title)}${p.sample ? ' <span class="cqa-tag">demonstração</span>' : ''}</td><td>${ctx.esc(p.client)}</td><td>${p.progress.done}/${p.progress.total} · ${p.progress.percent}%</td>
        <td>${p.submitted ? '<span class="cqa-tag">enviado</span>' : ''}${p.pendentes ? `<span class="cqa-tag">${p.pendentes} pendência(s)</span>` : ''}${p.signals ? `<span class="cqa-tag">${p.signals} contradição(ões)</span>` : ''}${p.requests ? `<span class="cqa-tag">${p.requests} pedido(s) abertos</span>` : ''}</td>
        <td><button type="button" data-proj="${ctx.esc(p.id)}">Ver respostas</button></td></tr>`).join('')}</tbody></table><div id="cqa-proj"></div>`;
    if (projetoSel) verProjeto(projetoSel).catch(e => ctx.toast(e.message));
  }
  async function verProjeto(id) {
    projetoSel = id;
    const [s, h] = await Promise.all([ctx.api(id), ctx.api('admin/historico?projeto=' + encodeURIComponent(id))]);
    const base = '/api/cidade/' + encodeURIComponent(id) + '/dossie?formato=';
    const respondidas = s.questions.filter(q => s.answers[q.id]);
    $('#cqa-proj').innerHTML = `<h3>${ctx.esc(s.project.title)} · ${s.progress.percent}% (${s.progress.done}/${s.progress.total})</h3>
      <p class="cq-exportar"><a class="city-pill strong" href="${base}html" target="_blank" rel="noopener">Dossiê completo (imprimir/PDF)</a><a class="city-pill" href="${base}csv">CSV</a><a class="city-pill" href="${base}download">JSON</a><a class="city-pill" href="/cliente/cidade?projeto=${encodeURIComponent(id)}" target="_blank" rel="noopener">Abrir a cidade deste cliente</a></p>
      <p class="cq-exportar">${s.buildings.filter(b => s.state[b.id] !== 'nao_aplicavel').map(b => `<a class="city-pill" href="${base}html&predio=${b.id}" target="_blank" rel="noopener">${ctx.esc(b.name)}</a>`).join('')}</p>
      <div class="cqa-review">${s.buildings.filter(b => s.state[b.id] !== 'nao_aplicavel').map(b => `<div><strong>${ctx.esc(b.name)}</strong><small>${ctx.esc(s.state[b.id])} · ${s.progress.byBuilding[b.id].done}/${s.progress.byBuilding[b.id].required}</small><div><button type="button" data-validar="${b.id}" data-estado="concluido">Aprovar</button><button type="button" data-validar="${b.id}" data-estado="aguardando_informacao">Pedir complemento</button><button type="button" data-validar="${b.id}" data-estado="em_andamento">Reabrir</button></div></div>`).join('')}</div>
      <form id="cqa-complemento" class="cqa-form"><h4>Pedir complemento ao cliente</h4><div class="cqa-grid"><label>Estabelecimento<select name="building">${s.buildings.filter(b => s.state[b.id] !== 'nao_aplicavel').map(b => `<option value="${b.id}">${ctx.esc(b.name)}</option>`).join('')}</select></label>
        <label>Pergunta (opcional)<select name="questionId"><option value="">Local inteiro</option>${s.questions.map(q => `<option value="${ctx.esc(q.id)}">${ctx.esc(nomePredio(q.building))} · ${ctx.esc(q.prompt.slice(0, 70))}</option>`).join('')}</select></label></div>
        <label>Mensagem<textarea name="message" required maxlength="1000" rows="2"></textarea></label><button class="city-pill strong">Enviar pedido</button></form>
      <form id="cqa-nota" class="cqa-form"><h4>Anotar no dossiê</h4><div class="cqa-grid"><label>Tipo<select name="kind"><option value="recomendacao">Recomendação estratégica</option><option value="hipotese">Hipótese da MA RY</option></select></label><label>Estabelecimento<select name="building"><option value="">Geral</option>${s.buildings.map(b => `<option value="${b.id}">${ctx.esc(b.name)}</option>`).join('')}</select></label></div><label>Texto<textarea name="text" required maxlength="1000" rows="2"></textarea></label><button class="city-pill">Anotar</button></form>
      <details open><summary>Respostas (${respondidas.length})</summary><table class="cqa-tabela"><tbody>${respondidas.map(q => { const a = s.answers[q.id]; return `<tr><td><small>${ctx.esc(nomePredio(q.building))}</small><br>${ctx.esc(q.prompt)}</td><td>${ctx.esc(a.special ? (s.especiais[a.special]?.label || a.special) + (a.other ? ': ' + a.other : '') : typeof a.value === 'object' ? JSON.stringify(a.value) : a.value)}${a.evidence ? `<br><span class="cqa-tag">${ctx.esc(s.evidencias[a.evidence] || a.evidence)}</span>` : ''}</td><td>${a.evidence === 'comprovado' ? '' : `<button type="button" data-comprovar="${ctx.esc(q.id)}">Marcar comprovado</button>`}</td></tr>`; }).join('')}</tbody></table></details>
      <details><summary>Histórico de alterações (${h.history.length})</summary><ul>${h.history.map(x => `<li>${ctx.esc(new Date(x.answered_at).toLocaleString('pt-BR'))} · <strong>${ctx.esc(x.actor_name || x.actor_email || x.source)}</strong> (${ctx.esc(x.actor_role === 'admin' ? 'MA RY' : 'cliente')}) · ${ctx.esc(x.prompt)}: ${ctx.esc(x.validation_state === 'removida' ? 'resposta apagada' : x.answer)} · versão ${x.question_version}</li>`).join('')}</ul></details>`;
  }
  // ───────── mapa ─────────
  function telaMapa() {
    const st = ctx.getState();
    corpo().innerHTML = `<div class="city-admin-grid"><section><h3>Mapa e cenários</h3><button class="city-pill" data-editmap>${ctx.isEditMap() ? 'Encerrar posicionamento' : 'Posicionar áreas no mapa'}</button>
      <label>Estabelecimento<select id="city-admin-building">${st.buildings.map(b => `<option value="${b.id}">${ctx.esc(b.name)}</option>`).join('')}</select></label>
      <label>Nome<input id="city-admin-name" maxlength="100"></label><label>Categoria<input id="city-admin-subtitle" maxlength="120"></label><label>Atendente<input id="city-admin-guide" maxlength="100"></label>
      <div class="city-admin-grid"><label>Largura (%)<input id="city-admin-width" type="number" min="3" max="100" step=".1"></label><label>Altura (%)<input id="city-admin-height" type="number" min="3" max="100" step=".1"></label></div>
      <fieldset id="city-building-services"><legend>Serviços deste local</legend>${cat.servicos.map((name, i) => `<label><input type="checkbox" value="${i}"> ${ctx.esc(name)}</label>`).join('')}</fieldset>
      <label>Trajeto do personagem, um ponto x,y por linha<textarea id="city-admin-route" rows="5"></textarea></label>
      <button class="city-pill" data-savearea>Salvar área</button></section>
      <section><form id="city-art-upload"><h3>Imagens</h3><label>Substituir imagem<select name="target"><option value="map">Mapa completo</option>${st.buildings.map(b => `<option value="${b.id}">Interior: ${ctx.esc(b.name)}</option>`).join('')}</select></label><input name="file" type="file" accept="image/png,image/jpeg,image/webp" required><button class="city-pill" type="submit">Enviar arte</button></form>
      <details><summary>Criar estabelecimento</summary><form id="city-new-building"><label>ID único<input name="id" required pattern="[a-z0-9-]{3,60}" placeholder="ex.: biblioteca"></label><label>Nome<input name="name" required></label><label>Categoria<input name="subtitle" required></label><label>Atendente<input name="guide" required></label><div class="city-admin-grid"><label>X<input name="x" type="number" value="45" min="0" max="97"></label><label>Y<input name="y" type="number" value="45" min="0" max="97"></label><label>Largura<input name="w" type="number" value="10" min="3" max="100"></label><label>Altura<input name="h" type="number" value="10" min="3" max="100"></label></div><fieldset><legend>Serviços</legend>${cat.servicos.map((name, i) => `<label><input type="checkbox" name="services" value="${i}" checked> ${ctx.esc(name)}</label>`).join('')}</fieldset><button class="city-pill" type="submit">Criar local</button></form></details></section></div>`;
    syncArea();
  }
  function syncArea() {
    const sel = $('#city-admin-building'); if (!sel) return;
    const b = ctx.getState().buildings.find(v => v.id === sel.value);
    $('#city-admin-width').value = b.w; $('#city-admin-height').value = b.h; $('#city-admin-name').value = b.name; $('#city-admin-subtitle').value = b.subtitle; $('#city-admin-guide').value = b.guide;
    $('#city-admin-route').value = (b.route || []).map(p => p.join(',')).join('\n');
    ctx.root.querySelectorAll('#city-building-services input').forEach(el => el.checked = b.services.includes(Number(el.value)));
  }

  // ───────── eventos ─────────
  async function clique(e) {
    const t = e.target.closest('button'); if (!t) return;
    try {
      if (t.dataset.aba) { aba = t.dataset.aba; editando = null; desenhar(); return; }
      if (t.matches('[data-q-nova]')) { editando = { building: filtro.predio || 'prefeitura', type: 'cards', required: true, active: true, weight: 3, services: [0, 1, 2, 3, 4], specials: ['outro', 'nao_sei', 'orientacao'], segments: [], options: [] }; telaPerguntas(); $('#cqa-form')?.scrollIntoView({ block: 'start' }); return; }
      if (t.dataset.qEdit) { editando = cat.questions.find(q => q.id === t.dataset.qEdit); telaPerguntas(); $('#cqa-form')?.scrollIntoView({ block: 'start' }); return; }
      if (t.matches('[data-q-cancel]')) { editando = null; telaPerguntas(); return; }
      if (t.dataset.qAcao) {
        if (t.dataset.qAcao === 'excluir' && !confirmarInline(t, 'Excluir? A pergunta vai para a lixeira e as respostas antigas ficam guardadas.')) return;
        await ctx.api('admin/pergunta-acao', { id: t.dataset.id, action: t.dataset.qAcao }); await carregar(); telaPerguntas(); ctx.toast('Feito.'); ctx.reload().catch(() => {}); return;
      }
      if (t.dataset.qVersoes) {
        const v = await ctx.api('admin/versoes?pergunta=' + encodeURIComponent(t.dataset.qVersoes));
        $('#cqa-versoes').innerHTML = `<div class="cqa-form"><h3>Versões de ${ctx.esc(t.dataset.qVersoes)}</h3><p>Respostas por versão: ${v.answersByVersion.map(x => `v${x.version}: ${x.n}`).join(' · ') || 'nenhuma'}</p><ul>${v.versions.map(x => `<li>v${x.version} · ${ctx.esc(new Date(x.changedAt).toLocaleString('pt-BR'))} · ${ctx.esc(x.by)} · “${ctx.esc(x.snapshot?.prompt || '')}”</li>`).join('') || '<li>Ainda não foi editada.</li>'}</ul></div>`;
        $('#cqa-versoes').scrollIntoView({ block: 'start' }); return;
      }
      if (t.dataset.mv) {
        const lista = cat.questions.filter(q => q.building === filtro.predio).sort((a, b) => a.position - b.position).map(q => q.id);
        const i = lista.indexOf(t.dataset.id), j = i + Number(t.dataset.mv); if (j < 0 || j >= lista.length) return;
        [lista[i], lista[j]] = [lista[j], lista[i]];
        await ctx.api('admin/reordenar', { building: filtro.predio, ids: lista }); await carregar(); telaPerguntas(); return;
      }
      if (t.matches('[data-c-add]')) {
        const k = $('#cqa-c-k').value.trim(), op = $('#cqa-c-op').value, v = $('#cqa-c-v').value.split(',').map(s => s.trim()).filter(Boolean);
        if (!k) return ctx.toast('Escolha a chave.');
        const nova = op === 'answered' ? { k, answered: true } : op === 'gte' ? { k, gte: Number(v[0] || 0) } : op === 'special' ? { k, special: v } : { k, [op]: v };
        const area = $('#cqa-form [name=condition]'); let atual = null; try { atual = area.value.trim() ? JSON.parse(area.value) : null; } catch { return ctx.toast('A condição atual não é JSON válido.'); }
        area.value = JSON.stringify(atual ? (atual.all ? { all: [...atual.all, nova] } : { all: [atual, nova] }) : nova); return;
      }
      if (t.dataset.proj) { await verProjeto(t.dataset.proj); return; }
      if (t.dataset.validar) { await ctx.api('admin/validar', { projectId: projetoSel, building: t.dataset.validar, state: t.dataset.estado }); await verProjeto(projetoSel); ctx.toast('Estado atualizado.'); return; }
      if (t.dataset.comprovar) { await ctx.api('admin/evidencia', { projectId: projetoSel, questionId: t.dataset.comprovar, evidence: 'comprovado' }); await verProjeto(projetoSel); ctx.toast('Marcado como comprovado.'); return; }
      if (t.matches('[data-editmap]')) { ctx.setEditMap(!ctx.isEditMap()); return; }
      if (t.matches('[data-savearea]')) {
        const b = ctx.getState().buildings.find(v => v.id === $('#city-admin-building').value);
        const route = $('#city-admin-route').value.split('\n').map(l => l.split(',').map(v => Number(v.trim()))).filter(p => p.length === 2 && p.every(Number.isFinite));
        await ctx.api('admin/predio', { id: b.id, name: $('#city-admin-name').value, subtitle: $('#city-admin-subtitle').value, guide: $('#city-admin-guide').value, services: [...ctx.root.querySelectorAll('#city-building-services input:checked')].map(el => Number(el.value)), x: b.x, y: b.y, w: Number($('#city-admin-width').value), h: Number($('#city-admin-height').value), entrance: b.entrance, route });
        await ctx.reload(true); aba = 'mapa'; desenhar(); ctx.toast('Estabelecimento e trajeto salvos.'); return;
      }
    } catch (err) { ctx.toast(err.message); }
  }
  function confirmarInline(botao, texto) {
    if (botao.dataset.confirmado) return true;
    botao.dataset.confirmado = '1'; botao.textContent = 'Confirmar exclusão'; botao.title = texto; ctx.toast(texto + ' Clique de novo para confirmar.');
    return false;
  }
  async function mudou(e) {
    const f = e.target.dataset.f;
    if (f) { filtro[f] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; if (f === 'lixeira') await carregar(); telaPerguntas(); return; }
    if (e.target.dataset.qMover && e.target.value) {
      try { await ctx.api('admin/pergunta-acao', { id: e.target.dataset.qMover, action: 'mover', building: e.target.value }); editando = null; await carregar(); telaPerguntas(); ctx.toast('Pergunta transferida.'); } catch (err) { ctx.toast(err.message); }
      return;
    }
    if (e.target.id === 'city-admin-building') syncArea();
  }
  async function enviar(e) {
    e.preventDefault();
    const form = e.target, formId = form.getAttribute('id');
    try {
      if (formId === 'cqa-form') {
        const d = new FormData(form);
        const lista = n => String(d.get(n) || '').split(/[,\n]/).map(s => s.trim()).filter(Boolean);
        const jsonCampo = n => { const v = String(d.get(n) || '').trim(); if (!v) return null; try { return JSON.parse(v); } catch { throw Error(`O campo "${n}" precisa ser JSON válido.`); } };
        const body = { id: d.get('id') || undefined, key: d.get('key'), building: d.get('building'), category: d.get('category'), subcategory: d.get('subcategory'), position: d.get('position'),
          prompt: d.get('prompt'), intro: d.get('intro'), type: d.get('type'), min: d.get('min'), max: d.get('max'), weight: d.get('weight'), sensitivity: d.get('sensitivity'), nature: d.get('nature'),
          options: opsDeTexto(String(d.get('options') || ''), editando?.options), required: d.has('required'), active: d.has('active'), askEvidence: d.has('askEvidence'),
          services: d.getAll('services').map(Number), segments: d.getAll('segments'), specials: d.getAll('specials'),
          condition: jsonCampo('condition'), branches: jsonCampo('branches') || [], config: jsonCampo('config') || {},
          depends: lista('depends'), followups: lista('followups'), journeys: lista('journeys'), guidance: d.get('guidance'), examples: String(d.get('examples') || '').split('\n').map(s => s.trim()).filter(Boolean) };
        const r = await ctx.api('admin/pergunta', body);
        editando = null; await carregar(); telaPerguntas(); ctx.toast(`Pergunta salva (versão ${r.version}).`); ctx.reload().catch(() => {}); return;
      }
      if (formId === 'cqa-sim') {
        const d = new FormData(form), answers = {};
        for (const l of String(d.get('answers')).split('\n')) { const [k, ...v] = l.split('='); if (!k?.trim() || !v.length) continue; const val = v.join('=').trim(); answers[k.trim()] = val.includes(',') ? val.split(',').map(s => s.trim()) : val; }
        const r = await ctx.api('admin/simular', { services: d.getAll('svc').map(Number), mode: d.get('mode'), answers });
        $('#cqa-sim-res').innerHTML = `<p><strong>${r.inMode}</strong> perguntas na jornada (${r.total} aplicáveis) · cerca de ${r.minutes} min · segmento: ${ctx.esc(r.segmento || 'não informado')}</p>${r.buildings.map(b => `<details><summary>${ctx.esc(b.name)} · ${b.questions.filter(q => q.inMode).length}/${b.questions.length}</summary><ol>${b.questions.map(q => `<li class="${q.inMode ? '' : 'cqa-inativa'}">${ctx.esc(q.prompt)} <small>${ctx.esc(cat.tipos[q.type] || q.type)}${q.conditional ? ' · condicional' : ''}</small></li>`).join('')}</ol></details>`).join('')}`;
        return;
      }
      if (formId === 'cqa-import') {
        const fd = new FormData(form); fd.set('aplicar', e.submitter?.value === 'aplicar' ? '1' : '0');
        const resp = await fetch('/api/cidade/admin/importar', { method: 'POST', body: fd }); const r = await resp.json();
        if (!resp.ok) throw Error(r.error || 'Falha na importação.');
        $('#cqa-import-res').innerHTML = `<p>${r.aplicado ? 'Importação aplicada' : 'Prévia'} (${ctx.esc(r.formato)}): ${r.novas} nova(s), ${r.atualizadas} atualizada(s), ${r.iguais} sem mudança.</p>${r.erros.length ? `<ul>${r.erros.map(x => `<li>${ctx.esc(x)}</li>`).join('')}</ul>` : ''}`;
        if (r.aplicado) { await carregar(); ctx.reload().catch(() => {}); }
        return;
      }
      if (formId === 'cqa-complemento') { const d = Object.fromEntries(new FormData(form)); await ctx.api('admin/complemento', { projectId: projetoSel, ...d }); form.reset(); await verProjeto(projetoSel); ctx.toast('Pedido enviado. O cliente recebe uma notificação.'); return; }
      if (formId === 'cqa-nota') { const d = Object.fromEntries(new FormData(form)); await ctx.api('admin/nota', { projectId: projetoSel, ...d }); form.reset(); ctx.toast('Anotado no dossiê.'); return; }
      if (formId === 'city-art-upload') {
        const resp = await fetch('/api/cidade/admin/arte', { method: 'POST', body: new FormData(form) }); const r = await resp.json();
        if (!resp.ok) throw Error(r.error || 'Falha no envio.'); await ctx.reload(true); aba = 'mapa'; desenhar(); ctx.toast('Arte substituída.'); return;
      }
      if (formId === 'city-new-building') {
        const d = new FormData(form), x = Number(d.get('x')), y = Number(d.get('y')), w = Number(d.get('w')), h = Number(d.get('h'));
        await ctx.api('admin/novo-predio', { id: d.get('id'), name: d.get('name'), subtitle: d.get('subtitle'), guide: d.get('guide'), services: d.getAll('services').map(Number), x, y, w, h, entrance: [x + w / 2, y + h], route: [] });
        await ctx.reload(true); aba = 'mapa'; desenhar(); ctx.toast('Estabelecimento criado.'); return;
      }
    } catch (err) { ctx.toast(err.message); }
  }
  window.MaryCityAdmin = { open };
})();
