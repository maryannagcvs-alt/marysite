// Cantinho das Crianças · administração (só a Mary): criar e cuidar das contas infantis e editar o banco
// de perguntas da The Mary City (modo infantil). Fala com /api/criancas/admin/* (o servidor confere que é a administradora).
(function () {
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  async function api(caminho, corpo) {
    const r = await fetch('/api/criancas/admin' + caminho, { method: corpo === undefined ? 'GET' : 'POST', cache: 'no-store',
      headers: corpo === undefined ? {} : { 'Content-Type': 'application/json' }, body: corpo === undefined ? undefined : JSON.stringify(corpo) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'Não foi possível concluir.');
    return d;
  }
  const data = iso => iso ? new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : 'nunca';
  const CSS = `.kad{font:13px Tahoma,sans-serif;color:#3a0a2c}.kad-abas{display:flex;gap:4px;border-bottom:2px solid #FB0790;margin-bottom:10px}.kad-abas button{all:unset;cursor:pointer;padding:6px 12px;border-radius:8px 8px 0 0;background:#ffe3f1}.kad-abas button[aria-selected=true]{background:#FB0790;color:#fff;font-weight:700}
  .kad-card{background:#fffdf6;border:1px solid #f3b6d8;border-radius:10px;padding:10px;margin-bottom:10px}.kad-card h3{margin:0 0 8px;font-size:14px;color:#B03D9F}
  .kad-form{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:8px;align-items:end}.kad-form label{display:grid;gap:3px;font-weight:700}.kad input,.kad select,.kad textarea{font:inherit;padding:5px 7px;border:1px solid #d9a8c8;border-radius:6px;background:#fff}
  .kad-bt{all:unset;cursor:pointer;padding:6px 12px;border-radius:999px;background:#FB0790;color:#fff;font-weight:700;text-align:center}.kad-bt.leve{background:#fff;color:#B03D9F;box-shadow:inset 0 0 0 1px #d9a8c8}.kad-bt.perigo{background:#fff;color:#b00045;box-shadow:inset 0 0 0 1px #b00045}
  .kad table{width:100%;border-collapse:collapse}.kad th,.kad td{text-align:left;padding:5px 6px;border-bottom:1px solid #f0d7e6;vertical-align:top}.kad th{background:#FEFFC7}
  .kad-msg{min-height:1.2em;font-weight:700}.kad-msg.erro{color:#b00045}.kad-msg.ok{color:#2e7d32}.kad-inativa{opacity:.55}.kad-acoes{display:flex;flex-wrap:wrap;gap:4px}
  .kad-bp{display:grid;grid-template-columns:200px 1fr;gap:10px;min-height:360px}.kad-bp-lista{display:grid;align-content:start;gap:4px}.kad-bp-lista button{all:unset;cursor:pointer;display:flex;align-items:center;gap:6px;padding:5px 6px;border-radius:8px;background:#fff;box-shadow:inset 0 0 0 1px #f0d7e6}.kad-bp-lista button.atual{box-shadow:inset 0 0 0 2px #FB0790}.kad-bp-av{display:inline-grid;place-items:center;width:30px;height:30px;border-radius:8px;background:#FEFFC7;overflow:hidden;font-size:18px}.kad-bp-av img{width:100%;height:100%;object-fit:cover}.kad-bp-n{margin-left:auto;background:#ffde00;border-radius:9px;padding:0 6px;font-weight:700}.kad-bp-on{width:8px;height:8px;border-radius:50%;background:#bbb}.kad-bp-on.on{background:#2ecc40}.kad-bp-conv{display:flex;flex-direction:column;border:1px solid #f0d7e6;border-radius:10px;background:#fff;min-height:360px}.kad-bp-log{flex:1;overflow:auto;max-height:340px;padding:8px;display:grid;gap:6px;align-content:start}.kad-bp-msg{max-width:80%;padding:6px 9px;border-radius:12px;background:#fff0f8}.kad-bp-msg.eu{justify-self:end;background:#FEFFC7}.kad-bp-msg small{display:block;color:#8a6a80;font-size:11px}.kad-bp-form{display:flex;gap:6px;padding:8px;border-top:1px solid #f0d7e6}.kad-bp-form textarea{flex:1;resize:none}.kad-amigos{display:flex;flex-wrap:wrap;gap:4px 12px}.kad-amigos label{font-weight:400!important;display:flex!important;gap:4px;align-items:center}
  .kad-ops{display:grid;gap:4px}.kad-ops label{display:flex;gap:6px;align-items:center;font-weight:400}.kad-ops input[type=text]{flex:1}.kad-dica{color:#7a4a6c;font-size:12px;margin:4px 0}`;
  window.MaryAppsRegistro.criancas = {
    montar(w) {
      const c = w.corpo; c.classList.add('kad');
      if (!document.getElementById('kad-css')) { const s = document.createElement('style'); s.id = 'kad-css'; s.textContent = CSS; document.head.append(s); }
      let info = null, aba = 'contas';
      c.innerHTML = `<div class="kad-abas" role="tablist"><button role="tab" data-aba="contas">👧 Contas</button><button role="tab" data-aba="bate-papo">💬 Bate-papo <b data-kad-total></b></button><button role="tab" data-aba="perguntas">❓ Perguntas</button><button role="tab" data-aba="sobre">ℹ️ Como funciona</button></div><p class="kad-msg" role="status"></p><div class="kad-corpo"></div>`;
      const corpo = c.querySelector('.kad-corpo'), msg = c.querySelector('.kad-msg');
      const avisar = (t, tipo = 'ok') => { msg.textContent = t; msg.className = 'kad-msg ' + tipo; };
      c.querySelector('.kad-abas').addEventListener('click', e => { const b = e.target.closest('[data-aba]'); if (b) { aba = b.dataset.aba; render(); } });
      async function render() {
        c.querySelectorAll('[data-aba]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.aba === aba)));
        try { info = await api(''); info.adultos = (await api('/adultos')).adultos; } catch (e) { corpo.innerHTML = `<p class="kad-msg erro">${esc(e.message)}</p>`; return; }
        if (aba === 'contas') return contas(); if (aba === 'perguntas') return perguntas(); if (aba === 'bate-papo') return batePapo(); sobre();
      }
      const opNiveis = sel => Object.entries(info.niveis).map(([n, t]) => `<option value="${n}" ${String(sel) === n ? 'selected' : ''}>${esc(t)}</option>`).join('');
      function contas() {
        corpo.innerHTML = `<div class="kad-card"><h3>Criar conta infantil</h3>
          <form class="kad-form" data-nova><label>Nome da criança<input name="nome" maxlength="40" required></label><label>Usuário (para entrar)<input name="usuario" maxlength="20" pattern="[a-z0-9._-]{3,20}" required placeholder="ex.: lucas"></label><label>Senha (mín. 6)<input name="senha" type="text" minlength="6" maxlength="200" required autocomplete="off"></label><label>Idade<select name="nivel">${opNiveis(1)}</select></label><button class="kad-bt" type="submit">Criar conta</button></form>
          <p class="kad-dica">A criança entra em <a href="/criancas" target="_blank" rel="noopener">/criancas</a> com o usuário e a senha. Não precisa de e-mail. Ela só vê os jogos e a The Mary City (modo infantil).</p></div>
          <div class="kad-card"><h3>Contas (${info.contas.length})</h3>${info.contas.length ? `<table><thead><tr><th>Criança · amigos liberados (podem ver o perfil e conversar)</th><th>Idade</th><th>Progresso</th><th>Último acesso</th><th></th></tr></thead><tbody>${info.contas.map(k => `<tr class="${k.ativo ? '' : 'kad-inativa'}" data-id="${k.id}"><td><span class="kad-bp-av">${k.foto ? `<img src="${esc(k.foto)}" alt="">` : esc(k.avatar)}</span> <b>${esc(k.nome)}</b><br><small>${esc(k.usuario)}${k.ativo ? '' : ' · pausada'}</small><div class="kad-amigos" data-amigos>${[...info.contas.filter(o => o.id !== k.id), ...info.adultos.map(o => ({ ...o, nome: '🧑 ' + o.nome }))].map(o => `<label><input type="checkbox" value="${o.id}" ${k.amigos.includes(o.id) ? 'checked' : ''}> ${esc(o.nome)}</label>`).join('') || '<small>Crie outra conta ou libere um adulto para marcar aqui.</small>'}</div></td><td><select data-nivel>${opNiveis(k.nivel)}</select></td><td>⭐ ${k.estrelas} · ✅ ${k.acertos}/${k.respondidas} · 🏅 ${k.conquistas}</td><td>${esc(data(k.ultimo_acesso))}</td><td class="kad-acoes"><button class="kad-bt leve" data-ver>Ver progresso</button><button class="kad-bt leve" data-senha>Nova senha</button><button class="kad-bt leve" data-ativo>${k.ativo ? 'Pausar' : 'Liberar'}</button><button class="kad-bt perigo" data-excluir>Excluir</button></td></tr>`).join('')}</tbody></table>` : '<p>Nenhuma conta ainda.</p>'}</div><div data-progresso></div>`;
        const f = corpo.querySelector('[data-nova]');
        f.addEventListener('submit', async e => {
          e.preventDefault();
          try { await api('/contas', { nome: f.nome.value, usuario: f.usuario.value.trim().toLowerCase(), senha: f.senha.value, nivel: Number(f.nivel.value) }); avisar(`Conta de ${f.nome.value} criada. Usuário: ${f.usuario.value.trim().toLowerCase()}`); render(); }
          catch (x) { avisar(x.message, 'erro'); }
        });
        corpo.querySelectorAll('tr[data-id]').forEach(tr => {
          const id = tr.dataset.id, k = info.contas.find(x => x.id === id);
          tr.querySelectorAll('[data-amigos] input').forEach(i => i.addEventListener('change', async () => { const lista = [...tr.querySelectorAll('[data-amigos] input:checked')].map(x => x.value); try { await api('/contas/' + id, { amigos: lista }); avisar('Amigos de ' + k.nome + ' atualizados.'); render(); } catch (x) { avisar(x.message, 'erro'); } }));
          tr.querySelector('[data-nivel]').addEventListener('change', async e => { try { await api('/contas/' + id, { nivel: Number(e.target.value) }); avisar('Idade atualizada.'); } catch (x) { avisar(x.message, 'erro'); } });
          tr.querySelector('[data-ativo]').addEventListener('click', async () => { try { await api('/contas/' + id, { ativo: !k.ativo }); avisar(k.ativo ? 'Conta pausada.' : 'Conta liberada.'); render(); } catch (x) { avisar(x.message, 'erro'); } });
          tr.querySelector('[data-senha]').addEventListener('click', async () => {
            const s = prompt(`Nova senha para ${k.nome} (mínimo 6 caracteres):`); if (s == null) return;
            try { await api('/contas/' + id, { senha: s }); avisar('Senha trocada.'); } catch (x) { avisar(x.message, 'erro'); }
          });
          tr.querySelector('[data-excluir]').addEventListener('click', async () => {
            if (!confirm(`Excluir a conta de ${k.nome}? As estrelas e respostas também serão apagadas e não dá para desfazer.`)) return;
            try { await api('/contas/' + id, { excluir: true }); avisar('Conta excluída.'); render(); } catch (x) { avisar(x.message, 'erro'); }
          });
          tr.querySelector('[data-ver]').addEventListener('click', async () => {
            const box = corpo.querySelector('[data-progresso]');
            try {
              const p = await api('/progresso/' + id);
              box.innerHTML = `<div class="kad-card"><h3>Progresso de ${esc(p.nome)}</h3><table><thead><tr><th>Matéria</th><th>Acertos</th><th>Respondidas</th></tr></thead><tbody>${info.materias.map(m => { const s = p.stats.porMateria[m.id] || {}; return `<tr><td>${m.emoji} ${esc(m.nome)}</td><td>${s.acertos || 0}</td><td>${s.respondidas || 0}</td></tr>`; }).join('')}</tbody></table>
                <p><b>Conquistas:</b> ${p.conquistas.filter(x => x.ganha).map(x => x.emoji + ' ' + esc(x.nome)).join(' · ') || 'nenhuma ainda'}</p>
                <p><b>Últimas respostas:</b></p><table><tbody>${p.ultimas.map(r => `<tr><td>${r.acertou ? '✅' : '❌'}</td><td>${esc(r.enunciado)}</td><td>${esc(data(r.criado_em))}</td></tr>`).join('') || '<tr><td>Nenhuma ainda.</td></tr>'}</tbody></table></div>`;
              box.scrollIntoView({ behavior: 'smooth' });
            } catch (x) { avisar(x.message, 'erro'); }
          });
        });
      }
      let filtro = { materia: '', nivel: '' };
      async function perguntas() {
        const qs = new URLSearchParams(Object.entries(filtro).filter(([, v]) => v)).toString();
        let lista; try { lista = (await api('/perguntas' + (qs ? '?' + qs : ''))).itens; } catch (e) { avisar(e.message, 'erro'); return; }
        const opMat = sel => info.materias.map(m => `<option value="${m.id}" ${sel === m.id ? 'selected' : ''}>${m.emoji} ${esc(m.nome)}</option>`).join('');
        corpo.innerHTML = `<div class="kad-card"><h3>Filtrar</h3><div class="kad-form"><label>Matéria<select data-f="materia"><option value="">Todas</option>${opMat(filtro.materia)}</select></label><label>Idade<select data-f="nivel"><option value="">Todas</option>${opNiveis(filtro.nivel)}</select></label><button class="kad-bt" data-nova-p>+ Nova pergunta</button></div>
          <p class="kad-dica">Matemática também tem contas geradas automaticamente (sempre certas). Perguntas desativadas não aparecem para as crianças. Atualidades: confira o fato e anote a fonte.</p></div>
          <div data-editor></div>
          <div class="kad-card"><h3>${lista.length} perguntas</h3><table><thead><tr><th>Pergunta</th><th>Certa</th><th>Idade</th><th></th></tr></thead><tbody>${lista.map(q => `<tr class="${q.ativo ? '' : 'kad-inativa'}" data-q="${esc(q.id)}"><td>${info.materias.find(m => m.id === q.materia)?.emoji || ''} ${esc(q.enunciado)}${q.editado ? ' <small>(editada)</small>' : ''}${q.fonte ? `<br><small>Fonte: ${esc(q.fonte)}</small>` : ''}</td><td>${esc(q.opcoes[q.correta])}</td><td>${esc(info.niveis[q.nivel])}</td><td class="kad-acoes"><button class="kad-bt leve" data-editar>Editar</button><button class="kad-bt leve" data-alternar>${q.ativo ? 'Desativar' : 'Ativar'}</button></td></tr>`).join('')}</tbody></table></div>`;
        corpo.querySelectorAll('[data-f]').forEach(s => s.addEventListener('change', () => { filtro[s.dataset.f] = s.value; perguntas(); }));
        const editor = corpo.querySelector('[data-editor]');
        function editar(q) {
          const ops = q ? [...q.opcoes] : ['', '', '', '']; while (ops.length < 4) ops.push('');
          editor.innerHTML = `<div class="kad-card"><h3>${q ? 'Editar pergunta' : 'Nova pergunta'}</h3><form data-form-p>
            <div class="kad-form"><label>Matéria<select name="materia">${opMat(q?.materia || filtro.materia || 'matematica')}</select></label><label>Idade<select name="nivel">${opNiveis(q?.nivel || filtro.nivel || 1)}</select></label></div>
            <label style="display:grid;gap:3px;margin-top:8px;font-weight:700">Pergunta<textarea name="enunciado" rows="2" maxlength="400" required>${esc(q?.enunciado || '')}</textarea></label>
            <p style="margin:8px 0 4px;font-weight:700">Alternativas (marque a certa; deixe em branco as que não usar)</p>
            <div class="kad-ops">${ops.slice(0, 5).map((o, i) => `<label><input type="radio" name="correta" value="${i}" ${q ? (q.correta === i ? 'checked' : '') : (i === 0 ? 'checked' : '')}><input type="text" name="op${i}" maxlength="160" value="${esc(o)}"></label>`).join('')}</div>
            <label style="display:grid;gap:3px;margin-top:8px;font-weight:700">Explicação (aparece depois da resposta)<input name="explicacao" maxlength="400" value="${esc(q?.explicacao || '')}"></label>
            <label style="display:grid;gap:3px;margin-top:8px;font-weight:700">Fonte (obrigatório em Atualidades)<input name="fonte" maxlength="300" value="${esc(q?.fonte || '')}"></label>
            <p class="kad-acoes" style="margin-top:10px"><button class="kad-bt" type="submit">Salvar</button><button class="kad-bt leve" type="button" data-cancelar>Cancelar</button></p></form></div>`;
          const fp = editor.querySelector('form');
          fp.querySelector('[data-cancelar]').addEventListener('click', () => { editor.innerHTML = ''; });
          fp.addEventListener('submit', async e => {
            e.preventDefault();
            const brutas = [0, 1, 2, 3, 4].map(i => fp['op' + i]?.value.trim() ?? '');
            const marcada = Number(fp.correta.value);
            if (!brutas[marcada]) { avisar('A alternativa marcada como certa está vazia.', 'erro'); return; }
            const opcoes = brutas.filter(Boolean), correta = opcoes.indexOf(brutas[marcada]);
            if (fp.materia.value === 'atualidades' && !fp.fonte.value.trim()) { avisar('Em Atualidades, anote a fonte do fato.', 'erro'); return; }
            try {
              await api('/perguntas' + (q ? '/' + encodeURIComponent(q.id) : ''), { materia: fp.materia.value, nivel: Number(fp.nivel.value), enunciado: fp.enunciado.value, opcoes, correta, explicacao: fp.explicacao.value, fonte: fp.fonte.value, ativo: q ? Boolean(q.ativo) : true });
              avisar('Pergunta salva.'); perguntas();
            } catch (x) { avisar(x.message, 'erro'); }
          });
          editor.scrollIntoView({ behavior: 'smooth' });
        }
        corpo.querySelector('[data-nova-p]').addEventListener('click', () => editar(null));
        corpo.querySelectorAll('tr[data-q]').forEach(tr => {
          const q = lista.find(x => x.id === tr.dataset.q);
          tr.querySelector('[data-editar]').addEventListener('click', () => editar(q));
          tr.querySelector('[data-alternar]').addEventListener('click', async () => { try { await api('/perguntas/' + encodeURIComponent(q.id), { ativo: !q.ativo }); perguntas(); } catch (x) { avisar(x.message, 'erro'); } });
        });
      }
      // bate-papo ao vivo da Mary com cada criança + as conversas entre elas (só leitura)
      async function batePapo() {
        corpo.innerHTML = `<div class="kad-card"><h3>Seu bate-papo</h3><p>Você conversa com as crianças e com os adultos liberados na mesma janela delas (botão "Bate-papo" no canto da tela). Elas veem você como "Tia Mary".</p><p><button class="kad-bt" data-bp-abrir>💬 Abrir o bate-papo</button></p></div>
          <div class="kad-card"><h3>Adultos no bate-papo</h3><p class="kad-dica">Libere uma conta de cliente (por exemplo, a mãe ou o pai). Depois marque, em Contas, com quais crianças ela pode conversar. Ela vê o bate-papo na Área do Cliente dela.</p>
            <form class="kad-form" data-adulto><label>E-mail da conta<input name="email" type="email" required placeholder="email@exemplo.com"></label><button class="kad-bt" type="submit">Liberar no bate-papo</button></form>
            ${info.adultos.length ? `<table><tbody>${info.adultos.map(x => `<tr><td>🧑 <b>${esc(x.nome)}</b><br><small>${esc(x.email)}</small></td><td>${x.criancas.map(id => esc(info.contas.find(k => k.id === id)?.nome || '')).filter(Boolean).join(', ') || '<small>nenhuma criança marcada ainda</small>'}</td><td><button class="kad-bt perigo" data-adulto-remover="${x.id}">Tirar do bate-papo</button></td></tr>`).join('')}</tbody></table>` : '<p>Nenhum adulto liberado.</p>'}</div>
          <div class="kad-card"><h3>Conversas entre as crianças</h3><div data-entre>Carregando…</div></div>`;
        corpo.querySelector('[data-bp-abrir]').addEventListener('click', () => window.MaryBatePapo ? window.MaryBatePapo.abrir() : avisar('Recarregue a página para o bate-papo aparecer.', 'erro'));
        const fa = corpo.querySelector('[data-adulto]');
        fa.addEventListener('submit', async e => { e.preventDefault(); try { await api('/adultos', { email: fa.email.value }); avisar('Adulto liberado. Agora marque as crianças em Contas.'); render(); } catch (x) { avisar(x.message, 'erro'); } });
        corpo.querySelectorAll('[data-adulto-remover]').forEach(bt => bt.addEventListener('click', async () => { if (!confirm('Tirar essa pessoa do bate-papo? As conversas continuam guardadas.')) return; try { await api('/adultos', { remover: bt.dataset.adultoRemover }); avisar('Adulto removido do bate-papo.'); render(); } catch (x) { avisar(x.message, 'erro'); } }));
        try { const e = await api('/chat'); const entre = e.itens.filter(x => x.de_usuario && x.para_usuario); corpo.querySelector('[data-entre]').innerHTML = entre.length ? `<table><tbody>${entre.map(x => `<tr><td>${esc(data(x.criado_em))}</td><td><b>${esc(x.de_nome)}</b> → ${esc(x.para_nome)}</td><td>${x.chamar ? '📳 chamou atenção' : esc(x.original)}</td></tr>`).join('')}</tbody></table>` : '<p>Nenhuma conversa entre elas ainda.</p>'; } catch {}
      }
      // contador de mensagens novas das crianças na aba
      const atualizarTotal = async () => { if (!c.isConnected) return clearInterval(tTotal); try { const d = await api('/bate-papo'); const el = c.querySelector('[data-kad-total]'); if (el) el.textContent = d.total ? '(' + d.total + ')' : ''; } catch {} };
      const tTotal = setInterval(atualizarTotal, 15000); atualizarTotal();
      function sobre() {
        corpo.innerHTML = `<div class="kad-card"><h3>Como funciona</h3><ul>
          <li>Cada criança tem conta própria (papel <b>criança</b>), criada só por você aqui. Ela entra em <a href="/criancas" target="_blank" rel="noopener">/criancas</a> com usuário e senha.</li>
          <li>Bate-papo: cada criança conversa com você (aparece como "Tia Mary") e só com os amigos que você marcar em Contas. Telefone, e-mail e links que elas escrevem ficam escondidos; aqui você vê todas as conversas.</li>
          <li>Logada, ela vê uma área de trabalho só com os jogos e a <b>The Mary City</b>. Projetos, contratos, financeiro, mensagens e as agentes de IA ficam bloqueados no servidor.</li>
          <li>The Mary City: ${info.materias.map(m => `${m.emoji} ${esc(m.nome)} no prédio ${esc(m.local)}`).join(' · ')}.</li>
          <li>Idades: ${Object.values(info.niveis).map(esc).join(' · ')}. Você pode mudar a idade de cada criança quando quiser.</li>
          <li>Estrelas: 10 por pergunta acertada pela primeira vez, 3 quando repete, até 400 por dia; os jogos também dão estrelas (com limite diário). As estrelas não são pontos MA RY.</li>
          <li>Abrindo <a href="/criancas" target="_blank" rel="noopener">/criancas</a> logada como você, a cidade abre em <b>prévia</b>: dá para testar qualquer idade e nada é salvo.</li></ul></div>`;
      }
      render();
    },
  };
})();
