// MA RY OS · "Minha conta" no site público: entrar, criar conta de membro, ver conquistas e itens, sair ou excluir a conta.
// Acrescenta um item no menu Iniciar público e uma janela nova; não muda nada do que já existe.
(function maryConta() {
  const iniciar = () => {
    const raiz = document.querySelector('.pub-xp');
    const menu = raiz && raiz.querySelector('#pub-menu .xp-start-bottom');
    if (!raiz || !menu || raiz.querySelector('[data-ct-abrir]')) return Boolean(raiz);
    if (!document.querySelector('link[href^="/assets/conta.css"]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/assets/conta.css?v=1'; document.head.append(l); }

    const item = document.createElement('button');
    item.type = 'button'; item.className = 'ct-menu-item'; item.dataset.ctAbrir = '1';
    item.innerHTML = '<span class="xp-power" aria-hidden="true">👤</span>Minha conta';
    menu.prepend(item);

    const w = document.createElement('section');
    w.className = 'xp-window pub-win ct-janela'; w.id = 'xp-conta'; w.dataset.pub = 'conta'; w.hidden = true;
    w.setAttribute('aria-label', 'Minha conta');
    w.innerHTML = '<div class="xp-window-bar pub-win-bar"><strong>👤 Minha conta</strong><span class="pub-win-btns"><button type="button" data-ct-fechar aria-label="Fechar">×</button></span></div><div class="xp-window-content ct-corpo"></div>';
    raiz.append(w);
    const corpo = w.querySelector('.ct-corpo');
    const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
    const api = (p, b) => fetch(p, b ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) } : { cache: 'no-store' })
      .then(async r => { const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || 'Não deu certo. Tente de novo.'); return d; });

    function abrir() {
      document.querySelector('#pub-menu').hidden = true;
      document.querySelector('.pub-iniciar')?.setAttribute('aria-expanded', 'false');
      w.hidden = false;
      w.style.zIndex = '360000'; // por cima das janelas dos apps (que não podem mais tampar o cadastro)
      if (!w.dataset.posto) { const r = w.getBoundingClientRect(); w.style.left = Math.max(8, (innerWidth - r.width) / 2) + 'px'; w.style.top = Math.max(8, (innerHeight - 50 - r.height) / 2) + 'px'; w.dataset.posto = '1'; }
      render();
    }
    item.addEventListener('click', abrir);
    w.querySelector('[data-ct-fechar]').addEventListener('click', () => { w.hidden = true; });

    async function render() {
      corpo.replaceChildren(el('p', 'ct-carregando', 'Carregando…'));
      let conta = null;
      try { conta = (await api('/api/membro/eu')).conta; } catch {}
      corpo.replaceChildren();
      if (!conta) return formularios();
      const topo = el('div', 'ct-topo');
      topo.append(el('strong', '', 'Olá, ' + (conta.nome || 'você') + '!'));
      if (conta.papel === 'membro') topo.append(el('small', '', 'Conta de membro · ' + (conta.email || '')));
      else {
        const a = el('a', '', conta.papel === 'admin' ? 'Abrir a Central da MA RY' : 'Abrir a Área do Cliente'); a.href = '/cliente';
        topo.append(el('small', '', conta.papel === 'admin' ? 'Você está como administradora.' : 'Você está na sua conta de cliente.'), a);
      }
      corpo.append(topo);
      await colecao();
      const acoes = el('div', 'ct-acoes');
      const sair = el('a', 'ct-btn', 'Sair'); sair.href = '/sair';
      acoes.append(sair);
      if (conta.papel === 'membro') {
        const exc = el('button', 'ct-link', 'Excluir minha conta'); exc.type = 'button';
        exc.addEventListener('click', () => excluir(acoes));
        acoes.append(exc);
      }
      corpo.append(acoes);
    }

    async function colecao() {
      // Pontos MA RY dos joguinhos (podem virar desconto para fechar parceria; o valor do desconto quem define é a Mary)
      try {
        const pt = await fetch('/api/pontos', { cache: 'no-store' }).then(r => r.json());
        if (pt.conta) { const sp = el('section', 'ct-sec ct-pontos'); sp.append(el('h3', '', '✨ Pontos MA RY: ' + pt.saldo), el('p', '', 'Você ganha pontos jogando Stop, Forca, Milhão, Campo Minado, Jogo das Amigas, Anos 00 e Glitter Dance. Na hora de fechar uma parceria com a MA RY, seus pontos podem virar desconto: a Mary combina o valor com você.')); corpo.append(sp); }
      } catch {}
      if (!window.MaryConquistas) return;
      let e; try { e = await MaryConquistas.estado(); } catch { return; }
      const obtidas = e.conquistas.filter(q => q.obtida);
      const sec = el('section', 'ct-sec');
      sec.append(el('h3', '', `Conquistas (${obtidas.length} de ${e.conquistas.length})`));
      const grade = el('ul', 'ct-grade');
      for (const q of e.conquistas) {
        const li = el('li', q.obtida ? 'is-obtida' : '');
        li.title = q.obtida ? q.descricao : (q.secreta ? 'Conquista secreta' : q.descricao);
        li.append(el('span', 'ct-ico', q.obtida ? q.icone : (q.secreta ? '❔' : '🔒')), el('small', '', q.obtida || !q.secreta ? q.nome : '???'));
        grade.append(li);
      }
      sec.append(grade);
      const it = el('section', 'ct-sec');
      it.append(el('h3', '', 'Meus itens'));
      if (e.itens.length) {
        const ul = el('ul', 'ct-itens');
        e.itens.forEach(i => {
          const li = el('li', '', (i.icone ? i.icone + ' ' : '') + i.nome);
          if (i.tipo === 'acessorio-bichinho' && window.MaryApps?.usarAcessorio) {
            const b = el('button', 'ct-usar'); b.type = 'button';
            const marcar = () => { const em = MaryApps.acessorioEmUso() === i.id; b.textContent = em ? 'Tirar do bichinho' : 'Usar no bichinho'; b.setAttribute('aria-pressed', String(em)); };
            b.addEventListener('click', () => { MaryApps.usarAcessorio(MaryApps.acessorioEmUso() === i.id ? '' : i.id); ul.querySelectorAll('.ct-usar').forEach(x => x._marcar?.()); });
            b._marcar = marcar; marcar(); li.append(' ', b);
          }
          ul.append(li);
        });
        it.append(ul);
      }
      else it.append(el('p', 'ct-vazio', 'Nenhum item ainda. Conquistas destravam figurinhas e acessórios.'));
      const mi = el('section', 'ct-sec');
      mi.append(el('h3', '', 'Missões'));
      for (const m of e.missoes) {
        const box = el('div', 'ct-missao');
        box.append(el('strong', '', m.nome), el('p', '', m.descricao));
        const ol = el('ol', '');
        m.passos.forEach((p, i) => ol.append(el('li', m.feitos[i] ? 'is-feito' : '', (m.feitos[i] ? '✔ ' : '○ ') + p.texto)));
        box.append(ol); mi.append(box);
      }
      corpo.append(sec, it, mi);
    }

    function formularios() {
      const abas = el('div', 'ct-abas'); abas.setAttribute('role', 'tablist');
      const bEnt = el('button', 'is-on', 'Entrar'), bCad = el('button', '', 'Criar conta');
      [bEnt, bCad].forEach(b => { b.type = 'button'; b.setAttribute('role', 'tab'); abas.append(b); });
      const fEnt = el('form', 'ct-form'), fCad = el('form', 'ct-form'); fCad.hidden = true;
      fEnt.innerHTML = '<label>E-mail<input name="email" type="email" autocomplete="email" required maxlength="254"></label><label>Senha<input name="senha" type="password" autocomplete="current-password" required></label><button type="submit" class="ct-btn">Entrar</button><p class="ct-erro" role="alert"></p>';
      fCad.innerHTML = '<label>Nome que vai aparecer<input name="nome" required minlength="2" maxlength="40" autocomplete="nickname"></label><label>E-mail<input name="email" type="email" autocomplete="email" required maxlength="254"></label><label>Senha (10 caracteres ou mais)<input name="senha" type="password" autocomplete="new-password" required minlength="10" maxlength="200"></label><label class="ct-check"><input name="idade" type="checkbox" required> Tenho 13 anos ou mais.</label><label class="ct-check"><input name="aceite" type="checkbox" required> Li e aceito a <a href="/privacidade" target="_blank" rel="noopener">política de privacidade</a>.</label><button type="submit" class="ct-btn">Criar minha conta</button><p class="ct-erro" role="alert"></p>';
      const trocar = cad => { bEnt.classList.toggle('is-on', !cad); bCad.classList.toggle('is-on', cad); bEnt.setAttribute('aria-selected', !cad); bCad.setAttribute('aria-selected', cad); fEnt.hidden = cad; fCad.hidden = !cad; };
      bEnt.addEventListener('click', () => trocar(false)); bCad.addEventListener('click', () => trocar(true));
      const enviar = (f, fn) => f.addEventListener('submit', async ev => {
        ev.preventDefault();
        const erro = f.querySelector('.ct-erro'), btn = f.querySelector('[type=submit]');
        erro.textContent = ''; btn.disabled = true;
        try { await fn(new FormData(f)); location.reload(); }
        catch (e) { erro.textContent = e.message; btn.disabled = false; }
      });
      enviar(fEnt, d => api('/api/login', { email: d.get('email'), password: d.get('senha') }));
      enviar(fCad, d => api('/api/membro/cadastro', { nome: d.get('nome'), email: d.get('email'), senha: d.get('senha'), idade: d.get('idade') === 'on', aceite: d.get('aceite') === 'on' }));
      corpo.append(abas, fEnt, fCad);
      colecao();
    }

    function excluir(acoes) {
      if (acoes.querySelector('.ct-excluir')) return;
      const f = el('form', 'ct-form ct-excluir');
      f.innerHTML = '<p><strong>Excluir a conta apaga de vez</strong> seu nome, e-mail, conquistas e itens. Não dá para desfazer.</p><label>Confirme com sua senha<input name="senha" type="password" autocomplete="current-password" required></label><button type="submit" class="ct-btn ct-perigo">Excluir de vez</button><p class="ct-erro" role="alert"></p>';
      f.addEventListener('submit', async ev => {
        ev.preventDefault();
        const erro = f.querySelector('.ct-erro');
        try { await api('/api/membro/excluir', { senha: new FormData(f).get('senha') }); try { localStorage.removeItem('mary-conquistas-v1'); } catch {} location.href = '/'; }
        catch (e) { erro.textContent = e.message; }
      });
      acoes.after(f);
    }

    if (new URLSearchParams(location.search).get('conta') === '1') abrir();
    return true;
  };
  if (!iniciar()) { let n = 0; const t = setInterval(() => { if (iniciar() || ++n > 40) clearInterval(t); }, 150); }
})();
