// Central da MA RY: Biblioteca de Winks (upload, prévia, categorias, ativar/desativar, IA, teste de SWF e sons).
(function winksAdmin() {
  const box = document.getElementById('central-winks');
  if (!box || !window.MaryWinks) return;
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  async function api(path, body) {
    const opt = body === undefined ? {} : body instanceof FormData ? { method: 'POST', body } : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
    const r = await fetch('/api/' + path, opt); const d = await r.json().catch(() => ({})); if (!r.ok) throw Error(d.error || 'Erro'); return d;
  }
  const TIPO = { nativo: 'Original MA RY', imagem: 'Imagem animada', video: 'Vídeo', swf: 'Flash (SWF)' };
  const TESTE = { pendente: 'Teste pendente', ok: 'Funcionou no Ruffle', falhou: 'Não funcionou', nao_se_aplica: '' };
  const SONS = [['som-mensagem', 'somMensagem', 'Nova mensagem', 'toca quando chega mensagem no chat'], ['som-atencao', 'somAtencao', 'Chamar atenção', 'toca quando a Nena ou a Nany chamam atenção'], ['som-inicio', 'somInicio', 'Inicialização', 'toca na tela de boas-vindas do XP'], ['som-saida', 'somSaida', 'Saída (logoff)', 'toca ao sair da Área do Cliente'], ['som-online', 'somOnline', 'Nena acabou de entrar', 'toca no aviso que sobe no canto da tela do site']];
  let dados = null, aberto = null;

  async function load() {
    try { dados = await api('winks-admin'); } catch (e) { box.textContent = e.message; return; }
    MaryWinks.load(true);
    draw();
  }
  function draw() {
    const { items, categorias, config } = dados;
    box.innerHTML = `<div class="wka">
      <section class="wka-lista"><div class="wka-topo"><strong>${items.length} winks</strong><label class="wka-chave"><input type="checkbox" data-cfg-scraps ${config.scraps ? 'checked' : ''}> Permitir winks nos recados (passam pela aprovação)</label></div>
        <div class="wka-grid">${items.map(w => `<article class="wka-item ${w.ativo ? '' : 'is-off'}" data-id="${esc(w.id)}">
          <button type="button" class="wka-thumb" data-previa="${esc(w.id)}" title="Ver prévia">${MaryWinks.thumb(w)}</button>
          <div class="wka-info"><strong>${esc(w.nome)}</strong><small>${esc(TIPO[w.tipo])} · ${esc(w.categoria)}${w.intenso ? ' · intenso' : ''}${w.som ? ' · com som' : ''}</small>
            ${w.tipo === 'swf' ? `<small class="wka-teste t-${esc(w.swfTeste)}">${esc(TESTE[w.swfTeste])}</small>` : ''}
            <label><input type="checkbox" data-campo="ativo" ${w.ativo ? 'checked' : ''} ${w.tipo === 'swf' && w.swfTeste !== 'ok' ? 'disabled' : ''}> Ativo</label>
            <label title="${w.intenso ? 'Winks intensos não vão para as assistentes' : ''}"><input type="checkbox" data-campo="ia" ${w.ia ? 'checked' : ''} ${w.intenso ? 'disabled' : ''}> Nena e Nany podem usar</label>
            <button type="button" class="wka-link" data-editar="${esc(w.id)}">Editar</button></div></article>`).join('')}</div></section>
      <aside class="wka-lado"><div class="wka-palco" data-palco><span>Clique num wink para ver a prévia</span></div><div data-editor></div>
        <details class="wka-box" ${items.some(w => w.tipo !== 'nativo') ? '' : 'open'}><summary>Cadastrar wink</summary>
          <form class="wka-form" data-novo>
            <label>Nome<input name="nome" maxlength="60" required></label>
            <label>Categoria<select name="categoria">${categorias.map(c => `<option>${esc(c)}</option>`).join('')}</select></label>
            <label>Animação<input type="file" name="arquivo" required accept=".gif,.webp,.png,.mp4,.webm,.swf,image/gif,image/webp,image/png,video/mp4,video/webm,application/x-shockwave-flash"><small>GIF, WebP, PNG animado, MP4, WebM (até 20 MB) ou SWF antigo (até 8 MB).</small></label>
            <label>Som (opcional)<input type="file" name="som" accept="audio/*"></label>
            <label>Duração (segundos)<input type="number" name="duracao" min="1" max="15" step="0.5" value="4"></label>
            <label class="wka-check"><input type="checkbox" name="intenso" value="1"> Efeito intenso (pisca ou treme a tela)</label>
            <label>Licença ou autorização<textarea name="licenca" maxlength="500" required placeholder="Ex.: criei eu mesma; comprei no site X (licença comercial); autorizado por Fulano em 10/11/2026"></textarea></label>
            <label class="wka-check"><input type="checkbox" name="autorizado" value="sim" required> Tenho direito de usar esta animação (e o som) no site da MA RY.</label>
            <button>Enviar</button><p class="wka-status" role="status"></p></form></details>
        <details class="wka-box"><summary>Sons do sistema</summary>
          ${SONS.map(([rota, chave, titulo, desc]) => `<form class="wka-form wka-som" data-som="${rota}"><strong>${titulo}</strong><small>${desc}. ${config[chave] ? `Atual: <b>${esc(config[chave].nome)}</b> · ${esc(config[chave].licenca)}` : 'Hoje: som próprio da MA RY, gerado no navegador.'}</small>
            <input type="file" name="som" accept="audio/*" ${config[chave] ? '' : 'required'}><input name="licenca" maxlength="500" placeholder="Licença ou autorização de uso">
            <label class="wka-check"><input type="checkbox" name="autorizado" value="sim"> Tenho direito de usar este som.</label>
            <span><button>Salvar som</button>${config[chave] ? '<button type="button" data-remover-som>Voltar ao som próprio</button>' : ''}<button type="button" data-ouvir="${rota}">Ouvir</button></span></form>`).join('')}
        </details>
        <p class="wka-nota">Use só animações e sons com licença ou autorização. Arquivos SWF rodam no Ruffle dentro de uma área isolada, sem acesso ao site nem à internet, e só podem ser ativados depois do teste.</p></aside></div>`;
  }
  const status = (t, el = box.querySelector('.wka-status')) => { if (el) el.textContent = t; };

  function editor(w) {
    const ed = box.querySelector('[data-editor]');
    if (!w) { ed.innerHTML = ''; return; }
    ed.innerHTML = `<form class="wka-box wka-form" data-editar-form="${esc(w.id)}"><strong>Editar: ${esc(w.nome)}</strong>
      <label>Nome<input name="nome" maxlength="60" value="${esc(w.nome)}"></label>
      <label>Categoria<select name="categoria">${dados.categorias.map(c => `<option ${c === w.categoria ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
      <label>Ordem<input type="number" name="ordem" value="${esc(w.ordem)}"></label>
      <label class="wka-check"><input type="checkbox" name="intenso" ${w.intenso ? 'checked' : ''}> Efeito intenso</label>
      <label>Licença<textarea name="licenca" maxlength="500">${esc(w.licenca)}</textarea></label>
      ${w.tipo === 'swf' ? `<div class="wka-swf"><p>Teste do SWF no Ruffle: veja se a animação aparece e se comporta bem.</p><iframe src="/winks/swf/${esc(w.id)}" sandbox="allow-scripts" referrerpolicy="no-referrer" title="Teste do SWF"></iframe><span><button type="button" data-teste="ok">Funcionou</button><button type="button" data-teste="falhou">Não funcionou</button></span></div>` : ''}
      <span><button>Salvar</button><button type="button" data-excluir class="danger">${w.tipo === 'nativo' ? 'Desativar' : 'Excluir'}</button><button type="button" data-fechar-editor>Fechar</button></span><p class="wka-status" role="status"></p></form>`;
  }

  box.addEventListener('click', async e => {
    const prev = e.target.closest('[data-previa]'), ed = e.target.closest('[data-editar]'), teste = e.target.closest('[data-teste]'), exc = e.target.closest('[data-excluir]'), ouvir = e.target.closest('[data-ouvir]'), rem = e.target.closest('[data-remover-som]');
    try {
      if (prev) { const w = dados.items.find(x => x.id === prev.dataset.previa); MaryWinks.play({ ...w, arquivo: w.arquivo }, box.querySelector('[data-palco]'), { force: true, local: true }); }
      else if (ed) { aberto = ed.dataset.editar; editor(dados.items.find(x => x.id === aberto)); box.querySelector('[data-editor]').scrollIntoView({ block: 'nearest' }); }
      else if (e.target.closest('[data-fechar-editor]')) { aberto = null; editor(null); }
      else if (teste) { await api(`winks-admin/${aberto}/teste`, { resultado: teste.dataset.teste }); await load(); }
      else if (exc) { const w = dados.items.find(x => x.id === aberto); if (!confirm(w.tipo === 'nativo' ? 'Desativar este wink?' : 'Excluir este wink e o arquivo dele? Não dá para desfazer.')) return; await api(`winks-admin/${aberto}/excluir`, {}); aberto = null; await load(); }
      else if (ouvir) {
        const chave = SONS.find(s => s[0] === ouvir.dataset.ouvir)[1];
        if (dados.config[chave]) new Audio('/api/winks/' + ouvir.dataset.ouvir + '?t=' + Date.now()).play().catch(() => {});
        else if (chave === 'somMensagem') MaryWinks.messageSound(); else if (chave === 'somInicio') MaryWinks.startupSound(); else if (chave === 'somSaida') MaryWinks.shutdownSound(); else MaryChat?.wink?.({ name: 'Nany', avatar: '/assets/nany.png' });
      }
      else if (rem) { const f = rem.closest('form'); const fd = new FormData(); fd.set('remover', '1'); await api('winks-admin/' + f.dataset.som, fd); await load(); }
    } catch (error) { alert(error.message); }
  });
  box.addEventListener('change', async e => {
    const c = e.target.closest('[data-campo]'), scr = e.target.closest('[data-cfg-scraps]');
    try {
      if (c) { await api('winks-admin/' + c.closest('[data-id]').dataset.id, { [c.dataset.campo]: c.checked }); await load(); }
      if (scr) { await api('winks-admin/config', { scraps: scr.checked }); await load(); }
    } catch (error) { alert(error.message); load(); }
  });
  box.addEventListener('submit', async e => {
    e.preventDefault(); const f = e.target;
    const st = f.querySelector('.wka-status');
    try {
      if (f.matches('[data-novo]')) { status('Enviando…', st); const r = await api('winks-admin', new FormData(f)); await load(); alert(r.aviso); }
      else if (f.matches('[data-som]')) { const fd = new FormData(f); if (!fd.get('som')?.size) throw Error('Escolha o arquivo de som.'); await api('winks-admin/' + f.dataset.som, fd); await load(); }
      else if (f.dataset.editarForm) { const d = Object.fromEntries(new FormData(f)); await api('winks-admin/' + f.dataset.editarForm, { nome: d.nome, categoria: d.categoria, ordem: d.ordem, licenca: d.licenca, intenso: Boolean(d.intenso) }); await load(); aberto = null; }
    } catch (error) { if (st) status(error.message, st); else alert(error.message); }
  });
  document.addEventListener('click', e => { if (e.target.closest('[data-xp-action="winks"]')) load(); });
})();
