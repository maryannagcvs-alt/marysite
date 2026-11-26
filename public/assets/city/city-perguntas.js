// Renderizador único das perguntas da MA RY City.
// Recebe a pergunta pronta do motor (servidor) e desenha a interação certa. Nenhuma pergunta é escrita aqui.
(() => {
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MULTI = q => q.type === 'multi' || (['cards', 'image'].includes(q.type) && q.max > 1);
  const SIMPLES = q => ['single', 'cards', 'image'].includes(q.type) && !MULTI(q);
  const LARGOS = new Set(['matrix', 'records', 'swipe', 'sliders', 'compare', 'flow', 'ranking']);
  const largo = q => LARGOS.has(q.type) || (['cards', 'image', 'multi'].includes(q.type) && q.options.length > 9);
  const REACOES = [['nao', 'Não gostei', '👎'], ['gostei', 'Gostei', '👍'], ['amei', 'Amei', '💖']];

  function render(el, q, answer, opts) {
    const a = answer || {};
    let valor = a.value ?? null, especial = a.special || null, outro = a.other || '', evidencia = a.evidence || null, nota = a.note || '';
    const salvar = (imediato = true, avancar = false) => opts.onChange({ value: valor, special: especial, other: outro, evidence: evidencia, note: nota }, { imediato, avancar });
    el.innerHTML = '';
    el.className = 'cq cq-tipo-' + q.type;
    const corpo = document.createElement('div'); corpo.className = 'cq-corpo';
    el.append(corpo);

    // ---------- seleção ----------
    if (['single', 'multi', 'cards', 'image'].includes(q.type)) {
      const multi = MULTI(q);
      const sel = () => new Set(Array.isArray(valor) ? valor : valor ? [valor] : []);
      if (q.options.length > 12) {
        const busca = document.createElement('input'); busca.type = 'search'; busca.className = 'cq-busca'; busca.placeholder = 'Buscar opção…'; busca.setAttribute('aria-label', 'Buscar opção');
        busca.addEventListener('input', () => { const t = busca.value.trim().toLowerCase(); corpo.querySelectorAll('.cq-card').forEach(c => { c.hidden = t && !c.textContent.toLowerCase().includes(t); }); corpo.querySelectorAll('.cq-grupo').forEach(g => { g.hidden = ![...g.querySelectorAll('.cq-card')].some(c => !c.hidden); }); });
        corpo.append(busca);
      }
      const grupos = [];
      for (const o of q.options) { const g = o.group || ''; let gr = grupos.find(x => x.nome === g); if (!gr) grupos.push(gr = { nome: g, itens: [] }); gr.itens.push(o); }
      for (const g of grupos) {
        const box = document.createElement('div'); box.className = 'cq-grupo';
        if (g.nome) box.innerHTML = `<h3>${esc(g.nome)}</h3>`;
        const grade = document.createElement('div'); grade.className = 'cq-cards' + (q.type === 'image' ? ' cq-imagens' : '') + (['single', 'multi'].includes(q.type) ? ' cq-lista' : '');
        grade.setAttribute('role', multi ? 'group' : 'radiogroup');
        for (const o of g.itens) {
          const b = document.createElement('button'); b.type = 'button'; b.className = 'cq-card'; b.dataset.op = o.id;
          b.setAttribute(multi ? 'aria-pressed' : 'aria-checked', String(sel().has(o.id))); if (!multi) b.setAttribute('role', 'radio');
          b.innerHTML = (o.image ? `<img src="${esc(o.image)}" alt="">` : o.emoji ? `<span class="cq-emoji${q.key?.startsWith('visual.cores') ? ' cq-cor-' + esc(o.id) : ''}" aria-hidden="true">${esc(o.emoji)}</span>` : '') +
            `<span class="cq-rotulo">${esc(o.label)}</span>${o.desc ? `<small>${esc(o.desc)}</small>` : ''}`;
          if (q.key === 'visual.tipografia') b.querySelector('.cq-rotulo').classList.add('cq-fonte-' + o.id);
          b.addEventListener('click', () => {
            especial = especial === 'outro' && multi ? especial : null;
            if (multi) {
              const s = sel(); s.has(o.id) ? s.delete(o.id) : s.add(o.id);
              if (q.max > 1 && s.size > q.max && q.max < 40) { opts.toast?.(`Escolha no máximo ${q.max}.`); return; }
              valor = [...s];
            } else valor = o.id;
            atualizar(); salvar(true, !multi);
          });
          grade.append(b);
        }
        box.append(grade); corpo.append(box);
      }
      if (multi && q.max > 1 && q.max < 40) corpo.insertAdjacentHTML('beforeend', `<p class="cq-dica">Até ${q.max} escolhas.</p>`);
      var atualizar = () => { const s = sel(); corpo.querySelectorAll('.cq-card').forEach(b => b.setAttribute(multi ? 'aria-pressed' : 'aria-checked', String(s.has(b.dataset.op)))); marcarEspeciais(); };
    }

    // ---------- comparação ----------
    else if (q.type === 'compare') {
      valor = valor && typeof valor === 'object' ? { ...valor } : {};
      for (const p of q.config.pairs || []) {
        const linha = document.createElement('div'); linha.className = 'cq-par';
        linha.innerHTML = `<button type="button" data-lado="a">${esc(p.a)}</button><span aria-hidden="true">ou</span><button type="button" data-lado="b">${esc(p.b)}</button><div class="cq-par-extra"><button type="button" data-lado="ambos">Os dois</button><button type="button" data-lado="nenhum">Nenhum</button></div>`;
        const pinta = () => linha.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(valor[p.id] === b.dataset.lado)));
        linha.addEventListener('click', e => { const b = e.target.closest('[data-lado]'); if (!b) return; valor[p.id] = b.dataset.lado; especial = null; pinta(); marcarEspeciais(); salvar(); });
        pinta(); corpo.append(linha);
      }
      var atualizar = () => marcarEspeciais();
    }

    // ---------- ordenação e fluxo ----------
    else if (q.type === 'ranking' || q.type === 'flow') {
      valor = Array.isArray(valor) ? [...valor] : [];
      if (!q.options.length && q.type === 'ranking') corpo.innerHTML = '<p class="cq-dica">Responda a pergunta anterior para liberar esta ordenação.</p>';
      const nome = id => String(id).startsWith('+') ? String(id).slice(1) : (q.options.find(o => o.id === id)?.label || id);
      const lista = document.createElement('ol'); lista.className = 'cq-ordem';
      const banco = document.createElement('div'); banco.className = 'cq-cards cq-lista cq-banco';
      corpo.insertAdjacentHTML('beforeend', `<p class="cq-dica">${q.type === 'flow' ? 'Toque nas etapas na ordem em que acontecem.' : 'Toque na ordem de importância: o primeiro é o mais importante.'} Use as setas para ajustar.</p>`);
      corpo.append(lista, banco);
      if (q.type === 'flow') {
        const add = document.createElement('form'); add.className = 'cq-add';
        add.innerHTML = '<input maxlength="100" placeholder="Outra etapa…" aria-label="Adicionar etapa"><button type="submit" class="city-pill">Adicionar</button>';
        add.addEventListener('submit', e => { e.preventDefault(); const t = add.querySelector('input').value.trim(); if (!t) return; valor.push('+' + t); add.querySelector('input').value = ''; desenha(); salvar(); });
        corpo.append(add);
      }
      const desenha = () => {
        lista.innerHTML = valor.map((id, i) => `<li><span>${esc(nome(id))}</span><button type="button" data-mv="-1" data-i="${i}" aria-label="Subir">↑</button><button type="button" data-mv="1" data-i="${i}" aria-label="Descer">↓</button><button type="button" data-rm="${i}" aria-label="Tirar">✕</button></li>`).join('');
        banco.innerHTML = q.options.filter(o => !valor.includes(o.id)).map(o => `<button type="button" class="cq-card" data-add="${esc(o.id)}">${o.emoji ? `<span class="cq-emoji" aria-hidden="true">${esc(o.emoji)}</span>` : ''}<span class="cq-rotulo">${esc(o.label)}</span></button>`).join('');
        marcarEspeciais();
      };
      corpo.addEventListener('click', e => {
        const t = e.target.closest('button'); if (!t) return;
        if (t.dataset.add) valor.push(t.dataset.add);
        else if (t.dataset.rm !== undefined) valor.splice(+t.dataset.rm, 1);
        else if (t.dataset.mv) { const i = +t.dataset.i, j = i + +t.dataset.mv; if (j < 0 || j >= valor.length) return; [valor[i], valor[j]] = [valor[j], valor[i]]; }
        else return;
        especial = null; desenha(); salvar();
      });
      desenha();
      var atualizar = desenha;
    }

    // ---------- escala ----------
    else if (q.type === 'scale') {
      const min = q.config.min ?? 1, max = q.config.max ?? 5, rot = q.config.labels || [];
      const grade = document.createElement('div'); grade.className = 'cq-escala'; grade.setAttribute('role', 'radiogroup');
      for (let n = min; n <= max; n++) grade.insertAdjacentHTML('beforeend', `<button type="button" role="radio" data-n="${n}" aria-checked="${valor === n}"><strong>${n}</strong><small>${esc(rot[n - min] || '')}</small></button>`);
      grade.addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (!b) return; valor = +b.dataset.n; especial = null; atualizar(); salvar(true, true); });
      corpo.append(grade);
      var atualizar = () => { grade.querySelectorAll('button').forEach(b => b.setAttribute('aria-checked', String(+b.dataset.n === valor))); marcarEspeciais(); };
    }

    // ---------- slider ----------
    else if (q.type === 'slider') {
      const c = q.config, min = c.min ?? 0, max = c.max ?? 100;
      corpo.innerHTML = `<div class="cq-slider"><input type="range" min="${min}" max="${max}" step="${c.step || 1}" value="${valor ?? Math.round((min + max) / 2)}" aria-label="${esc(q.prompt)}"><output>${valor ?? '—'}</output><span>${esc(c.unit || '')}</span></div>${valor === null ? '<p class="cq-dica">Arraste e solte para responder.</p>' : ''}`;
      const r = corpo.querySelector('input'), out = corpo.querySelector('output');
      r.addEventListener('input', () => { out.textContent = r.value; });
      r.addEventListener('change', () => { valor = +r.value; especial = null; marcarEspeciais(); salvar(); });
      var atualizar = () => marcarEspeciais();
    }

    // ---------- pares deslizantes ----------
    else if (q.type === 'sliders') {
      valor = valor && typeof valor === 'object' ? { ...valor } : {};
      for (const it of q.config.items || []) {
        const v = valor[it.id] ?? 50;
        corpo.insertAdjacentHTML('beforeend', `<label class="cq-par-slider${it.id in valor ? '' : ' cq-intocado'}"><span>${esc(it.left)}</span><input type="range" min="0" max="100" step="5" value="${v}" data-it="${esc(it.id)}" aria-label="${esc(it.left)} ou ${esc(it.right)}"><span>${esc(it.right)}</span></label>`);
      }
      corpo.addEventListener('change', e => { const r = e.target.closest('[data-it]'); if (!r) return; valor[r.dataset.it] = +r.value; r.parentElement.classList.remove('cq-intocado'); especial = null; marcarEspeciais(); salvar(); });
      corpo.insertAdjacentHTML('beforeend', '<p class="cq-dica">O meio vale "um pouco de cada". Os controles apagados ainda não foram mexidos.</p>');
      var atualizar = () => marcarEspeciais();
    }

    // ---------- não gostei · gostei · amei ----------
    else if (q.type === 'swipe') {
      valor = valor && typeof valor === 'object' ? { ...valor } : {};
      let i = Math.max(0, q.options.findIndex(o => !valor[o.id]));
      const motivos = q.config.reasons || [];
      const palco = document.createElement('div'); palco.className = 'cq-swipe';
      corpo.append(palco);
      const desenha = () => {
        const o = q.options[i];
        if (!o) { palco.innerHTML = `<p class="cq-dica">Você reagiu a todos os estilos. 💖</p><button type="button" class="city-pill" data-rev>Rever estilos</button>`; resumo(); return; }
        const r = valor[o.id];
        palco.innerHTML = `<div class="cq-estilo cq-estilo-${esc(o.id)}" aria-live="polite"><span class="cq-estilo-arte" aria-hidden="true">${esc(o.emoji)}</span><strong>${esc(o.label)}</strong><small>${i + 1} de ${q.options.length}</small></div>
          <div class="cq-reacoes">${REACOES.map(([id, t, e]) => `<button type="button" data-r="${id}" aria-pressed="${r?.r === id}">${e} ${t}</button>`).join('')}</div>
          ${r ? `<div class="cq-motivos"><span>Por quê? (opcional)</span>${motivos.map(m => `<button type="button" data-m="${esc(m)}" aria-pressed="${(r.why || []).includes(m)}">${esc(m)}</button>`).join('')}</div>` : ''}
          <div class="cq-nav"><button type="button" class="city-pill" data-pv ${i === 0 ? 'disabled' : ''}>← Anterior</button><button type="button" class="city-pill strong" data-nx>${i === q.options.length - 1 ? 'Terminar' : 'Próximo estilo →'}</button></div>`;
        resumo();
      };
      const resumo = () => { let s = corpo.querySelector('.cq-resumo'); if (!s) { s = document.createElement('div'); s.className = 'cq-resumo'; corpo.append(s); } s.innerHTML = q.options.map((o, k) => `<button type="button" data-ir="${k}" title="${esc(o.label)}" class="${valor[o.id] ? 'cq-r-' + valor[o.id].r : ''}">${esc(o.emoji)}</button>`).join(''); };
      corpo.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return; const o = q.options[i];
        if (b.dataset.r) { valor[o.id] = { r: b.dataset.r, why: valor[o.id]?.why || [] }; especial = null; salvar(); desenha(); if (b.dataset.r === 'nao') setTimeout(() => { if (q.options[i] === o) { i++; desenha(); } }, 350); }
        else if (b.dataset.m) { const w = new Set(valor[o.id].why || []); w.has(b.dataset.m) ? w.delete(b.dataset.m) : w.add(b.dataset.m); valor[o.id].why = [...w]; salvar(); desenha(); }
        else if (b.dataset.nx !== undefined) { i++; desenha(); }
        else if (b.dataset.pv !== undefined) { i = Math.max(0, i - 1); desenha(); }
        else if (b.dataset.ir) { i = +b.dataset.ir; desenha(); }
        else if (b.dataset.rev !== undefined) { i = 0; desenha(); }
      });
      desenha();
      var atualizar = () => marcarEspeciais();
    }

    // ---------- matriz (detalhar itens) ----------
    else if (q.type === 'matrix') {
      valor = valor && typeof valor === 'object' ? JSON.parse(JSON.stringify(valor)) : {};
      const linhas = q.config.rows || [];
      if (!linhas.length) corpo.innerHTML = '<p class="cq-dica">Escolha os itens na pergunta anterior para detalhar aqui.</p>';
      else {
        const cols = q.config.columns || [];
        const opcao = o => typeof o === 'string' ? { id: o, label: o } : o;
        corpo.innerHTML = `<div class="cq-matriz">${linhas.map(l => `<fieldset><legend>${l.emoji ? esc(l.emoji) + ' ' : ''}${esc(l.label)}</legend>${cols.map(c => `<label><span>${esc(c.label)}</span>${c.options ? `<select data-l="${esc(l.id)}" data-c="${esc(c.id)}"><option value="">—</option>${c.options.map(opcao).map(o => `<option value="${esc(o.id)}" ${valor[l.id]?.[c.id] === o.id ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select>` : `<input data-l="${esc(l.id)}" data-c="${esc(c.id)}" maxlength="300" value="${esc(valor[l.id]?.[c.id] || '')}">`}</label>`).join('')}</fieldset>`).join('')}</div>`;
        corpo.addEventListener('change', e => { const f = e.target.closest('[data-l]'); if (!f) return; (valor[f.dataset.l] ||= {})[f.dataset.c] = f.value; if (!f.value) delete valor[f.dataset.l][f.dataset.c]; especial = null; marcarEspeciais(); salvar(); });
      }
      var atualizar = () => marcarEspeciais();
    }

    // ---------- cadastro de vários itens ----------
    else if (q.type === 'records') {
      valor = Array.isArray(valor) ? valor.map(r => ({ ...r })) : [];
      const campos = q.config.fields || [];
      const opcao = o => typeof o === 'string' ? { id: o, label: o } : o;
      const desenha = () => {
        corpo.innerHTML = `<div class="cq-registros">${valor.map((r, i) => `<fieldset data-i="${i}"><legend>Item ${i + 1}</legend>${campos.map(f => `<label><span>${esc(f.label)}</span>${f.options ? `<select data-f="${esc(f.id)}"><option value="">—</option>${f.options.map(opcao).map(o => `<option value="${esc(o.id)}" ${r[f.id] === o.id ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select>` : `<input data-f="${esc(f.id)}" maxlength="400" value="${esc(r[f.id] ?? '')}">`}</label>`).join('')}<button type="button" class="cq-tirar" data-rm="${i}">Remover</button></fieldset>`).join('')}</div>
          <div class="cq-acoes-registro">${!q.config.max || valor.length < q.config.max ? '<button type="button" class="city-pill" data-novo>+ Adicionar item</button>' : ''}${q.config.import ? '<label class="city-pill cq-importar">Importar planilha (CSV ou Excel)<input type="file" accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" hidden></label>' : ''}</div>`;
        marcarEspeciais();
      };
      corpo.addEventListener('click', e => {
        if (e.target.closest('[data-novo]')) { valor.push({}); desenha(); corpo.querySelector('fieldset:last-of-type input, fieldset:last-of-type select')?.focus(); }
        const rm = e.target.closest('[data-rm]'); if (rm) { valor.splice(+rm.dataset.rm, 1); desenha(); salvar(); }
      });
      corpo.addEventListener('change', e => {
        const arq = e.target.closest('.cq-importar input'); if (arq?.files?.[0]) { opts.importar?.(arq.files[0]); return; }
        const f = e.target.closest('[data-f]'); if (!f) return; const i = +f.closest('fieldset').dataset.i; valor[i][f.dataset.f] = f.value; if (!f.value) delete valor[i][f.dataset.f];
        especial = null; marcarEspeciais(); salvar(false);
      });
      desenha();
      var atualizar = desenha;
    }

    // ---------- arquivo ----------
    else if (q.type === 'file') {
      const salvo = typeof valor === 'string' && valor.startsWith('upload:') ? opts.attachments?.[valor.slice(7)] : null;
      corpo.innerHTML = `<label class="city-pill cq-arquivo">Escolher arquivo (imagem ou PDF)<input type="file" accept="image/png,image/jpeg,image/webp,application/pdf" hidden></label>${salvo ? `<p><a href="${esc(salvo.url)}" target="_blank" rel="noopener">Arquivo salvo: ${esc(salvo.name)}</a></p>` : ''}`;
      corpo.querySelector('input').addEventListener('change', async e => { const f = e.target.files[0]; if (!f) return; const id = await opts.upload?.(f); if (id) { valor = 'upload:' + id; especial = null; salvar(); } });
      var atualizar = () => marcarEspeciais();
    }

    // ---------- digitação (sempre por último) ----------
    else {
      const tipo = { date: 'date', time: 'time', number: 'number', money: 'text', url: 'url', short: 'text' }[q.type];
      let campo;
      if (q.type === 'long' || q.type === 'list') { campo = document.createElement('textarea'); campo.rows = q.type === 'list' ? 4 : 5; campo.maxLength = 4000; campo.value = Array.isArray(valor) ? valor.join('\n') : valor ?? ''; campo.placeholder = q.type === 'list' ? 'Um item por linha' : 'Escreva do seu jeito'; }
      else { campo = document.createElement('input'); campo.type = tipo || 'text'; campo.value = valor ?? ''; if (q.type === 'money') { campo.inputMode = 'decimal'; campo.placeholder = 'Ex.: 2.500,00'; } if (q.type === 'number') { campo.min = q.config.min ?? 0; if (q.config.max) campo.max = q.config.max; } if (q.type === 'url') campo.placeholder = 'https://'; campo.maxLength = 1000; }
      campo.setAttribute('aria-label', q.prompt);
      corpo.append(campo);
      if (q.config.unit && ['number', 'money'].includes(q.type)) corpo.insertAdjacentHTML('beforeend', `<span class="cq-unidade">${esc(q.config.unit)}</span>`);
      const ler = () => { const v = campo.value.trim(); if (!v) return null; if (q.type === 'list') return v.split('\n').map(x => x.trim()).filter(Boolean); if (q.type === 'number') return Number(v); return v; };
      campo.addEventListener('input', () => { valor = ler(); if (valor !== null) especial = null; marcarEspeciais(); salvar(false); });
      campo.addEventListener('change', () => { valor = ler(); salvar(true); });
      var atualizar = () => marcarEspeciais();
    }

    // ---------- comprovação (fato x hipótese) ----------
    if (q.askEvidence) {
      const ev = document.createElement('div'); ev.className = 'cq-evidencia';
      ev.innerHTML = '<span>Como você sabe disso?</span>' + [['acho', 'É o que eu acho'], ['observo', 'Vejo no dia a dia'], ['dados', 'Tenho dados']].map(([id, t]) => `<button type="button" data-ev="${id}" aria-pressed="${evidencia === id}">${t}</button>`).join('');
      ev.addEventListener('click', e => { const b = e.target.closest('[data-ev]'); if (!b) return; evidencia = evidencia === b.dataset.ev ? null : b.dataset.ev; ev.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.ev === evidencia))); if (valor !== null || especial) salvar(); });
      el.append(ev);
    }

    // ---------- opções especiais ----------
    const esp = document.createElement('div'); esp.className = 'cq-especiais';
    const lista = q.specials || [];
    if (lista.length) {
      esp.innerHTML = lista.map(s => `<button type="button" data-esp="${s}" aria-pressed="${especial === s}">${esc(opts.especiais?.[s]?.emoji || '')} ${esc(opts.especiais?.[s]?.label || s)}</button>`).join('') +
        `<div class="cq-outro" ${especial === 'outro' ? '' : 'hidden'}><input maxlength="500" placeholder="Qual?" aria-label="Outra opção" value="${esc(outro)}"><button type="button" class="city-pill" data-outro-ok>Ok</button></div>`;
      esp.addEventListener('click', e => {
        const b = e.target.closest('[data-esp]');
        if (b) {
          const s = b.dataset.esp;
          if (especial === s) { especial = null; if (s === 'outro') outro = ''; marcarEspeciais(); salvar(); return; }
          especial = s;
          if (s !== 'outro') { valor = null; render(el, q, { value: null, special: s, other: '', evidence: evidencia, note: nota }, opts); salvar(true, true); return; }
          if (!MULTI(q)) valor = null;
          marcarEspeciais(); esp.querySelector('.cq-outro input').focus(); return;
        }
        if (e.target.closest('[data-outro-ok]')) { outro = esp.querySelector('.cq-outro input').value.trim(); if (outro) salvar(true, !MULTI(q)); }
      });
      esp.querySelector('.cq-outro input')?.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); esp.querySelector('[data-outro-ok]').click(); } });
      el.append(esp);
    }
    // o que o clique não resolve, a pessoa escreve (opcional, em toda pergunta)
    if (!['long', 'short', 'list'].includes(q.type)) {
      const palavras = document.createElement('details'); palavras.className = 'cq-palavras'; palavras.open = Boolean(nota);
      palavras.innerHTML = '<summary>✍️ Quer explicar com suas palavras? (opcional)</summary><textarea rows="2" maxlength="1000" placeholder="Escreva o que os botões não disseram"></textarea>';
      const area = palavras.querySelector('textarea'); area.value = nota;
      area.addEventListener('input', () => { nota = area.value.trim(); salvar(false); });
      area.addEventListener('change', () => { nota = area.value.trim(); salvar(true); });
      el.append(palavras);
    }
    function marcarEspeciais() {
      esp.querySelectorAll('[data-esp]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.esp === especial)));
      const o = esp.querySelector('.cq-outro'); if (o) o.hidden = especial !== 'outro';
    }
    marcarEspeciais();
    return { largo: largo(q), simples: SIMPLES(q) };
  }

  window.MaryCityPerguntas = { render, largo };
})();
