// Central Jurídica (MA RY) e Documentos e Autorizações (cliente).
(function juridicoApp() {
  if (window.MaryJuridico) return;
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const quando = iso => iso ? new Date(iso.length === 10 ? iso + 'T12:00:00Z' : iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', ...(iso.length === 10 ? {} : { timeStyle: 'short' }) }) : '';
  async function api(p, body) {
    const opt = body === undefined ? { cache: 'no-store' } : body instanceof FormData ? { method: 'POST', body } : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
    const r = await fetch('/api/juridico/' + p, opt); const d = await r.json().catch(() => ({})); if (!r.ok) throw Error(d.error || 'Não foi possível concluir.'); return d;
  }
  const CAT = { principal: 'Contrato principal', complementar: 'Complementar', termo: 'Termo', politica: 'Política' };
  const DECL = { ciencia: 'Ciência', concordancia: 'Concordância', autorizacao: 'Autorização', solicitacao: 'Solicitação' };
  const PORT = { autoriza: 'Autoriza', nao_autoriza: 'Não autoriza', retirou: 'Retirou', sem_resposta: 'Sem resposta', nao_enviado: 'Termo não enviado' };
  const selo = (estado, nome) => `<span class="jur-selo-estado is-${esc(estado)}">${esc(nome || estado)}</span>`;

  // Caixas da própria janela: alguns navegadores (inclusive o do app) bloqueiam prompt, confirm e alert.
  function caixa(ref, { titulo, texto = '', campo = false, rotulo = '', obrigatorio = false, ok = 'OK', cancelar = 'Cancelar' }) {
    return new Promise(resolve => {
      const host = ref?.closest?.('.os-win') || document.body;
      const fundo = document.createElement('div'); fundo.className = 'jur jur-modal';
      fundo.innerHTML = `<form class="jur-modal-caixa" role="dialog" aria-modal="true" aria-label="${esc(titulo)}"><strong>${esc(titulo)}</strong>${texto ? `<p>${esc(texto)}</p>` : ''}${campo ? `<label>${esc(rotulo)}<textarea rows="3" ${obrigatorio ? 'required minlength="3"' : ''}></textarea></label>` : ''}<div class="jur-acoes">${cancelar ? `<button type="button" class="jur-btn-sec" data-nao>${esc(cancelar)}</button>` : ''}<button class="os-btn">${esc(ok)}</button></div></form>`;
      host.append(fundo);
      const f = fundo.querySelector('form'), t = f.querySelector('textarea');
      const fim = v => { fundo.remove(); resolve(v); };
      f.onsubmit = e => { e.preventDefault(); e.stopPropagation(); fim(campo ? t.value.trim() : true); };
      f.querySelector('[data-nao]')?.addEventListener('click', e => { e.stopPropagation(); fim(null); });
      fundo.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); fim(null); } });
      fundo.addEventListener('click', e => e.stopPropagation());
      (t || f.querySelector('.os-btn')).focus();
    });
  }
  const avisar = (ref, texto) => caixa(ref, { titulo: 'Central Jurídica', texto, cancelar: '' });
  const confirmar = (ref, texto, ok = 'Confirmar') => caixa(ref, { titulo: 'Confirme', texto, ok, cancelar: 'Voltar' });
  const perguntar = (ref, titulo, rotulo, obrigatorio) => caixa(ref, { titulo, campo: true, rotulo, obrigatorio, ok: 'Registrar' });
  const msg = (box, texto, erro) => { const m = box.querySelector('.jur-msg'); if (m) { m.textContent = texto; m.classList.toggle('is-erro', Boolean(erro)); } };

  // =================== MA RY: Central Jurídica ===================
  function central(w) {
    const box = w.corpo; box.classList.add('jur');
    let previaSel = { modelo: '', cliente: '', classes: false };
    let aba = 'biblioteca', modeloAberto = null, filtroCat = '', filtroEst = '', gerarPara = { cliente: '', modelo: '' };
    const ABAS = [['biblioteca', '📚 Biblioteca de modelos'], ['previa', '👁️ Pré-visualização'], ['gerar', '✍️ Gerar documento'], ['documentos', '📂 Documentos'], ['aceites', '🧾 Registro de aceites'], ['divulgacao', '📣 Portfólio e divulgação'], ['config', '⚙️ Configurações']];
    function moldura() {
      box.innerHTML = `<nav class="jur-abas" role="tablist">${ABAS.map(([k, l]) => `<button type="button" role="tab" data-aba="${k}" aria-selected="${aba === k}">${l}</button>`).join('')}</nav><div class="jur-corpo"></div>`;
      return box.querySelector('.jur-corpo');
    }
    async function draw() {
      const c = moldura(); c.innerHTML = '<p class="os-carregando">Carregando…</p>';
      try { await ({ biblioteca, previa, gerar, documentos, aceites, divulgacao, config })[aba](c); } catch (e) { c.innerHTML = `<p class="os-erro">${esc(e.message)}</p>`; }
    }
    box.addEventListener('click', e => { const t = e.target.closest('.jur-abas [data-aba]'); if (t) { aba = t.dataset.aba; modeloAberto = null; draw(); } });

    // ----- Biblioteca -----
    async function biblioteca(c) {
      if (modeloAberto) return modelo(c, modeloAberto);
      const d = await api('modelos');
      const itens = d.items.filter(m => (!filtroCat || m.categoria === filtroCat) && (!filtroEst || m.estado === filtroEst));
      const conta = est => d.items.filter(m => m.estado === est).length;
      c.innerHTML = `<p class="jur-aviso">Todas as minutas nasceram <b>Em revisão jurídica</b>. Só modelo <b>Aprovado para uso</b> pode ser enviado a cliente. Fluxo: Rascunho → Em revisão jurídica → Aprovado para uso → Arquivado.</p>
        <div class="jur-filtros"><label>Categoria <select data-f="cat"><option value="">Todas</option>${Object.entries(CAT).map(([k, v]) => `<option value="${k}" ${filtroCat === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        <label>Estado <select data-f="est"><option value="">Todos</option>${Object.entries(d.estados).map(([k, v]) => `<option value="${k}" ${filtroEst === k ? 'selected' : ''}>${v} (${conta(k)})</option>`).join('')}</select></label>
        <button type="button" class="jur-btn-sec" data-sinc>Procurar minutas novas na pasta</button></div>
        <table class="jur-tabela"><thead><tr><th>Modelo</th><th>Categoria</th><th>Assinatura</th><th>Versão</th><th>Estado</th><th>Docs</th></tr></thead><tbody>
        ${itens.map(m => `<tr><td><button type="button" class="jur-link" data-modelo="${esc(m.id)}">${esc(m.nome)}</button> <button type="button" class="jur-btn-mini" data-previa-modelo="${esc(m.id)}" title="Ver como fica o documento">👁️ Pré-visualizar</button><small>${esc(m.descricao)}</small></td><td>${CAT[m.categoria] || esc(m.categoria)}</td><td>${m.tipo === 'A' ? 'A · assinatura eletrônica' : 'B · aceite (' + (DECL[m.declaracao] || '') + ')'}</td><td>${esc(m.versao_atual)}</td><td>${selo(m.estado, d.estados[m.estado])}</td><td>${m.documentos}</td></tr>`).join('')}</tbody></table>`;
      c.querySelector('[data-f="cat"]').onchange = e => { filtroCat = e.target.value; draw(); };
      c.querySelector('[data-f="est"]').onchange = e => { filtroEst = e.target.value; draw(); };
      c.querySelector('[data-sinc]').onclick = async () => { const r = await api('sincronizar', {}); await avisar(box, r.novos ? r.novos + ' minuta(s) nova(s) entraram como "Em revisão jurídica".' : 'Nenhuma minuta nova na pasta.'); draw(); };
      c.onclick = e => { const pv = e.target.closest('[data-previa-modelo]'); if (pv) { previaSel.modelo = pv.dataset.previaModelo; aba = 'previa'; draw(); return; } const b = e.target.closest('[data-modelo]'); if (b) { modeloAberto = b.dataset.modelo; draw(); } };
    }
    async function modelo(c, id) {
      const d = await api('modelos/' + id), m = d.modelo, meta = d.meta;
      const NOME_EST = d.estados;
      c.innerHTML = `<button type="button" class="jur-btn-sec" data-voltar>← Voltar à biblioteca</button> <button type="button" class="os-btn" data-ir-previa>👁️ Pré-visualizar documento</button>
        <header class="jur-cab"><div><h3>${esc(m.nome)}</h3><p>${esc(m.descricao)}</p><p><b>${CAT[m.categoria] || m.categoria}</b> · ${m.tipo === 'A' ? 'Tipo A: assinatura eletrônica' : 'Tipo B: aceite por caixa (' + (DECL[m.declaracao] || '') + ')'} · versão ${esc(m.versao_atual)} · ${selo(m.estado, NOME_EST[m.estado])}</p></div>
        <div class="jur-acoes">${(d.transicoes || []).map(t => `<button type="button" class="${t === 'aprovado' ? 'os-btn' : 'jur-btn-sec'}" data-estado="${t}">${t === 'aprovado' ? 'Aprovar para uso' : 'Mover para: ' + esc(NOME_EST[t])}</button>`).join('')}</div></header>
        <div class="jur-grade">
          <section><h4>Cláusulas</h4><ul class="jur-lista">${Object.entries(d.classes).map(([k, n]) => `<li><span class="jur-classe is-${k}">${{ necessaria: 'Legalmente necessária', recomendada: 'Comercialmente recomendada', opcional: 'Opcional' }[k]}</span> ${n}</li>`).join('')}</ul>
            ${d.opcionais.length ? `<p><b>Opcionais (podem ser retiradas na geração):</b> ${d.opcionais.map(o => esc(o.titulo)).join('; ')}</p>` : ''}
            ${meta.anexos?.length ? `<p><b>Anexos e termos relacionados:</b> ${meta.anexos.map(esc).join(', ')}</p>` : ''}
            ${meta.revisao_humana?.length ? `<h4>Precisa de revisão jurídica humana</h4><ul class="jur-lista">${meta.revisao_humana.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</section>
          <section><h4>Campos dinâmicos (${d.campos.length})</h4><ul class="jur-lista jur-campos">${d.campos.map(f => `<li><code>${esc(f.chave)}</code> ${esc(f.rotulo)} <small>${esc(f.origem)}${f.padrao != null ? ' · padrão: ' + esc(f.padrao) : ''}</small></li>`).join('')}</ul></section>
        </div>
        <details><summary>Ver texto integral da versão ${esc(m.versao_atual)}</summary><div class="jur-texto jur-classes">${d.html}</div></details>
        <details><summary>Nova versão (volta para "Em revisão jurídica")</summary><form class="jur-form" data-nova><label class="jur-largo">Nota da versão<input name="nota" maxlength="800" placeholder="O que mudou e por quê"></label>
          <label class="jur-check"><input type="checkbox" name="material" checked> Mudança material: quem já aceitou precisa aceitar de novo</label>
          <div class="jur-largo"><button type="button" class="jur-btn-sec" data-arquivo>Importar do arquivo contratos/biblioteca/${esc(m.slug)}.md</button></div>
          <label class="jur-largo">Ou cole o texto completo (formato da biblioteca)<textarea name="fonte" rows="10">${esc(d.fonte)}</textarea></label>
          <div class="jur-largo"><button class="os-btn">Salvar como nova versão</button> <span class="jur-msg" role="status"></span></div></form></details>
        ${m.tipo === 'B' ? '<details data-reaceite-box><summary>Pedir novo aceite (mudança material)</summary><div class="jur-reaceite">Carregando…</div></details>' : ''}
        <details><summary>Dados do modelo</summary><form class="jur-form" data-editar><label>Nome<input name="nome" value="${esc(m.nome)}"></label><label>Categoria<select name="categoria">${Object.entries(CAT).map(([k, v]) => `<option value="${k}" ${m.categoria === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label><label class="jur-largo">Descrição<textarea name="descricao" rows="2">${esc(m.descricao)}</textarea></label><div class="jur-largo"><button class="os-btn">Salvar</button></div></form></details>
        <h4>Versões</h4><ul class="jur-lista">${d.versoes.map(v => `<li><b>${esc(v.versao)}</b> · ${quando(v.criado)} · ${v.material ? 'material' : 'não material'} · ${esc(v.nota)} <small>SHA-256 ${esc(v.hash.slice(0, 16))}…</small></li>`).join('')}</ul>
        <h4>Histórico</h4><ul class="jur-lista">${d.historico.map(h => `<li>${quando(h.em)} · <b>${esc(h.evento)}</b>${h.de || h.para ? ` · ${esc(NOME_EST[h.de] || h.de || '—')} → ${esc(NOME_EST[h.para] || h.para || '—')}` : ''} · v${esc(h.versao || '')} ${h.email ? '· ' + esc(h.email) : ''}<br><small>${esc(h.nota)}</small></li>`).join('')}</ul>`;
      c.querySelector('[data-voltar]').onclick = () => { modeloAberto = null; draw(); };
      c.querySelector('[data-ir-previa]').onclick = () => { previaSel.modelo = id; modeloAberto = null; aba = 'previa'; draw(); };
      c.querySelectorAll('[data-estado]').forEach(b => b.onclick = async () => {
        const para = b.dataset.estado;
        const nota = await (para === 'aprovado' ? perguntar(box, 'Aprovar para uso', 'Observação da aprovação (ex.: revisado e aprovado pela fundadora)', true) : perguntar(box, 'Mudar para: ' + (NOME_EST[para] || para), 'Observação (opcional)', false));
        if (nota === null) return;
        try { await api(`modelos/${id}/estado`, { estado: para, nota }); draw(); } catch (e) { await avisar(box, e.message); }
      });
      const fn = c.querySelector('[data-nova]');
      fn.onsubmit = async e => { e.preventDefault(); try { const r = await api(`modelos/${id}/versao`, { fonte: fn.fonte.value, nota: fn.nota.value, material: fn.material.checked }); await avisar(box, 'Versão ' + r.versao + ' criada. O modelo voltou para "Em revisão jurídica".'); draw(); } catch (err) { msg(fn, err.message, true); } };
      fn.querySelector('[data-arquivo]').onclick = async () => { try { const r = await api(`modelos/${id}/versao`, { do_arquivo: true, nota: fn.nota.value || 'Importado do arquivo da biblioteca', material: fn.material.checked }); await avisar(box, 'Versão ' + r.versao + ' criada.'); draw(); } catch (err) { msg(fn, err.message, true); } };
      const fe = c.querySelector('[data-editar]');
      fe.onsubmit = async e => { e.preventDefault(); await api(`modelos/${id}/editar`, Object.fromEntries(new FormData(fe))); draw(); };
      const rb = c.querySelector('[data-reaceite-box]');
      if (rb) rb.addEventListener('toggle', async () => {
        if (!rb.open) return; const alvo = rb.querySelector('.jur-reaceite');
        try {
          const r = await api(`modelos/${id}/reaceite`);
          alvo.innerHTML = r.items.length ? `<p>${r.items.length} cliente(s) aceitaram versão anterior desta mudança material:</p><ul class="jur-lista">${r.items.map(i => `<li>${esc(i.email)} · versão ${esc(i.versao)}</li>`).join('')}</ul><button type="button" class="os-btn" data-ir>Gerar e enviar a versão atual para novo aceite</button><p class="jur-msg"></p>` : '<p>Ninguém precisa de novo aceite agora.</p>';
          alvo.querySelector('[data-ir]')?.addEventListener('click', async () => { try { const x = await api(`modelos/${id}/reaceite`, {}); msg(alvo, `${x.items.length} documento(s) gerado(s). ${x.items.filter(i => i.estado !== 'aguardando_aceite').length} ficaram como rascunho por campos pendentes.`); } catch (err) { msg(alvo, err.message, true); } });
        } catch (err) { alvo.textContent = err.message; }
      });
    }


    // ----- Pré-visualização -----
    async function previa(c) {
      const [mods, cls] = await Promise.all([api('modelos'), fetch('/api/clientes').then(r => r.json())]);
      if (!previaSel.modelo && mods.items[0]) previaSel.modelo = mods.items[0].id;
      c.innerHTML = `<p class="jur-aviso">Veja qualquer modelo do jeito que ele fica no papel. <b>Sem cliente</b>, os campos aparecem em amarelo. <b>Com cliente</b>, entram os dados da ficha dele e os Dados da MA RY; valores, datas e quantidades só entram quando você gera o documento.</p>
        <div class="jur-filtros jur-previa-barra"><label>Modelo<select data-p="modelo">${['principal', 'complementar', 'termo', 'politica'].map(cat => `<optgroup label="${CAT[cat]}">${mods.items.filter(m => m.categoria === cat).map(m => `<option value="${esc(m.id)}" ${previaSel.modelo === m.id ? 'selected' : ''}>${esc(m.nome)}</option>`).join('')}</optgroup>`).join('')}</select></label>
        <label>Preencher com o cliente<select data-p="cliente"><option value="">Sem cliente (campos em amarelo)</option>${(cls.items || []).map(x => `<option value="${esc(x.id)}" ${previaSel.cliente === x.id ? 'selected' : ''}>${esc(x.nome || x.email)}</option>`).join('')}</select></label>
        <label class="jur-check"><input type="checkbox" data-p="classes" ${previaSel.classes ? 'checked' : ''}> Mostrar o tipo de cada cláusula</label>
        <a class="os-btn jur-btn-link" data-pagina target="_blank" rel="noopener">Abrir em página inteira / salvar PDF</a></div>
        <div class="jur-previa-info"></div><div class="jur-texto jur-folha" tabindex="0" aria-label="Pré-visualização do documento"><p>Carregando…</p></div>`;
      const folha = c.querySelector('.jur-folha'), info = c.querySelector('.jur-previa-info'), link = c.querySelector('[data-pagina]');
      async function mostrar() {
        if (!previaSel.modelo) { folha.innerHTML = '<p>Escolha um modelo.</p>'; return; }
        const q = previaSel.cliente ? '&cliente=' + encodeURIComponent(previaSel.cliente) : '';
        try {
          const r = await api(`modelos/${previaSel.modelo}/previa?formato=json${q}`);
          info.innerHTML = `<p class="${r.pendentes.length ? 'jur-alerta' : 'jur-ok'}"><b>${esc(r.modelo.nome)}</b> · versão ${esc(r.modelo.versao)} · ${selo(r.modelo.estado, r.modelo.estadoNome)} · ${r.modelo.tipo === 'A' ? 'assinatura das duas partes' : 'aceite do cliente por caixa'} · ${r.pendentes.length ? r.pendentes.length + ' campo(s) sem dado (em amarelo)' : 'todos os campos preenchidos'}</p>`;
          folha.innerHTML = r.html; folha.classList.toggle('jur-classes', previaSel.classes); folha.scrollTop = 0;
          link.href = `/api/juridico/modelos/${encodeURIComponent(previaSel.modelo)}/previa?x=1${q}${previaSel.classes ? '&classes=1' : ''}`;
        } catch (e) { folha.innerHTML = `<p class="os-erro">${esc(e.message)}</p>`; }
      }
      c.querySelector('[data-p="modelo"]').onchange = e => { previaSel.modelo = e.target.value; mostrar(); };
      c.querySelector('[data-p="cliente"]').onchange = e => { previaSel.cliente = e.target.value; mostrar(); };
      c.querySelector('[data-p="classes"]').onchange = e => { previaSel.classes = e.target.checked; mostrar(); };
      mostrar();
    }

    // ----- Gerar documento -----
    async function gerar(c) {
      const [mods, cls] = await Promise.all([api('modelos'), fetch('/api/clientes').then(r => r.json())]);
      const modelos = mods.items.filter(m => m.estado !== 'arquivado');
      c.innerHTML = `<p class="jur-aviso">Os dados vêm da ficha do cliente, dos Dados da MA RY, das Configurações jurídicas e do CRM. Nada é inventado: o que faltar vira <span class="preencher">[PREENCHER]</span> e impede o envio.</p>
        <form class="jur-form" data-gerar><label>Cliente<select name="cliente_id" required><option value="">Escolha…</option>${(cls.items || []).map(x => `<option value="${esc(x.id)}" ${gerarPara.cliente === x.id ? 'selected' : ''}>${esc(x.nome || x.email)}</option>`).join('')}</select></label>
        <label>Modelo<select name="modelo_id" required><option value="">Escolha…</option>${['principal', 'complementar', 'termo', 'politica'].map(cat => `<optgroup label="${CAT[cat]}">${modelos.filter(m => m.categoria === cat).map(m => `<option value="${esc(m.id)}" ${gerarPara.modelo === m.id ? 'selected' : ''}>${esc(m.nome)}${m.estado === 'aprovado' ? '' : ' · ' + esc(mods.estados[m.estado])}</option>`).join('')}</optgroup>`).join('')}</select></label>
        <div class="jur-largo jur-dinamico"></div></form><div class="jur-previa" hidden></div>`;
      const f = c.querySelector('[data-gerar]'), din = c.querySelector('.jur-dinamico');
      async function montarCampos() {
        gerarPara = { cliente: f.cliente_id.value, modelo: f.modelo_id.value };
        if (!f.cliente_id.value || !f.modelo_id.value) { din.innerHTML = ''; return; }
        din.innerHTML = 'Carregando campos…';
        const [md, sg] = await Promise.all([api('modelos/' + f.modelo_id.value), api('sugestoes?cliente=' + encodeURIComponent(f.cliente_id.value))]);
        const params = md.campos.filter(x => x.origem === 'parametro' || x.origem === 'auto' && x.chave === 'contrato.contrato_principal');
        const alertas = [sg.faltaFicha.length && `Ficha do cliente incompleta: ${sg.faltaFicha.join(', ')}.`, sg.faltaEmpresa.length && `Dados da MA RY incompletos: ${sg.faltaEmpresa.join(', ')}.`, sg.faltaConfig.length && `Configurações jurídicas vazias: ${sg.faltaConfig.join(', ')} (o sábado continua "a definir" até você decidir).`, md.modelo.estado !== 'aprovado' && `Este modelo está "${md.estados[md.modelo.estado]}": dá para gerar e conferir, mas não para enviar.`].filter(Boolean);
        din.innerHTML = `${alertas.map(a => `<p class="jur-alerta">⚠️ ${esc(a)}</p>`).join('')}
          ${sg.crm ? `<p class="jur-aviso">CRM: ${esc(sg.crm.nome || '')} · ${esc(sg.crm.negocio || '')}</p>` : ''}
          <div class="jur-form-grade"><label>Projeto ligado (para aplicar à operação)<select name="projeto_id"><option value="">—</option>${sg.projetos.map(p => `<option value="${esc(p.id)}">${esc(p.title)}</option>`).join('')}</select></label>
          <label>Contrato de referência<select name="referencia_id"><option value="">—</option>${sg.principais.map(p => `<option value="${esc(p.id)}">${esc(p.titulo)} · ${quando(p.criado)} · ${esc(p.estado)}</option>`).join('')}</select></label>
          <label>Título (opcional)<input name="p_titulo" placeholder="${esc(md.meta.nome || md.modelo.nome)}"></label>
          ${params.filter(x => x.chave !== 'contrato.contrato_principal' && x.chave !== 'contrato.data' && x.chave !== 'contrato.valor_extenso').map(x => { const k = x.chave.split('.')[1], sug = sg.sugestoes[k]; const tipo = x.tipo; const ph = x.padrao != null ? 'Padrão: ' + x.padrao : 'Obrigatório'; const campo = tipo === 'lista' || tipo === 'longo' ? `<textarea name="p_${k}" rows="3" placeholder="${esc(ph)}"></textarea>` : `<input name="p_${k}" type="${tipo === 'data' ? 'date' : tipo === 'numero' ? 'number' : 'text'}" placeholder="${esc(ph)}">`; return `<label class="${tipo === 'lista' || tipo === 'longo' ? 'jur-largo' : ''}">${esc(x.rotulo)}${campo}${sug ? `<button type="button" class="jur-sug" data-sug="${esc(k)}" data-v="${esc(sug.valor)}">Usar sugestão do ${esc(sug.origem)}</button>` : ''}</label>`; }).join('')}</div>
          ${md.opcionais.length ? `<fieldset class="jur-largo"><legend>Cláusulas opcionais (desmarque para retirar)</legend>${md.opcionais.map(o => `<label class="jur-check"><input type="checkbox" name="incluir" value="${esc(o.chave)}" checked> ${esc(o.titulo)}</label>`).join('')}</fieldset>` : ''}
          <div class="jur-largo"><button type="button" class="jur-btn-sec" data-previa>Ver prévia</button> <button class="os-btn">Gerar documento</button> <span class="jur-msg" role="status"></span></div>`;
        din.querySelectorAll('[data-sug]').forEach(b => b.onclick = () => { f.elements['p_' + b.dataset.sug].value = b.dataset.v; });
      }
      function dados() {
        const fd = new FormData(f), p = {}; for (const [k, v] of fd) if (k.startsWith('p_') && String(v).trim()) p[k.slice(2)] = v;
        const md = [...f.querySelectorAll('[name="incluir"]')]; return { cliente_id: fd.get('cliente_id'), modelo_id: fd.get('modelo_id'), projeto_id: fd.get('projeto_id') || null, referencia_id: fd.get('referencia_id') || null, parametros: p, omitir: md.filter(x => !x.checked).map(x => x.value) };
      }
      f.onchange = e => { if (['cliente_id', 'modelo_id'].includes(e.target.name)) montarCampos().catch(err => { din.textContent = err.message; }); };
      montarCampos().catch(() => {});
      c.onclick = async e => {
        if (!e.target.closest('[data-previa]')) return;
        try { const r = await api('previa', dados()); const pv = c.querySelector('.jur-previa'); pv.hidden = false; pv.innerHTML = `<p class="${r.pendentes.length ? 'jur-alerta' : 'jur-ok'}">${r.pendentes.length ? 'Pendentes: ' + r.pendentes.map(p => esc(p.rotulo)).join('; ') : 'Todos os campos preenchidos.'}${r.modeloAprovado ? '' : ' · Modelo ainda não aprovado para envio.'}</p><div class="jur-texto">${r.html}</div>`; pv.scrollIntoView({ behavior: 'smooth' }); } catch (err) { msg(f, err.message, true); }
      };
      f.onsubmit = async e => { e.preventDefault(); try { const r = await api('gerar', dados()); msg(f, r.pendentes.length ? `Gerado como rascunho. Faltam: ${r.pendentes.map(p => p.rotulo).join('; ')}.` : 'Documento gerado e pronto. Confira e envie na aba Documentos.'); } catch (err) { msg(f, err.message, true); } };
    }

    // ----- Documentos -----
    async function documentos(c) {
      const d = await api('documentos');
      c.innerHTML = `<p class="jur-aviso">Contratos (tipo A) ficam com <b>assinatura pendente</b> até você registrar a evidência (PDF assinado e conferido em validar.iti.gov.br). Nenhum documento é marcado como assinado sem evidência.</p>
        <div class="jur-docs">${d.items.map(x => `<article class="jur-doc" data-id="${esc(x.id)}"><div><strong>${esc(x.titulo)}</strong><small>${esc(x.email)} · ${x.tipo === 'A' ? 'Assinatura' : 'Aceite'} · modelo v${esc(x.versao)} · ${quando(x.criado)}</small>
          <small>${selo(x.estado, d.estados[x.estado])} ${x.tipo === 'B' && x.situacao !== d.estados[x.estado] ? esc(x.situacao) : ''} ${x.aplicado_em ? '· aplicado à operação em ' + quando(x.aplicado_em) : ''}</small>
          ${x.pendentes.length ? `<small class="jur-alerta">Pendentes: ${x.pendentes.map(esc).join('; ')}</small>` : ''}</div>
          <div class="jur-acoes"><a href="/api/juridico/documentos/${esc(x.id)}/imprimir" target="_blank" rel="noopener">Abrir</a>
          ${['rascunho', 'pronto'].includes(x.estado) ? `<button type="button" class="os-btn" data-a="enviar">Enviar ao cliente</button><button type="button" class="jur-btn-sec" data-a="cancelar">Cancelar</button>` : ''}
          ${['assinatura_pendente', 'assinatura_em_conferencia'].includes(x.estado) ? `<button type="button" class="os-btn" data-a="assinatura">Registrar assinatura</button>` : ''}
          ${x.estado === 'assinatura_em_conferencia' ? `<a href="/api/juridico/documentos/${esc(x.id)}/arquivo-assinado" target="_blank" rel="noopener">PDF enviado</a>` : ''}
          ${x.estado === 'assinado' && x.operacao && !x.aplicado_em ? `<button type="button" class="os-btn" data-a="aplicar">Aplicar à operação</button>` : ''}
          <button type="button" class="jur-btn-sec" data-a="eventos">Registros</button></div><div class="jur-sub"></div></article>`).join('') || '<p>Nenhum documento gerado ainda.</p>'}</div>`;
      c.onclick = async e => {
        const b = e.target.closest('[data-a]'); if (!b) return; const art = b.closest('[data-id]'), id = art.dataset.id, sub = art.querySelector('.jur-sub');
        try {
          if (b.dataset.a === 'enviar') { await api(`documentos/${id}/enviar`, {}); draw(); }
          if (b.dataset.a === 'cancelar' && await confirmar(box, 'Cancelar este documento? Ele fica no histórico como cancelado.', 'Cancelar documento')) { await api(`documentos/${id}/cancelar`, {}); draw(); }
          if (b.dataset.a === 'aplicar' && await confirmar(box, 'Aplicar as condições deste documento assinado ao projeto e ao financeiro?', 'Aplicar')) { const r = await api(`documentos/${id}/aplicar`, {}); await avisar(box, 'Aplicado: ' + r.resumo.join('; ')); draw(); }
          if (b.dataset.a === 'assinatura') {
            sub.innerHTML = `<form class="jur-form" data-assin><label>PDF assinado pelas partes (se o cliente já enviou o final, pode deixar vazio)<input type="file" name="arquivo" accept="application/pdf"></label><label>Método<input name="metodo" required placeholder="Assinatura avançada gov.br / certificado ICP-Brasil"></label><label class="jur-largo">Conferência feita<textarea name="validacao" rows="2" required placeholder="Ex.: validado em validar.iti.gov.br em 23/11/2026: assinaturas de Fulana e da MA RY válidas"></textarea></label><label class="jur-check jur-largo"><input type="checkbox" name="confirmo" value="1"> Conferi as assinaturas das duas partes no arquivo</label><div class="jur-largo"><button class="os-btn">Registrar assinatura com evidência</button> <span class="jur-msg"></span></div></form>`;
            const fa = sub.querySelector('form'); fa.onsubmit = async ev => { ev.preventDefault(); try { await api(`documentos/${id}/registrar-assinatura`, new FormData(fa)); draw(); } catch (err) { msg(fa, err.message, true); } };
          }
          if (b.dataset.a === 'eventos') {
            const r = await fetch(`/api/juridico/documentos/${id}/eventos`).then(x => x.json());
            sub.innerHTML = r.items.length ? `<ul class="jur-lista">${r.items.map(ev => `<li>${quando(ev.em)} · <b>${esc(ev.nome)}</b> · ${esc(ev.user_email || '')} · v${esc(ev.versao)} ${ev.corrige_id ? '· corrige ' + esc(ev.corrige_id.slice(0, 8)) : ''} · <a href="/api/juridico/eventos/${esc(ev.id)}/comprovante" target="_blank" rel="noopener">comprovante</a> ${ev.decisao !== 'correcao' ? `<button type="button" class="jur-link" data-corrigir="${esc(ev.id)}">registrar correção</button>` : ''}</li>`).join('')}</ul>` : '<p>Sem registros ainda.</p>';
            sub.onclick = async ev => { const cb = ev.target.closest('[data-corrigir]'); if (!cb) return; ev.stopPropagation(); const nota = await perguntar(box, 'Registrar correção', 'Explique a correção. O registro original continua guardado; a correção entra como um novo registro.', true); if (!nota) return; try { await api(`documentos/${id}/correcao`, { evento_id: cb.dataset.corrigir, nota }); b.click(); } catch (err) { await avisar(box, err.message); } };
          }
        } catch (err) { await avisar(box, err.message); }
      };
    }

    // ----- Registro de aceites -----
    async function aceites(c) {
      const d = await api('eventos');
      c.innerHTML = `<p class="jur-aviso">Registro imutável: cada aceite guarda usuário, documento, versão exata, cópia do texto, data e hora, decisão, id do evento e evidências. Correções entram como novos registros.</p>
        <table class="jur-tabela"><thead><tr><th>Quando</th><th>Cliente</th><th>Documento</th><th>Decisão</th><th>Por</th><th></th></tr></thead><tbody>${d.items.map(e => `<tr><td>${quando(e.em)}</td><td>${esc(e.cliente_email)}</td><td>${esc(e.titulo)} <small>v${esc(e.versao)}</small></td><td>${esc(e.nome)}${e.detalhes.materiais ? `<small>${esc(e.detalhes.materiais.join('; '))} · ${esc(e.detalhes.canais.join('; '))}</small>` : ''}${e.corrige_id ? '<small>corrige ' + esc(e.corrige_id.slice(0, 8)) + '</small>' : ''}</td><td>${esc(e.user_email || e.papel)}</td><td><a href="/api/juridico/eventos/${esc(e.id)}/comprovante" target="_blank" rel="noopener">Comprovante</a></td></tr>`).join('') || '<tr><td colspan="6">Nenhum registro ainda.</td></tr>'}</tbody></table>`;
    }

    // ----- Portfólio e divulgação -----
    async function divulgacao(c, filtro = '') {
      const d = await api('divulgacao' + (filtro ? '?filtro=' + filtro : ''));
      c.innerHTML = `<p class="jur-aviso">${esc(d.aviso)}</p><div class="jur-filtros"><label>Mostrar <select data-filtro><option value="">Todos os clientes</option>${Object.entries(PORT).map(([k, v]) => `<option value="${k}" ${filtro === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div>
        <table class="jur-tabela"><thead><tr><th>Cliente</th><th>Situação</th><th>Materiais</th><th>Canais</th></tr></thead><tbody>${d.items.map(x => `<tr><td>${esc(x.nome)}<small>${esc(x.email)}</small></td><td>${selo(x.status, PORT[x.status])}<small>${esc(x.texto || '')}${x.reaceite_pendente ? ' · nova versão aguardando aceite' : ''}</small></td><td>${esc((x.materiais || []).join('; ')) || '—'}</td><td>${esc((x.canais || []).join('; ')) || '—'}</td></tr>`).join('') || '<tr><td colspan="4">Nenhum cliente neste filtro.</td></tr>'}</tbody></table>`;
      c.querySelector('[data-filtro]').onchange = e => divulgacao(c, e.target.value);
    }

    // ----- Configurações -----
    async function config(c) {
      const d = await api('config');
      c.innerHTML = `<form class="jur-form"><p class="jur-aviso jur-largo">Estes dados entram nas minutas. Enquanto estiverem vazios, os documentos que os usam ficam com campo pendente e não podem ser enviados. Os dados da MA RY (razão social, CNPJ, endereço) ficam em Clientes → Dados da MA RY.</p>
        <label class="jur-largo">Atendimento aos sábados <small>Ainda a definir. Escreva exatamente o que vale (por exemplo, "não há atendimento" ou o horário).</small><input name="atendimento_sabado" maxlength="200" value="${esc(d.atendimento_sabado || '')}"></label>
        <label class="jur-largo">Encarregado de dados (nome e contato)<input name="encarregado" maxlength="300" value="${esc(d.encarregado || '')}"></label>
        <label class="jur-largo">Fornecedores que tratam dados (hospedagem, e-mail, IA)<textarea name="fornecedores_dados" rows="3" maxlength="2000">${esc(d.fornecedores_dados || '')}</textarea></label>
        <div class="jur-largo"><button class="os-btn">Salvar</button> <span class="jur-msg"></span></div></form>`;
      const f = c.querySelector('form'); f.onsubmit = async e => { e.preventDefault(); try { await api('config', Object.fromEntries(new FormData(f))); msg(f, 'Salvo.'); } catch (err) { msg(f, err.message, true); } };
    }
    draw();
    return { draw };
  }

  // =================== Cliente: Documentos e Autorizações ===================
  function cliente(w) {
    const box = w.corpo; box.classList.add('jur', 'jur-cliente');
    async function draw() {
      box.innerHTML = '<p class="os-carregando">Carregando…</p>';
      let d; try { d = await api('meus'); } catch (e) { box.innerHTML = `<p class="os-erro">${esc(e.message)}</p>`; return; }
      const pend = d.items.filter(i => ['aguardando_aceite', 'assinatura_pendente'].includes(i.estado));
      const port = d.portfolio;
      box.innerHTML = `<header class="jur-cli-cab"><h3>Documentos e Autorizações</h3><p>Aqui ficam seus contratos, termos e políticas. Leia com calma: nenhuma caixa vem marcada, e cada registro gera um comprovante que você pode baixar.</p>
        <p class="jur-port">Portfólio da MA RY: ${selo(port.status, PORT[port.status])} <small>${esc(port.texto || '')}</small></p></header>
        ${pend.length ? `<p class="jur-alerta">Você tem ${pend.length} documento(s) aguardando você.</p>` : '<p class="jur-ok">Nada pendente por aqui.</p>'}
        <div class="jur-docs">${d.items.map(cartao).join('') || '<p>Nenhum documento enviado ainda.</p>'}</div>`;
      box.querySelectorAll('[data-doc]').forEach(art => ligar(art, d.items.find(i => i.id === art.dataset.doc)));
    }
    function cartao(i) {
      const ultimo = i.eventos.at(-1);
      return `<article class="jur-doc jur-doc-cli" data-doc="${esc(i.id)}"><div><strong>${esc(i.titulo)}</strong><small>${i.tipo === 'A' ? 'Contrato: assinatura eletrônica' : 'Termo: aceite eletrônico'} · versão ${esc(i.versao)} · enviado em ${quando(i.enviado_em)}</small>
        <small>${selo(i.estado, i.estadoNome)} ${i.tipo === 'B' && i.decisao ? esc(i.situacao) : ''}</small></div>
        <div class="jur-acoes"><button type="button" class="jur-btn-sec" data-ler>Ler documento</button><a href="/api/juridico/documentos/${esc(i.id)}/imprimir" target="_blank" rel="noopener">Abrir / PDF</a><a href="/api/juridico/documentos/${esc(i.id)}/imprimir?baixar=1">Baixar</a>${ultimo ? `<a href="/api/juridico/eventos/${esc(ultimo.id)}/comprovante?baixar=1">Baixar comprovante</a>` : ''}</div>
        <div class="jur-leitura" hidden></div><div class="jur-resposta"></div>
        ${i.eventos.length ? `<details><summary>Histórico (${i.eventos.length})</summary><ul class="jur-lista">${i.eventos.map(e => `<li>${quando(e.em)} · ${esc(e.nome)} · v${esc(e.versao)}${e.detalhes?.materiais ? ` · ${esc(e.detalhes.materiais.join('; '))} | ${esc(e.detalhes.canais.join('; '))}` : ''} · <a href="/api/juridico/eventos/${esc(e.id)}/comprovante" target="_blank" rel="noopener">comprovante</a></li>`).join('')}</ul></details>` : ''}</article>`;
    }
    function ligar(art, i) {
      const leit = art.querySelector('.jur-leitura'), resp = art.querySelector('.jur-resposta');
      art.querySelector('[data-ler]').onclick = async () => {
        if (!leit.hidden) { leit.hidden = true; return; }
        leit.hidden = false; leit.innerHTML = 'Carregando…';
        try { const t = await api(`documentos/${i.id}/texto`); leit.innerHTML = `<div class="jur-texto" tabindex="0">${t.html}</div>`; } catch (e) { leit.textContent = e.message; }
      };
      if (i.tipo === 'A') {
        if (['assinatura_pendente', 'assinatura_em_conferencia'].includes(i.estado)) {
          resp.innerHTML = `<div class="jur-caixa"><p><b>Assinatura pendente.</b> 1) Abra e salve o documento em PDF. 2) Assine em <a href="https://www.gov.br/governodigital/pt-br/assinatura-eletronica" target="_blank" rel="noopener noreferrer">gov.br/assinatura</a>. 3) Envie aqui o PDF assinado. ${i.estado === 'assinatura_em_conferencia' ? 'Recebemos o seu arquivo: a MA RY está conferindo e o contrato só aparece como assinado depois disso.' : ''}</p>
            <label>PDF assinado <input type="file" accept="application/pdf" data-pdf></label><span class="jur-msg"></span></div>`;
          resp.querySelector('[data-pdf]').onchange = async e => { const f = e.target.files[0]; if (!f) return; const fd = new FormData(); fd.set('arquivo', f); try { await api(`documentos/${i.id}/assinado`, fd); draw(); } catch (err) { msg(resp, err.message, true); } };
        }
        return;
      }
      if (i.portfolio) return portfolio(resp, i);
      if (i.estado !== 'aguardando_aceite') return;
      resp.innerHTML = `<div class="jur-caixa"><label class="jur-check"><input type="checkbox" data-marcar> ${esc(i.declaracao)}</label><button type="button" class="os-btn" data-registrar disabled>Registrar ${esc((DECL[i.declaracaoTipo] || 'aceite').toLowerCase())}</button><span class="jur-msg"></span></div>`;
      const cb = resp.querySelector('[data-marcar]'), bt = resp.querySelector('[data-registrar]');
      cb.onchange = () => { bt.disabled = !cb.checked; };
      bt.onclick = async () => { if (!cb.checked) return; bt.disabled = true; try { await api(`documentos/${i.id}/aceite`, { marcado: true, hash: i.hash }); draw(); } catch (err) { msg(resp, err.message, true); bt.disabled = false; } };
    }
    function portfolio(resp, i) {
      const ativo = i.decisao === 'autorizo';
      resp.innerHTML = `<div class="jur-caixa jur-portfolio"><p>Este termo é <b>opcional</b>. Autorizar ou não <b>não muda nada</b> no seu contrato. Nada é divulgado automaticamente.</p>
        <fieldset><legend>Sua decisão</legend><label class="jur-check"><input type="radio" name="dec-${esc(i.id)}" value="autorizo"> ${esc(i.declaracoesPortfolio.autorizo)}</label><label class="jur-check"><input type="radio" name="dec-${esc(i.id)}" value="nao_autorizo"> ${esc(i.declaracoesPortfolio.nao_autorizo)}</label></fieldset>
        <div class="jur-limites" hidden><fieldset><legend>Materiais que autorizo (marque os que quiser)</legend>${i.materiais.map(m => `<label class="jur-check"><input type="checkbox" data-mat value="${esc(m)}"> ${esc(m)}</label>`).join('')}</fieldset>
        <fieldset><legend>Canais que autorizo</legend>${i.canais.map(m => `<label class="jur-check"><input type="checkbox" data-can value="${esc(m)}"> ${esc(m)}</label>`).join('')}</fieldset></div>
        <label class="jur-check jur-leu"><input type="checkbox" data-leu> Li o termo de autorização inteiro (botão "Ler documento").</label>
        <button type="button" class="os-btn" data-enviar disabled>Registrar minha decisão</button>
        ${ativo ? `<button type="button" class="jur-btn-sec" data-retirar>Retirar autorização</button>` : ''}<span class="jur-msg"></span></div>`;
      const radios = [...resp.querySelectorAll('input[type=radio]')], leu = resp.querySelector('[data-leu]'), bt = resp.querySelector('[data-enviar]'), lim = resp.querySelector('.jur-limites');
      const atualizar = () => { const dec = radios.find(r => r.checked)?.value; lim.hidden = dec !== 'autorizo'; bt.disabled = !dec || !leu.checked; };
      resp.onchange = atualizar;
      bt.onclick = async () => {
        const dec = radios.find(r => r.checked)?.value; const body = { hash: i.hash, leitura: leu.checked, decisao: dec };
        if (dec === 'autorizo') { body.materiais = [...resp.querySelectorAll('[data-mat]:checked')].map(x => x.value); body.canais = [...resp.querySelectorAll('[data-can]:checked')].map(x => x.value); }
        try { await api(`documentos/${i.id}/aceite`, body); draw(); } catch (err) { msg(resp, err.message, true); }
      };
      resp.querySelector('[data-retirar]')?.addEventListener('click', async () => { if (!await confirmar(resp, 'Retirar a autorização de portfólio? A MA RY para de divulgar e remove o que estiver nos canais dela em até 10 dias úteis.', 'Retirar autorização')) return; try { await api(`documentos/${i.id}/retirar`, {}); draw(); } catch (err) { msg(resp, err.message, true); } });
    }
    draw();
    return { draw };
  }

  // =================== Ficha do cliente (MA RY) ===================
  async function secaoCliente(body, cid) {
    body.classList.add('jur');
    body.innerHTML = '<p class="os-carregando">Carregando…</p>';
    let d; try { d = await api('cliente/' + encodeURIComponent(cid)); } catch (e) { body.innerHTML = `<p class="os-erro">${esc(e.message)}</p>`; return; }
    const p = d.portfolio;
    body.innerHTML = `<div class="jur-secao"><h3>Documentos, Termos e Autorizações</h3>
      <p class="jur-port">Divulgação em portfólio: ${selo(p.status, PORT[p.status])} <small>${esc(p.texto || '')}</small>${p.materiais?.length ? `<br><small>Materiais: ${esc(p.materiais.join('; '))}<br>Canais: ${esc(p.canais.join('; '))}</small>` : ''}</p>
      <p class="jur-aviso">Nada é divulgado automaticamente. Use a Central Jurídica para gerar, enviar, registrar assinaturas e ver o filtro de quem autoriza divulgação.</p>
      <button type="button" class="os-btn" data-central>Abrir Central Jurídica</button>
      <div class="jur-docs">${d.items.map(x => `<article class="jur-doc"><div><strong>${esc(x.titulo)}</strong><small>${CAT[x.categoria] || ''} · v${esc(x.versao)} · ${selo(x.estado, x.estadoNome)} ${x.tipo === 'B' ? esc(x.situacao) : ''}${x.aplicado_em ? ' · aplicado à operação' : ''}</small>
        ${x.eventos.length ? `<ul class="jur-lista">${x.eventos.map(e => `<li>${quando(e.em)} · ${esc(e.nome)} · ${esc(e.user_email || '')} · <a href="/api/juridico/eventos/${esc(e.id)}/comprovante" target="_blank" rel="noopener">comprovante</a></li>`).join('')}</ul>` : ''}</div>
        <div class="jur-acoes"><a href="/api/juridico/documentos/${esc(x.id)}/imprimir" target="_blank" rel="noopener">Abrir</a></div></article>`).join('') || '<p>Nenhum documento da Central Jurídica para este cliente.</p>'}</div></div>`;
    body.querySelector('[data-central]').onclick = () => window.MaryApps?.abrir('juridico');
  }

  window.MaryAppsRegistro = window.MaryAppsRegistro || {};
  window.MaryAppsRegistro.juridico = { montar: w => { w.jur = central(w); }, receber: w => w.jur?.draw() };
  window.MaryAppsRegistro['documentos-autorizacoes'] = { montar: w => { w.jur = cliente(w); }, receber: w => w.jur?.draw() };
  window.MaryJuridico = { secaoCliente };
})();
