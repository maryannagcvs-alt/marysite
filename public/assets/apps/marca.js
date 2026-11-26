// Ferramentas de marca do MA RY OS: Quiz de personalidade, Diagnóstico e Identidade expressa.
// Tudo roda no navegador, sem IA. Resultados só são guardados (neste navegador) se a pessoa marcar a autorização,
// e só então o Briefing.exe e as outras ferramentas podem reaproveitá-los.
(function () {
  const L = document.createElement('link'); L.rel = 'stylesheet'; L.href = '/assets/apps/marca.css?v=1'; document.head.append(L);
  const CHAVE = 'mary-marca';
  const lerTudo = () => { try { return JSON.parse(localStorage.getItem(CHAVE) || '{}'); } catch { return {}; } };
  const guardar = (k, v) => { const t = lerTudo(); if (v === null) delete t[k]; else t[k] = { ...v, em: new Date().toISOString() }; try { localStorage.setItem(CHAVE, JSON.stringify(t)); } catch {} };
  window.MaryMarca = { ler: k => lerTudo()[k] || null, guardar };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const copiar = (txt, btn) => navigator.clipboard?.writeText(txt).then(() => { const o = btn.textContent; btn.textContent = 'Copiado! ✔'; setTimeout(() => (btn.textContent = o), 1600); }).catch(() => prompt('Copie o texto:', txt));
  const consent = (id, texto) => `<label class="mk-consent"><input type="checkbox" data-consent="${id}"> ${texto}</label>`;

  // ======================= QUIZ DE PERSONALIDADE =======================
  // Eixos: leveza (sério ↔ divertido), ousadia (clássico ↔ ousado), calor (racional ↔ afetivo), energia (calma ↔ intensa)
  const PERGUNTAS = [
    ['Se a sua marca fosse uma pessoa numa festa, ela estaria…', [['Conversando com calma num canto, com uma taça na mão', { leveza: -1, energia: -1 }], ['Puxando assunto com todo mundo e fazendo rir', { leveza: 2, energia: 1, calor: 1 }], ['Explicando como tudo funciona, com dados', { calor: -2 }], ['Na pista, mudando a música', { ousadia: 2, energia: 2 }]]],
    ['Qual frase sua marca diria?', [['"Tradição e confiança desde sempre."', { ousadia: -2, leveza: -1 }], ['"A gente resolve, sem complicar."', { leveza: 1, calor: 1 }], ['"Resultados comprovados."', { calor: -2, leveza: -1 }], ['"Quebre as regras com a gente."', { ousadia: 2, energia: 1 }]]],
    ['Como sua marca fala com os clientes?', [['Formal e respeitosa', { leveza: -2 }], ['Como uma amiga próxima', { calor: 2, leveza: 1 }], ['Direta e objetiva', { calor: -1, energia: 1 }], ['Com humor e referências', { leveza: 2, ousadia: 1 }]]],
    ['Qual destas cenas combina mais com a sua marca?', [['Uma biblioteca antiga e silenciosa', { ousadia: -1, energia: -2 }], ['Uma cozinha cheia de gente', { calor: 2, energia: 1 }], ['Um laboratório moderno', { calor: -1, ousadia: 1 }], ['Um palco com luzes coloridas', { ousadia: 2, energia: 2, leveza: 1 }]]],
    ['O que sua marca mais quer que sintam?', [['Segurança', { ousadia: -1, calor: 1 }], ['Alegria', { leveza: 2, energia: 1 }], ['Admiração', { ousadia: 1, calor: -1 }], ['Pertencimento', { calor: 2 }]]],
    ['Se a sua marca tivesse uma roupa, seria…', [['Alfaiataria impecável', { leveza: -2, ousadia: -1 }], ['Jeans e camiseta confortável', { leveza: 1, calor: 1, energia: -1 }], ['Tênis de corrida tecnológico', { energia: 2, calor: -1 }], ['Algo brilhante e inesperado', { ousadia: 2, leveza: 1 }]]],
    ['Diante de um problema, sua marca…', [['Segue o procedimento', { ousadia: -2 }], ['Acolhe e escuta primeiro', { calor: 2, energia: -1 }], ['Analisa e propõe um plano', { calor: -1, energia: 1 }], ['Inventa uma solução que ninguém tentou', { ousadia: 2, energia: 1 }]]],
    ['Que tipo de post sua marca faria?', [['Comunicado institucional', { leveza: -2 }], ['Bastidores e histórias reais', { calor: 2 }], ['Dica prática com passo a passo', { calor: -1 }], ['Meme com o próprio produto', { leveza: 2, ousadia: 1 }]]],
  ];
  const ARQ = [
    ['O Sábio', 'transmite conhecimento e clareza', { calor: -1, ousadia: -0.5, leveza: -0.5 }], ['O Cuidador', 'acolhe e protege', { calor: 1.5, energia: -0.5 }],
    ['O Bobo da Corte', 'diverte e quebra o gelo', { leveza: 1.5, energia: 1 }], ['O Rebelde', 'desafia o "sempre foi assim"', { ousadia: 1.5, energia: 1 }],
    ['O Criador', 'inventa e dá forma às ideias', { ousadia: 1, calor: 0.5 }], ['O Governante', 'organiza e lidera com autoridade', { leveza: -1.5, ousadia: -0.5 }],
    ['O Explorador', 'busca liberdade e novidade', { ousadia: 1, energia: 1, calor: -0.5 }], ['A Pessoa Comum', 'é próxima, simples e confiável', { calor: 1, leveza: 0.5, ousadia: -0.5 }],
    ['O Mago', 'transforma e surpreende', { ousadia: 1, calor: 0.5, energia: 0.5 }], ['O Herói', 'enfrenta desafios e entrega resultado', { energia: 1.5, calor: -0.5 }],
  ];
  function resultadoQuiz(p) {
    const tom = p.leveza > 2 ? 'descontraído, bem-humorado e cheio de personalidade' : p.leveza < -2 ? 'formal, cuidadoso e respeitoso' : 'equilibrado: profissional sem ser engessado';
    const calor = p.calor > 2 ? 'afetivo, próximo, que conversa como gente' : p.calor < -2 ? 'racional, objetivo, que vai direto ao ponto' : 'claro e humano ao mesmo tempo';
    const estilo = p.ousadia > 2 ? 'ousado e experimental: gosta de surpreender' : p.ousadia < -2 ? 'clássico e consistente: confiança vem da coerência' : 'contemporâneo: inova sem assustar';
    const ritmo = p.energia > 2 ? 'intensa e vibrante' : p.energia < -2 ? 'calma e serena' : 'constante';
    const arqs = ARQ.map(([n, d, w]) => [n, d, Object.entries(w).reduce((s, [k, v]) => s + v * (p[k] || 0), 0)]).sort((a, b) => b[2] - a[2]).slice(0, 2);
    const visual = [];
    visual.push(p.ousadia > 1 ? 'cores vibrantes e contrastes fortes' : p.ousadia < -1 ? 'paleta sóbria, com uma cor de destaque' : 'cores com personalidade, sem excesso');
    visual.push(p.leveza > 1 ? 'formas arredondadas e tipografia amigável' : p.leveza < -1 ? 'linhas retas e tipografia elegante' : 'tipografia limpa e legível');
    visual.push(p.calor > 1 ? 'fotos reais de pessoas e bastidores' : 'ícones, gráficos e composições organizadas');
    const oportunidades = [
      p.leveza > 1 ? 'Usar humor como diferencial — com cuidado para não virar piada sem mensagem.' : 'Mostrar mais o lado humano por trás da marca.',
      p.ousadia > 1 ? 'Ocupar o espaço de "quem faz diferente" no seu segmento.' : 'Reforçar confiança com provas: depoimentos, processos e resultados reais.',
      p.calor > 1 ? 'Criar comunidade: clientes como parte da história.' : 'Transformar conhecimento em conteúdo educativo.',
    ];
    return { tom, calor, estilo, ritmo, arqs, visual, oportunidades, eixos: p };
  }
  const textoQuiz = r => `Quiz de personalidade de marca — MA RY\n\nTom de voz: ${r.tom}; ${r.calor}.\nEstilo criativo: ${r.estilo}. Energia ${r.ritmo}.\nArquétipos para explorar: ${r.arqs.map(a => a[0] + ' (' + a[1] + ')').join(' e ')}.\nTendências visuais: ${r.visual.join('; ')}.\nOportunidades: ${r.oportunidades.join(' ')}\n\n(Resultado lúdico e exploratório, não é uma avaliação profissional completa.)`;

  window.MaryAppsRegistro.quiz = {
    montar(w, { evento, el, abrir }) {
      const c = w.corpo; c.classList.add('mk');
      let i = 0; const pontos = { leveza: 0, ousadia: 0, calor: 0, energia: 0 };
      const passo = () => {
        if (i >= PERGUNTAS.length) return fim();
        const [q, ops] = PERGUNTAS[i];
        c.innerHTML = `<div class="mk-prog" aria-label="Pergunta ${i + 1} de ${PERGUNTAS.length}"><i style="width:${(i / PERGUNTAS.length) * 100}%"></i></div><p class="mk-n">Pergunta ${i + 1} de ${PERGUNTAS.length}</p><h3>${esc(q)}</h3><div class="mk-ops"></div>`;
        ops.forEach(([t, pesos]) => { const b = el('button', 'mk-op', t); b.type = 'button'; b.addEventListener('click', () => { for (const [k, v] of Object.entries(pesos)) pontos[k] += v; i++; passo(); }); c.querySelector('.mk-ops').append(b); });
        c.querySelector('.mk-op')?.focus();
      };
      const fim = () => {
        const r = resultadoQuiz(pontos);
        c.innerHTML = `<h3>🧭 O jeito da sua marca</h3>
          <dl class="mk-res"><dt>Tom de voz</dt><dd>${esc(r.tom)}; ${esc(r.calor)}.</dd><dt>Estilo criativo</dt><dd>${esc(r.estilo)}. Energia ${esc(r.ritmo)}.</dd>
          <dt>Arquétipos para explorar</dt><dd>${r.arqs.map(a => `<b>${esc(a[0])}</b> — ${esc(a[1])}`).join('<br>')}</dd>
          <dt>Tendências visuais</dt><dd>${r.visual.map(esc).join(' · ')}</dd><dt>Oportunidades de posicionamento</dt><dd><ul>${r.oportunidades.map(o => `<li>${esc(o)}</li>`).join('')}</ul></dd></dl>
          <p class="mk-aviso">Resultado lúdico e exploratório, feito a partir das suas respostas. Não é uma avaliação profissional completa.</p>
          ${consent('quiz', 'Guardar este resultado neste navegador para usar no Diagnóstico, na Identidade expressa e no Briefing.exe.')}
          <div class="mk-acoes"><button type="button" class="os-btn" data-a="copiar">Copiar resultado</button><button type="button" class="mk-btn2" data-a="diag">Fazer o diagnóstico →</button><button type="button" class="mk-btn2" data-a="refazer">Refazer</button></div>`;
        evento('quiz_feito');
        c.querySelector('[data-consent]').addEventListener('change', e => guardar('quiz', e.target.checked ? { texto: textoQuiz(r), eixos: r.eixos, arquetipos: r.arqs.map(a => a[0]) } : null));
        c.querySelector('[data-a=copiar]').addEventListener('click', e => copiar(textoQuiz(r), e.target));
        c.querySelector('[data-a=diag]').addEventListener('click', () => abrir('diagnostico'));
        c.querySelector('[data-a=refazer]').addEventListener('click', () => { i = 0; for (const k in pontos) pontos[k] = 0; passo(); });
      };
      c.innerHTML = `<h3>🧭 Quiz de personalidade de marca</h3><p>8 perguntas rápidas para descobrir o tom de voz, o estilo criativo e as tendências visuais que combinam com a sua marca.</p><p class="mk-aviso">É uma brincadeira séria: ajuda a pensar, mas não substitui um trabalho de estratégia.</p><button type="button" class="os-btn">Começar</button>`;
      c.querySelector('.os-btn').addEventListener('click', passo);
    },
  };

  // ======================= DIAGNÓSTICO DE MARCA =======================
  const AREAS = [
    ['posicionamento', 'Clareza do posicionamento', ['Você consegue explicar o que o negócio faz em uma frase?', 'Você sabe exatamente quem é o seu cliente ideal?', 'Você sabe dizer por que escolhem você e não a concorrência?'],
      'Escreva uma frase de posicionamento (para quem, o quê, por que você) e use-a como filtro para tudo o que comunica.'],
    ['comunicacao', 'Consistência da comunicação', ['O jeito de falar é o mesmo em todos os canais?', 'Você publica ou se comunica com uma frequência previsível?', 'A mensagem principal se repete em todos os pontos de contato?'],
      'Defina 3 temas fixos e um tom de voz por escrito; um calendário simples já muda muito.'],
    ['diferenciacao', 'Diferenciação', ['Existe algo que só a sua marca oferece ou faz do seu jeito?', 'Seus clientes elogiam algo específico com frequência?', 'Sua comunicação mostra esse diferencial com clareza?'],
      'Liste o que os clientes mais elogiam e transforme isso no centro da comunicação.'],
    ['visual', 'Identidade visual', ['Você tem um logo em boa qualidade e versões para fundos diferentes?', 'Existem cores e fontes definidas e usadas sempre?', 'Os materiais (posts, cartão, fachada, site) parecem da mesma marca?'],
      'Monte um guia mínimo: logo, 3 cores, 2 fontes e exemplos de uso.'],
    ['digital', 'Presença digital', ['O cliente encontra você facilmente no Google?', 'As redes sociais estão atualizadas e com informações corretas?', 'Existe um caminho fácil para contato ou compra (WhatsApp, site, link)?'],
      'Revise perfil do Google, bio das redes e o caminho até o contato: menos cliques, mais conversas.'],
    ['experiencia', 'Experiência do cliente', ['As respostas ao cliente são rápidas?', 'Existe algum cuidado depois da venda (pós-venda)?', 'Você pede e usa a opinião dos clientes para melhorar?'],
      'Crie um roteiro de atendimento e um contato de pós-venda; peça avaliações de forma ativa.'],
  ];
  const RESP = [['sim', 'Sim', 2], ['parcial', 'Mais ou menos', 1], ['nao', 'Não', 0]];
  window.MaryAppsRegistro.diagnostico = {
    montar(w, { evento, el, abrir }) {
      const c = w.corpo; c.classList.add('mk');
      const quiz = window.MaryMarca.ler('quiz');
      c.innerHTML = `<h3>🩺 Diagnóstico de marca</h3>
        <p>Responda com sinceridade. O diagnóstico usa <b>somente as suas respostas</b>: não analisa redes sociais nem inventa dados.</p>
        <form class="mk-form"><div class="mk-linha"><label>Nome do negócio <input name="negocio" maxlength="80"></label><label>Segmento <input name="segmento" maxlength="80" placeholder="ex.: confeitaria, clínica, loja de roupas"></label></div>
        ${AREAS.map(([id, nome, qs]) => `<fieldset><legend>${esc(nome)}</legend>${qs.map((q, j) => `<div class="mk-q"><span>${esc(q)}</span><span class="mk-r">${RESP.map(([v, t]) => `<label><input type="radio" name="${id}-${j}" value="${v}" required> ${t}</label>`).join('')}</span></div>`).join('')}</fieldset>`).join('')}
        ${quiz ? consent('usarquiz', 'Usar também o resultado do quiz que está guardado neste navegador.') : ''}
        <button type="submit" class="os-btn">Ver meu diagnóstico</button></form>`;
      c.querySelector('form').addEventListener('submit', e => {
        e.preventDefault();
        const f = new FormData(e.target);
        const notas = AREAS.map(([id, nome, qs, dica]) => { const soma = qs.reduce((s, _, j) => s + (RESP.find(r => r[0] === f.get(`${id}-${j}`))?.[2] || 0), 0); return { id, nome, nota: Math.round(soma / (qs.length * 2) * 100), dica }; });
        const fortes = notas.filter(n => n.nota >= 75), oport = notas.filter(n => n.nota >= 40 && n.nota < 75), probl = notas.filter(n => n.nota < 40);
        const usarQuiz = quiz && c.querySelector('[data-consent=usarquiz]')?.checked;
        const negocio = String(f.get('negocio') || '').trim(), segmento = String(f.get('segmento') || '').trim();
        const texto = `Diagnóstico de marca (preliminar) — MA RY\n${negocio ? 'Negócio: ' + negocio + '\n' : ''}${segmento ? 'Segmento: ' + segmento + '\n' : ''}\n${notas.map(n => `• ${n.nome}: ${n.nota}/100`).join('\n')}\n\nPontos fortes: ${fortes.map(n => n.nome).join(', ') || 'nenhum ainda'}\nOportunidades: ${oport.map(n => n.nome + ' — ' + n.dica).join(' | ') || 'nenhuma'}\nPossíveis problemas: ${probl.map(n => n.nome + ' — ' + n.dica).join(' | ') || 'nenhum'}${usarQuiz ? '\n\n' + quiz.texto : ''}\n\n(Baseado somente nas respostas informadas.)`;
        c.innerHTML = `<h3>🩺 Seu diagnóstico ${negocio ? '· ' + esc(negocio) : ''}</h3>
          <div class="mk-barras">${notas.map(n => `<div class="mk-barra"><span>${esc(n.nome)}</span><i style="--v:${n.nota}%" class="${n.nota >= 75 ? 'is-bom' : n.nota >= 40 ? 'is-medio' : 'is-baixo'}"></i><b>${n.nota}</b></div>`).join('')}</div>
          <div class="mk-cols"><section><h4>💪 Pontos fortes</h4>${fortes.length ? `<ul>${fortes.map(n => `<li>${esc(n.nome)}</li>`).join('')}</ul>` : '<p>Ainda não há áreas fortes nas suas respostas — e tudo bem, é por aqui que se começa.</p>'}</section>
          <section><h4>🌱 Oportunidades</h4>${oport.length ? `<ul>${oport.map(n => `<li><b>${esc(n.nome)}:</b> ${esc(n.dica)}</li>`).join('')}</ul>` : '<p>Nenhuma área no meio do caminho.</p>'}</section>
          <section><h4>⚠️ Possíveis problemas</h4>${probl.length ? `<ul>${probl.map(n => `<li><b>${esc(n.nome)}:</b> ${esc(n.dica)}</li>`).join('')}</ul>` : '<p>Nenhum ponto crítico pelas suas respostas.</p>'}</section></div>
          <p class="mk-aviso">Diagnóstico preliminar, baseado somente no que você respondeu. Para ir mais fundo, conte seu desafio no Briefing.exe.</p>
          ${consent('diag', 'Guardar este diagnóstico neste navegador para usar no Briefing.exe e na Identidade expressa.')}
          <div class="mk-acoes"><button type="button" class="os-btn" data-a="copiar">Copiar resumo</button><button type="button" class="mk-btn2" data-a="briefing">Abrir o Briefing.exe →</button><button type="button" class="mk-btn2" data-a="refazer">Refazer</button></div>`;
        evento('diagnostico_feito');
        c.querySelector('[data-consent=diag]').addEventListener('change', ev => guardar('diagnostico', ev.target.checked ? { texto, negocio, segmento, notas: notas.map(n => ({ nome: n.nome, nota: n.nota })) } : null));
        c.querySelector('[data-a=copiar]').addEventListener('click', ev => copiar(texto, ev.target));
        c.querySelector('[data-a=briefing]').addEventListener('click', () => abrir('briefing'));
        c.querySelector('[data-a=refazer]').addEventListener('click', () => { delete w.dataset.pronto; window.MaryAppsRegistro.diagnostico.montar(w, { evento, el, abrir }); });
      });
    },
  };

  // ======================= IDENTIDADE EXPRESSA =======================
  const PERSONAS = { divertida: [330, 50], elegante: [280, 260], ousada: [345, 20], acolhedora: [25, 40], tecnologica: [210, 190], natural: [100, 140], minimalista: [220, 0], nostalgica: [300, 180] };
  const PARES = {
    divertida: [['Comic Sans MS', 'Verdana'], ['Arial Black', 'Trebuchet MS']], elegante: [['Georgia', 'Verdana'], ['Times New Roman', 'Arial']],
    ousada: [['Impact', 'Arial'], ['Arial Black', 'Verdana']], acolhedora: [['Trebuchet MS', 'Georgia'], ['Comic Sans MS', 'Arial']],
    tecnologica: [['Courier New', 'Arial'], ['Verdana', 'Tahoma']], natural: [['Georgia', 'Trebuchet MS'], ['Trebuchet MS', 'Verdana']],
    minimalista: [['Arial', 'Arial'], ['Tahoma', 'Georgia']], nostalgica: [['Comic Sans MS', 'Courier New'], ['Times New Roman', 'Tahoma']],
  };
  const hsl = (h, s, l) => { s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))); return '#' + [f(0), f(8), f(4)].map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join(''); };
  function paletas(pers, estetica, seed) {
    const base = pers.length ? pers : ['minimalista'];
    const rnd = (i) => ((Math.sin(seed * 97 + i * 13) + 1) / 2);
    return [0, 1, 2].map(i => {
      const [h1, h2] = PERSONAS[base[i % base.length]];
      const hp = (h1 + [0, 38, 150][i] + rnd(i) * 24 - 12 + 360) % 360, hs = (h2 + rnd(i + 5) * 30 - 15 + 360) % 360;
      const sat = estetica === 'neutra' ? 28 : estetica === 'colorida' ? 82 : 62;
      const fundo = estetica === 'escura' ? hsl(hp, 25, 12) : hsl(hp, 40, 97);
      const texto = estetica === 'escura' ? hsl(hp, 30, 92) : hsl(hp, 35, 15);
      return { nome: ['Principal', 'Alternativa', 'Surpresa'][i], cores: [hsl(hp, sat, estetica === 'escura' ? 60 : 48), hsl(hs, Math.max(20, sat - 20), estetica === 'escura' ? 70 : 62), hsl((hp + 180) % 360, sat, 55), fundo, texto] };
    });
  }
  window.MaryAppsRegistro.identidade = {
    montar(w, { evento, el }) {
      const c = w.corpo; c.classList.add('mk');
      const quiz = window.MaryMarca.ler('quiz'), diag = window.MaryMarca.ler('diagnostico');
      c.innerHTML = `<h3>🎨 Identidade expressa</h3><p>Experimente direções visuais para uma marca. É um <b>estudo conceitual preliminar</b>, não uma identidade finalizada.</p>
        <form class="mk-form"><div class="mk-linha"><label>Nome do negócio <input name="nome" maxlength="40" required value="${esc(diag?.negocio || '')}"></label><label>Segmento <input name="segmento" maxlength="60" value="${esc(diag?.segmento || '')}"></label></div>
        <fieldset><legend>Personalidade (escolha até 3)</legend><div class="mk-chips">${Object.keys(PERSONAS).map(p => `<label><input type="checkbox" name="pers" value="${p}"> ${({ tecnologica: 'tecnológica', nostalgica: 'nostálgica' })[p] || p}</label>`).join('')}</div></fieldset>
        <div class="mk-linha"><label>Estética <select name="estetica"><option value="clara">Clara</option><option value="escura">Escura</option><option value="colorida">Bem colorida</option><option value="neutra">Neutra</option></select></label><label>Palavras-chave <input name="chaves" maxlength="80" placeholder="ex.: afeto, rapidez, artesanal"></label></div>
        ${quiz ? consent('usarquiz', 'Usar o resultado do quiz guardado neste navegador para sugerir a personalidade.') : ''}
        <button type="submit" class="os-btn">Gerar estudo</button></form><div class="mk-estudo"></div>`;
      const form = c.querySelector('form');
      form.addEventListener('change', e => {
        if (e.target.name === 'pers') { const ms = form.querySelectorAll('[name=pers]:checked'); if (ms.length > 3) e.target.checked = false; }
        if (e.target.dataset.consent === 'usarquiz' && e.target.checked && quiz?.eixos) {
          const x = quiz.eixos, sug = [x.leveza > 1 ? 'divertida' : x.leveza < -1 ? 'elegante' : null, x.ousadia > 1 ? 'ousada' : x.ousadia < -1 ? 'minimalista' : null, x.calor > 1 ? 'acolhedora' : x.calor < -1 ? 'tecnologica' : null].filter(Boolean);
          form.querySelectorAll('[name=pers]').forEach(i => { i.checked = sug.includes(i.value); });
        }
      });
      let seed = 1;
      const gerar = () => {
        const f = new FormData(form), nome = String(f.get('nome') || 'Sua marca').trim(), pers = f.getAll('pers'), est = f.get('estetica'), chaves = String(f.get('chaves') || '').trim();
        const pals = paletas(pers, est, seed), par = (PARES[pers[0] || 'minimalista'] || PARES.minimalista)[seed % 2];
        const direcao = `${nome} pede uma comunicação ${pers.length ? pers.map(p => ({ tecnologica: 'tecnológica', nostalgica: 'nostálgica' })[p] || p).join(', ') : 'limpa e direta'}${chaves ? ', com destaque para ' + chaves : ''}. Estética ${({ clara: 'clara e arejada', escura: 'escura e marcante', colorida: 'vibrante e cheia de cor', neutra: 'neutra e sofisticada' })[est]}, títulos em ${par[0]} e textos em ${par[1]}.`;
        const P = pals[0].cores;
        const est2 = c.querySelector('.mk-estudo');
        est2.innerHTML = `<h4>Direção visual</h4><p>${esc(direcao)}</p>
          <h4>Paletas sugeridas</h4><div class="mk-pals">${pals.map(p => `<div class="mk-pal"><b>${p.nome}</b><div>${p.cores.map(h => `<button type="button" style="background:${h}" title="Copiar ${h}" data-hex="${h}"><span>${h}</span></button>`).join('')}</div></div>`).join('')}</div>
          <h4>Tipografia</h4><p class="mk-tipo"><span style="font-family:'${par[0]}'">${esc(nome)}</span> <small style="font-family:'${par[1]}'">Texto de apoio em ${esc(par[1])}: claro, legível e com a cara da marca.</small></p>
          <h4>Aplicações demonstrativas</h4><div class="mk-apps">
            <div class="mk-cartao" style="background:${P[3]};color:${P[4]};border-color:${P[0]}"><strong style="font-family:'${par[0]}';color:${P[0]}">${esc(nome)}</strong><small style="font-family:'${par[1]}'">${esc(f.get('segmento') || 'seu segmento')}</small><i style="background:${P[1]}"></i></div>
            <div class="mk-post" style="background:${P[0]};color:${P[3]}"><small style="font-family:'${par[1]}'">${esc(nome)}</small><strong style="font-family:'${par[0]}'">${esc(chaves ? chaves.split(',')[0] : 'Sua mensagem aqui')}</strong><span style="background:${P[2]};color:${P[4]}">saiba mais</span></div>
            <div class="mk-fachada" style="background:${P[4]}"><span style="background:${P[0]};color:${P[3]};font-family:'${par[0]}'">${esc(nome)}</span></div></div>
          <p class="mk-aviso">Estudo conceitual preliminar gerado por regras simples, sem IA e sem enviar nada. Uma identidade profissional envolve pesquisa, criação e testes.</p>
          <div class="mk-acoes"><button type="button" class="os-btn" data-a="outra">Gerar outra variação</button><button type="button" class="mk-btn2" data-a="copiar">Copiar estudo</button></div>`;
        est2.querySelectorAll('[data-hex]').forEach(b => b.addEventListener('click', () => copiar(b.dataset.hex, b.querySelector('span'))));
        est2.querySelector('[data-a=outra]').addEventListener('click', () => { seed++; gerar(); });
        est2.querySelector('[data-a=copiar]').addEventListener('click', e => copiar(`Identidade expressa (estudo preliminar) — ${nome}\n\n${direcao}\n\n${pals.map(p => p.nome + ': ' + p.cores.join(', ')).join('\n')}\nTipografia: ${par[0]} + ${par[1]}`, e.target));
        evento('identidade_feita');
        est2.scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
      form.addEventListener('submit', e => { e.preventDefault(); gerar(); });
    },
  };
})();
