// Escola MA RY · The Mary City. Pergunta do lugar: "Como eu devo fazer?"
// Lê /api/escola/:projeto. O cliente estuda, marca passos, conclui e envia stories/vídeos para revisão
// (envio pela rota de arquivos do projeto, marcado "para revisão"). A MA RY escreve, publica e dá feedback aqui mesmo.
(() => {
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dmy = iso => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; };
  const NOME = { orientacao: 'Orientações para você', treinamento: 'Treinamentos', feedback: 'Feedback individual' };
  let el, dados, projeto, opcoes = {}, ocupado = false, editando = null;

  async function api(body) {
    const r = await fetch('/api/escola/' + encodeURIComponent(projeto), body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : { cache: 'no-store' });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw Error(d.error || 'Não foi possível abrir a Escola.');
    dados = d; return d;
  }
  const midia = a => !a ? '' : /^image\//.test(a.mime) ? `<img class="esc-midia" src="${esc(a.url)}" alt="">` : /^(video|audio)\//.test(a.mime) ? `<video class="esc-midia" src="${esc(a.url)}" controls preload="metadata"></video>` : `<a class="esc-link" href="${esc(a.url)}" target="_blank" rel="noopener">Abrir ${esc(a.nome)} ↗</a>`;
  function cartao(i) {
    const feitos = i.passos.filter(p => p.feito).length;
    return `<li class="esc-item${i.concluido_em ? ' feito' : ''}${!i.publicado ? ' rascunho' : ''}">
      <div class="esc-cab"><strong>${esc(i.titulo)}</strong>${i.geral ? '<span class="esc-tag">para todos</span>' : ''}${!i.publicado ? '<span class="esc-tag">rascunho: o cliente não vê</span>' : ''}${i.concluido_em ? `<span class="esc-tag ok">concluído ${dmy(i.concluido_em)}</span>` : ''}</div>
      ${i.texto ? `<p>${esc(i.texto).replace(/\n/g, '<br>')}</p>` : ''}${midia(i.arquivo)}${i.link ? `<a class="esc-link" href="${esc(i.link)}" target="_blank" rel="noopener">Abrir o material ↗</a>` : ''}
      ${i.passos.length ? `<ol class="esc-passos">${i.passos.map((p, n) => `<li><label><input type="checkbox" data-passo="${esc(i.id)}" data-n="${n}"${p.feito ? ' checked' : ''}${dados.podeMarcar && !i.concluido_em ? '' : ' disabled'}> ${esc(p.t)}</label></li>`).join('')}</ol><small>${feitos} de ${i.passos.length} passos</small>` : ''}
      <div class="esc-acoes">${dados.admin ? `<button type="button" class="aca-btn" data-editar="${esc(i.id)}">Editar</button>` : dados.podeMarcar && i.tipo !== 'feedback' && !i.concluido_em ? `<button type="button" class="aca-btn" data-concluir="${esc(i.id)}">Concluí</button>` : dados.podeMarcar && i.tipo === 'feedback' && !i.visto_em ? `<button type="button" class="aca-btn" data-visto="${esc(i.id)}">Li o feedback</button>` : ''}</div></li>`;
  }
  function formulario(i) {
    const envios = dados.envios || [];
    return `<form class="esc-form" data-form-escola><input type="hidden" name="id" value="${esc(i?.id || '')}">
      <label>Tipo<select name="tipo">${Object.entries({ orientacao: 'Orientação personalizada', treinamento: 'Treinamento', feedback: 'Feedback individual' }).map(([k, n]) => `<option value="${k}"${(i?.tipo || 'orientacao') === k ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      <label>Título<input name="titulo" required maxlength="160" value="${esc(i?.titulo || '')}"></label>
      <label>Texto<textarea name="texto" rows="4">${esc(i?.texto || '')}</textarea></label>
      <label>Link de material (https)<input name="link" type="url" value="${esc(i?.link || '')}"></label>
      <label>Passos (um por linha)<textarea name="passos" rows="3">${esc((i?.passos || []).map(p => p.t).join('\n'))}</textarea></label>
      <label>Material avaliado (feedback)<select name="arquivo_id"><option value="">—</option>${envios.map(f => `<option value="${esc(f.id)}"${i?.arquivo?.id === f.id ? ' selected' : ''}>${esc(f.nome)} · ${dmy(f.em)}</option>`).join('')}</select></label>
      <label class="esc-check"><input type="checkbox" name="geral"${i?.geral ? ' checked' : ''}> Treinamento para todos os clientes</label>
      <label class="esc-check"><input type="checkbox" name="publicado"${i?.publicado ? ' checked' : ''}> Publicar (o cliente passa a ver)</label>
      <div class="esc-acoes"><button class="aca-btn">Salvar</button>${i ? '<button type="button" class="aca-btn" data-cancelar>Cancelar</button>' : ''}</div></form>`;
  }
  function desenhar() {
    const c = el.querySelector('#esc-conteudo'), d = dados;
    const grupos = ['orientacao', 'treinamento', 'feedback'].map(t => [t, d.itens.filter(i => i.tipo === t)]).filter(([, l]) => l.length);
    const prog = d.progresso.total ? Math.round(d.progresso.concluidos / d.progresso.total * 100) : 0;
    c.innerHTML = `${d.progresso.total ? `<div class="esc-progresso"><span>Seu progresso: <b>${d.progresso.concluidos} de ${d.progresso.total}</b></span><i style="width:${prog}%"></i></div>` : ''}
      ${grupos.length ? grupos.map(([t, l]) => `<section class="aca-aparelho"><h2>${esc(NOME[t])} <b>${l.length}</b></h2><ul class="esc-lista">${l.map(cartao).join('')}</ul></section>`).join('') : `<div class="aca-vazio"><p>${d.admin ? 'Nada publicado para este cliente ainda.' : 'Ainda não há aulas para você. Quando a MA RY publicar uma orientação ou treinamento, aparece aqui.'}</p></div>`}
      <section class="aca-aparelho"><h2>Revisão de stories e vídeos</h2>
        ${d.podeMarcar ? `<form class="esc-envio" data-envio><label>Envie um story ou vídeo para a MA RY revisar<input type="file" name="arquivo" accept="image/*,video/*" required></label><button class="aca-btn">Enviar para revisão</button></form>` : ''}
        <ul class="esc-lista">${(d.envios || []).map(f => `<li class="esc-item"><div class="esc-cab"><strong>${esc(f.nome)}</strong><span class="esc-tag${f.feedback ? ' ok' : ''}">${f.feedback ? 'com feedback' : 'aguardando revisão'}</span></div>${midia(f)}<small>enviado em ${dmy(f.em)}</small>${d.admin && !f.feedback ? `<div class="esc-acoes"><button type="button" class="aca-btn" data-feedback="${esc(f.id)}">Escrever feedback</button></div>` : ''}</li>`).join('') || '<li class="aca-vazio">Nenhum material enviado.</li>'}</ul></section>
      ${d.admin ? `<section class="aca-aparelho"><h2>${editando && editando !== 'novo' ? 'Editar' : 'Nova orientação, treinamento ou feedback'}</h2>${formulario(editando && editando !== 'novo' ? d.itens.find(i => i.id === editando) : (editando === 'novo' ? null : null))}</section>` : ''}`;
  }
  function aviso(t) { const b = el.querySelector('#esc-aviso'); b.textContent = t; b.hidden = false; clearTimeout(b._t); b._t = setTimeout(() => (b.hidden = true), 5000); }
  async function agir(fn, msg) { if (ocupado) return; ocupado = true; try { await fn(); desenhar(); if (msg) aviso(msg); opcoes.aoMudar?.(); } catch (e) { aviso(e.message); } finally { ocupado = false; } }

  function montar() {
    el = document.createElement('section');
    el.className = 'aca esc'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Escola MA RY');
    el.innerHTML = `<header class="aca-topo"><div class="aca-placa esc-placa"><span aria-hidden="true">🎓</span><div><h1>Escola MA RY</h1><p>Como eu devo fazer?</p></div></div>
      <button type="button" class="city-pill" data-esc-fechar>Voltar à cidade</button></header>
      <p class="aca-sobre">Orientações feitas para você, treinamentos e o retorno da MA RY sobre o que você grava. Marque os passos conforme for fazendo.</p>
      <div id="esc-conteudo" class="aca-conteudo"><p class="aca-vazio">Abrindo a sala…</p></div><div class="aca-aviso" id="esc-aviso" role="status" hidden></div>`;
    el.addEventListener('click', e => {
      if (e.target.closest('[data-esc-fechar]')) return fechar();
      const t = e.target.closest('button'); if (!t) return;
      if (t.dataset.concluir) return agir(() => api({ kind: 'concluir', item: t.dataset.concluir }), 'Concluído! A MA RY foi avisada. 🎓');
      if (t.dataset.visto) return agir(() => api({ kind: 'visto', item: t.dataset.visto }), 'Anotado.');
      if (t.dataset.editar) { editando = t.dataset.editar; desenhar(); el.querySelector('[data-form-escola] [name=titulo]')?.focus(); return; }
      if (t.dataset.feedback) { editando = 'novo'; desenhar(); const f = el.querySelector('[data-form-escola]'); f.tipo.value = 'feedback'; f.arquivo_id.value = t.dataset.feedback; f.titulo.focus(); return; }
      if (t.hasAttribute('data-cancelar')) { editando = null; desenhar(); }
    });
    el.addEventListener('change', e => { const p = e.target.closest('[data-passo]'); if (p) agir(() => api({ kind: 'passo', item: p.dataset.passo, indice: Number(p.dataset.n), feito: p.checked })); });
    el.addEventListener('submit', e => {
      e.preventDefault();
      const f = e.target;
      if (f.matches('[data-form-escola]')) {
        const d = Object.fromEntries(new FormData(f)); d.geral = f.geral.checked; d.publicado = f.publicado.checked; if (!d.id) delete d.id;
        return agir(async () => { await api({ kind: 'salvar', ...d }); editando = null; }, d.publicado ? 'Publicado para o cliente.' : 'Salvo como rascunho.');
      }
      if (f.matches('[data-envio]')) {
        const fd = new FormData(); fd.set('file', f.arquivo.files[0]); fd.set('revisao', '1');
        return agir(async () => { const r = await fetch('/api/upload/' + encodeURIComponent(projeto), { method: 'POST', body: fd }); const j = await r.json().catch(() => ({})); if (!r.ok) throw Error(j.error || 'Não foi possível enviar.'); await api(); }, 'Enviado! A MA RY vai revisar e responder aqui.');
      }
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && el.isConnected && !el.hidden) fechar(); });
  }
  function fechar() { if (el) el.hidden = true; }

  window.MaryCityEscola = {
    async open(o) {
      opcoes = o; projeto = o.projectId; editando = null;
      if (!el) montar();
      (o.root.querySelector('.city-shell') || o.root).append(el);
      el.hidden = false;
      try { await api(); desenhar(); } catch (e) { el.querySelector('#esc-conteudo').innerHTML = `<p class="aca-vazio">${esc(e.message)}</p>`; }
    },
  };
})();
