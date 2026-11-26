// Briefing.exe: entrevista guiada (sem IA por enquanto) que organiza o desafio de um negócio num briefing editável.
// Não recomenda serviços: só entende o problema. Nada sai do navegador até a pessoa clicar em "Enviar para a MA RY".
// O envio usa o mesmo caminho dos pedidos de contato das comunidades (vira um lead na Central).
(function () {
  const L = document.createElement('link'); L.rel = 'stylesheet'; L.href = '/assets/apps/marca.css?v=1'; if (!document.querySelector('link[href^="/assets/apps/marca.css"]')) document.head.append(L);
  const PASSOS = [
    ['nome', 'Como posso te chamar?', 'Seu nome', true],
    ['negocio', 'Prazer, {nome}! Me conta do seu negócio: qual o nome e o que ele faz?', 'ex.: Doceria da Ana, bolos e doces por encomenda'],
    ['problema', 'Qual é o principal problema ou desafio que você quer resolver agora?', 'Conte com suas palavras, sem pressa.'],
    ['contexto', 'Há quanto tempo isso acontece? Já tentaram alguma coisa para resolver?', 'O que funcionou e o que não funcionou'],
    ['objetivos', 'Se tudo der certo, o que muda daqui a uns 6 meses?', 'ex.: mais pedidos, menos retrabalho, marca mais reconhecida'],
    ['publico', 'Quem é o seu cliente? Como você descreveria essas pessoas?', 'Idade, região, o que valorizam, como chegam até você'],
    ['desafios', 'O que pode atrapalhar? (prazo, orçamento, equipe, tempo…)', 'Pode ser sincero, isso ajuda muito'],
    ['necessidades', 'Do que você acha que precisa? Pode ser "não sei", tudo bem.', 'Sem termos técnicos, do seu jeito'],
    ['expectativas', 'Por último: tem algum prazo ou expectativa sobre o resultado?', 'ex.: lançar em março, ver resultado em 3 meses'],
  ];
  const TITULOS = { negocio: 'Negócio', problema: 'Problema principal', contexto: 'Contexto', objetivos: 'Objetivos', publico: 'Público-alvo', desafios: 'Desafios', necessidades: 'Necessidades', expectativas: 'Prazos e expectativas' };
  const OK = ['Anotado. 📝', 'Entendi.', 'Faz sentido.', 'Obrigada por contar.', 'Certo, anotei.', 'Isso ajuda bastante.'];

  window.MaryAppsRegistro.briefing = {
    temAlteracao: () => false,
    montar(w, { evento, el }) {
      const c = w.corpo; c.classList.add('bf');
      const quiz = window.MaryMarca?.ler('quiz'), diag = window.MaryMarca?.ler('diagnostico');
      const r = {}; let i = -1;
      c.innerHTML = `<div class="bf-topo"><span aria-hidden="true">📋</span><div><strong>Briefing.exe — Assistente de entendimento</strong><small>Vamos entender o seu desafio antes de falar em solução.</small></div></div>
        <div class="bf-conversa" aria-live="polite"></div><div class="bf-entrada"></div>`;
      const conversa = c.querySelector('.bf-conversa'), entrada = c.querySelector('.bf-entrada');
      const fala = (txt, quem = 'mary') => { const m = el('div', 'bf-msg de-' + quem, txt); conversa.append(m); conversa.scrollTop = conversa.scrollHeight; };
      fala('Olá! Eu sou o Briefing.exe. 💾 Vou fazer algumas perguntas para organizar o seu desafio num briefing. No final você revisa tudo, pode editar e decide se quer enviar para a MA RY.');
      fala('⚠️ Não escreva senhas, dados de cartão ou documentos aqui. Só o que for preciso para entender o seu negócio.');
      // reaproveitar quiz/diagnóstico, só com autorização
      if (quiz || diag) {
        const box = el('div', 'bf-msg de-mary');
        box.innerHTML = 'Vi que você já fez ' + [quiz && 'o quiz', diag && 'o diagnóstico'].filter(Boolean).join(' e ') + ' neste navegador. ';
        const lb = el('label', 'mk-consent'); const ck = el('input'); ck.type = 'checkbox'; ck.dataset.reusar = '1';
        lb.append(ck, document.createTextNode(' Quero usar esses resultados no meu briefing.')); box.append(lb); conversa.append(box);
      }
      const proximo = () => {
        i++;
        if (i >= PASSOS.length) return final();
        const [id, perg, dica, obrig] = PASSOS[i];
        fala(perg.replace('{nome}', r.nome || ''));
        entrada.innerHTML = '';
        const campo = el(id === 'nome' ? 'input' : 'textarea'); campo.maxLength = id === 'nome' ? 80 : 800; campo.placeholder = dica; if (campo.tagName === 'TEXTAREA') campo.rows = 3;
        campo.setAttribute('aria-label', perg.replace('{nome}', r.nome || ''));
        const rod = el('div', 'bf-rodape'); rod.append(el('small', '', `Pergunta ${i + 1} de ${PASSOS.length}`));
        const bt = el('span', 'mk-acoes');
        if (!obrig) { const pular = el('button', 'mk-btn2', 'Pular'); pular.type = 'button'; pular.addEventListener('click', () => { fala('(pulou)', 'pessoa'); proximo(); }); bt.append(pular); }
        const ir = el('button', 'os-btn', 'Responder'); ir.type = 'button'; bt.append(ir); rod.append(bt);
        const responder = () => {
          const v = campo.value.trim();
          if (!v) { campo.focus(); return; }
          r[id] = v; fala(v, 'pessoa');
          if (i < PASSOS.length - 1 && id !== 'nome') fala(OK[i % OK.length]);
          proximo();
        };
        ir.addEventListener('click', responder);
        campo.addEventListener('keydown', e => { if (e.key === 'Enter' && (campo.tagName === 'INPUT' || e.ctrlKey)) { e.preventDefault(); responder(); } });
        entrada.append(campo, rod); campo.focus();
      };
      const final = () => {
        const reusar = c.querySelector('[data-reusar]')?.checked;
        fala(`Pronto, ${r.nome}! Organizei tudo abaixo. Revise, ajuste o que quiser e escolha o que fazer.`);
        entrada.innerHTML = '';
        const f = el('form', 'bf-final');
        f.innerHTML = Object.entries(TITULOS).map(([k, t]) => `<label>${t}<textarea name="${k}" rows="2" maxlength="800">${(r[k] || '').replace(/</g, '&lt;')}</textarea></label>`).join('') +
          (reusar ? `<label>Resultados do quiz e do diagnóstico<textarea name="extras" rows="4" maxlength="1500">${[quiz?.texto, diag?.texto].filter(Boolean).join('\n\n').replace(/</g, '&lt;')}</textarea></label>` : '') +
          `<div class="mk-acoes"><button type="button" class="mk-btn2" data-a="copiar">Copiar briefing</button><button type="button" class="mk-btn2" data-a="baixar">Baixar .txt</button></div>
          <fieldset class="mk-form"><legend>Enviar para a MA RY</legend>
            <label>Seu e-mail para resposta <input name="email" type="email" required maxlength="254" autocomplete="email"></label>
            <label class="mk-consent"><input type="checkbox" name="ok" required> Autorizo enviar este briefing para a MA RY me responder por e-mail.</label>
            <input name="website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px">
            <button type="submit" class="os-btn">Enviar para a MA RY 💌</button><p class="os-notas-msg" role="status"></p></fieldset>`;
        entrada.append(f);
        const texto = () => { const d = new FormData(f); return `BRIEFING — ${r.nome}\n` + Object.entries(TITULOS).map(([k, t]) => `\n${t}:\n${String(d.get(k) || '—').trim()}`).join('\n') + (d.get('extras') ? `\n\nQuiz/diagnóstico:\n${d.get('extras')}` : '') + '\n\n(Gerado pelo Briefing.exe da MA RY)'; };
        f.querySelector('[data-a=copiar]').addEventListener('click', e => navigator.clipboard?.writeText(texto()).then(() => { e.target.textContent = 'Copiado! ✔'; }).catch(() => prompt('Copie:', texto())));
        f.querySelector('[data-a=baixar]').addEventListener('click', () => { const u = URL.createObjectURL(new Blob([texto()], { type: 'text/plain;charset=utf-8' })); const a = document.createElement('a'); a.href = u; a.download = 'briefing-ma-ry.txt'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 3000); });
        f.addEventListener('submit', async e => {
          e.preventDefault();
          const d = new FormData(f), msg = f.querySelector('.os-notas-msg'), b = f.querySelector('[type=submit]');
          let t = texto(); if (t.length > 1990) t = t.slice(0, 1940) + '\n…(briefing longo: o restante foi cortado no envio; a pessoa tem a versão completa)';
          b.disabled = true; msg.textContent = 'Enviando…';
          try {
            const res = await fetch('/api/community-contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: r.nome, email: d.get('email'), business: String(d.get('negocio') || '').slice(0, 140), message: t, community: 'briefing-exe', website: d.get('website') }) });
            const j = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(j.error || 'Não deu para enviar agora.');
            evento('briefing_enviado');
            entrada.replaceChildren(el('p', 'bf-ok', `Briefing enviado! 💌 A MA RY vai ler com calma e responder no e-mail informado. Obrigada, ${r.nome}!`));
          } catch (err) { msg.textContent = err.message; b.disabled = false; }
        });
      };
      proximo();
    },
  };
})();
