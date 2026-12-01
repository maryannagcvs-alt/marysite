// Agência MA RY: Missão Viral — jogo leve de marketing e social media, com a Nena (mentora) e a Nany (traz os clientes).
// Fases = clientes; cada uma tem 4 missões com até 3 estrelas. Progresso salvo no navegador. Missão do dia para voltar sempre.
(function () {
  if (!document.querySelector('link[href^="/assets/apps/agencia.css"]')) { const L = document.createElement('link'); L.rel = 'stylesheet'; L.href = '/assets/apps/agencia.css?v=1'; document.head.append(L); }
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const NENA = '/assets/nena.png?v=2', NANY = '/assets/nany.png';
  // tipos: escolha (cada opção tem nota 0–3 e um comentário), multi (escolher k certas), ordem (clicar na sequência certa)
  const FASES = [
    { id: 'doceria', cliente: 'Doceria da Lu', ico: '🧁', cor: '#ff7cc3', chegada: 'Chegou nossa primeira cliente! A Lu faz bolos e doces por encomenda no bairro e quer vender mais pelo Instagram. Bora?', missoes: [
      { tipo: 'escolha', titulo: 'Quem é o público?', dados: 'Dados da Lu: 70% das vendas são bolos de aniversário infantil. Quem mais compra são mães e pais de 28 a 40 anos, do próprio bairro.', pergunta: 'Qual é o público principal da Doceria?', opcoes: [
        ['Mães e pais do bairro que organizam festas infantis', 3, 'Isso! Público específico, baseado nos dados reais. Fica fácil saber o que postar e como falar.'],
        ['Todo mundo que gosta de doce', 1, 'Muito amplo. Quando a gente fala com todo mundo, não convence ninguém.'],
        ['Adolescentes que seguem perfis de receitas', 1, 'Eles até curtem, mas não são quem encomenda bolo de festa.'],
        ['Confeiteiros profissionais', 0, 'Esses são concorrentes, não clientes da Lu.']] },
      { tipo: 'escolha', titulo: 'Legenda que vende', pergunta: 'Qual legenda usar no post do bolo de aniversário?', opcoes: [
        ['Seu filho merece um aniversário inesquecível 🎂 Bolos com o tema favorito dele. Encomende pelo link da bio até quinta!', 3, 'Perfeita: gancho emocional, benefício claro, chamada para ação e prazo.'],
        ['Hoje acordei inspirada e fiz esse bolo, o que acharam?', 2, 'Gera conversa, mas esqueceu de dizer como encomendar.'],
        ['Bolo de chocolate. Encomendas abertas.', 1, 'Informa, mas não desperta vontade nenhuma.'],
        ['COMPRE AGORA!!! MELHOR BOLO DA CIDADE!!!', 0, 'Grito não é estratégia. Parece spam e afasta.']] },
      { tipo: 'multi', k: 3, titulo: 'Ideias de conteúdo', pergunta: 'Escolha 3 ideias de conteúdo que combinam com a Doceria:', opcoes: [
        ['Bastidores da decoração do bolo', true], ['Foto da festa de uma cliente (com autorização) e o depoimento dela', true], ['Receita simples de brigadeiro para fazer com as crianças', true],
        ['Meme sobre política', false], ['Só a tabela de preços, sem foto', false], ['Print de conversa com cliente sem pedir permissão', false]],
        dica: 'Bastidores geram conexão, depoimentos geram confiança e conteúdo útil faz as pessoas salvarem e voltarem.' },
      { tipo: 'escolha', titulo: 'Hora de postar', dados: 'Insights do perfil da Lu: os seguidores ficam mais online entre 19h e 21h.', pergunta: 'Qual o melhor horário para o post?', opcoes: [
        ['Entre 19h e 20h', 3, 'Isso! Use os dados do próprio perfil: cada público tem o seu horário.'],
        ['Às 14h', 1, 'Pode funcionar, mas os dados mostram que o público dela não está online nesse horário.'],
        ['Às 6h da manhã', 1, 'Quase ninguém do público dela está rolando o feed nessa hora.'],
        ['Tanto faz o horário', 0, 'Faz diferença sim: os dados estão aí para ajudar.']] },
    ] },
    { id: 'petshop', cliente: 'Pet Shop Au Au', ico: '🐶', cor: '#14a37f', chegada: 'O Seu Beto do Pet Shop Au Au quer que mais gente do bairro conheça o banho e tosa dele. Vamos nessa?', missoes: [
      { tipo: 'escolha', titulo: 'Formato certo', dados: 'Objetivo: alcançar gente nova do bairro.', pergunta: 'Qual formato tem mais chance de alcançar gente nova?', opcoes: [
        ['Vídeo curto com o antes e depois do banho de um cachorro', 3, 'Vídeos curtos com transformação prendem a atenção e costumam ser bem distribuídos para quem ainda não segue.'],
        ['Story com enquete para os seguidores', 2, 'Ótimo para engajar quem já segue, mas alcança pouca gente nova.'],
        ['Carrossel com a tabela de preços', 1, 'Útil para quem já quer comprar, mas não chama atenção de quem não conhece.'],
        ['Foto só do logo', 0, 'Ninguém para de rolar o feed para ver um logo.']] },
      { tipo: 'multi', k: 3, titulo: 'Hashtags', pergunta: 'Escolha as 3 hashtags mais úteis para o Pet Shop:', opcoes: [
        ['#banhoetosa', true], ['#petshopdobairro', true], ['#cachorrofofo', true], ['#love', false], ['#followme', false], ['#sigodevolta', false]],
        dica: 'Hashtags boas descrevem o assunto e o lugar. As genéricas só atraem gente que não vai virar cliente.' },
      { tipo: 'escolha', titulo: 'Comentário difícil', dados: 'Comentário no post: "Meu cachorro voltou com a orelha machucada!"', pergunta: 'Como responder?', opcoes: [
        ['Sentimos muito! Vamos te chamar no direct agora para entender e cuidar disso.', 3, 'Isso: empatia, agilidade e levar o detalhe para o privado sem esconder o problema.'],
        ['Pode passar aqui amanhã.', 1, 'Até resolve, mas soa frio e não mostra cuidado.'],
        ['Apagar o comentário', 0, 'Apagar piora tudo: a pessoa volta mais brava e outras pessoas percebem.'],
        ['Não foi aqui.', 0, 'Negar sem investigar destrói a confiança.']] },
      { tipo: 'ordem', titulo: 'Roteiro do vídeo', pergunta: 'Coloque o roteiro do vídeo curto na ordem certa:', itens: ['Gancho nos primeiros segundos', 'Mostrar o cachorro antes do banho', 'A transformação', 'Chamada para agendar'],
        dica: 'Gancho primeiro (senão a pessoa passa), depois história e transformação, e no final a chamada para ação.' },
    ] },
    { id: 'academia', cliente: 'Academia Força Total', ico: '💪', cor: '#ff7f27', chegada: 'A Academia Força Total quer uma campanha de verão. A dona quer resultado, não só likes!', missoes: [
      { tipo: 'escolha', titulo: 'Objetivo claro', pergunta: 'Qual é o melhor objetivo para a campanha?', opcoes: [
        ['Conseguir 30 matrículas novas em 2 meses', 3, 'Objetivo específico, mensurável e com prazo: assim dá para saber se funcionou.'],
        ['Ter mais alunos', 1, 'A intenção está certa, mas quantos? Até quando?'],
        ['Viralizar', 0, 'Viralizar não é objetivo de negócio: pode viralizar e não vender nada.'],
        ['Ficar famosa', 0, 'Fama sem estratégia não paga as contas da academia.']] },
      { tipo: 'escolha', titulo: 'Métrica que importa', pergunta: 'Se o objetivo é matrícula, qual métrica olhar primeiro?', opcoes: [
        ['Quantas pessoas chamaram no WhatsApp e se matricularam pela campanha', 3, 'Exato: a métrica tem que estar ligada ao objetivo.'],
        ['Curtidas', 1, 'Curtida é sinal de interesse, mas não garante matrícula.'],
        ['Seguidores novos', 1, 'Ajuda, mas seguidor não é aluno.'],
        ['Visualizações', 1, 'Mostra alcance, não resultado.']] },
      { tipo: 'escolha', titulo: 'Avaliação negativa', dados: 'Avaliação: "Os aparelhos estão quebrados há semanas."', pergunta: 'Qual resposta pública é melhor?', opcoes: [
        ['Obrigada por avisar! Dois aparelhos já estão em conserto e voltam até sexta. Queremos que você treine bem!', 3, 'Agradece, reconhece, mostra ação e prazo. Transforma reclamação em prova de cuidado.'],
        ['Vamos ver isso.', 1, 'Vago demais: não passa confiança.'],
        ['Os outros alunos não reclamam.', 0, 'Defensiva e desrespeitosa: péssimo para a reputação.'],
        ['Responder só com um emoji 👍', 0, 'Parece descaso com um problema real.']] },
      { tipo: 'multi', k: 3, titulo: 'Chamadas para ação', pergunta: 'Escolha as 3 chamadas para ação mais fortes:', opcoes: [
        ['Agende sua aula experimental grátis pelo link', true], ['Chama no WhatsApp e garanta sua vaga', true], ['Comenta EU QUERO que a gente te manda os horários', true],
        ['Obrigada!', false], ['Postamos todo dia', false], ['Esse é o nosso post de hoje', false]],
        dica: 'Uma boa chamada diz exatamente o que fazer, como fazer e o que a pessoa ganha.' },
    ] },
    { id: 'brecho', cliente: 'Brechó Brilho', ico: '👗', cor: '#8a4fd1', chegada: 'O Brechó Brilho vende roupas garimpadas e quer virar referência em moda sustentável. Missão estilosa!', missoes: [
      { tipo: 'ordem', titulo: 'Funil do brechó', pergunta: 'Coloque as etapas do funil na ordem:', itens: ['Atrair: conteúdo de descoberta', 'Relacionar: bastidores e dicas de estilo', 'Converter: lançamento das peças novas', 'Fidelizar: pós-venda e cupom de volta'],
        dica: 'Primeiro as pessoas te conhecem, depois confiam, compram e voltam. Pular etapas costuma sair caro.' },
      { tipo: 'escolha', titulo: 'Parceria', pergunta: 'Com quem fazer parceria?', opcoes: [
        ['Uma criadora local de moda sustentável, com público engajado de verdade', 3, 'Combina com a marca, fala com o público certo e tem credibilidade.'],
        ['Uma celebridade enorme, que não fala de moda', 1, 'Muito alcance, pouca afinidade e um preço alto.'],
        ['Um amigo que não posta sobre moda', 1, 'Simpático, mas o público dele não é o do brechó.'],
        ['Um perfil com seguidores comprados', 0, 'Número bonito, ninguém de verdade do outro lado.']] },
      { tipo: 'multi', k: 3, titulo: 'Stories que engajam', pergunta: 'Escolha 3 ideias de stories para o drop de sábado:', opcoes: [
        ['Enquete: qual peça vai primeiro?', true], ['Caixinha de perguntas sobre tamanhos', true], ['Contagem regressiva para o drop', true],
        ['40 stories seguidos só de texto', false], ['Link quebrado', false], ['Foto escura sem contexto', false]],
        dica: 'Stories que pedem participação aproximam o público e aquecem o lançamento.' },
      { tipo: 'escolha', titulo: 'Identidade no feed', pergunta: 'Como deixar o feed do brechó reconhecível?', opcoes: [
        ['Manter paleta, luz e estilo de foto parecidos em todos os posts', 3, 'Consistência visual faz a pessoa reconhecer a marca antes mesmo de ler o nome.'],
        ['Usar um filtro diferente em cada post', 1, 'Fica divertido, mas a marca perde a cara.'],
        ['Postar só texto', 1, 'Para moda, a imagem é o produto.'],
        ['Copiar o feed de uma marca famosa', 0, 'Copiar não é identidade, e ainda pode dar problema.']] },
    ] },
    { id: 'pizzaria', cliente: 'Pizzaria Forno de Ouro', ico: '🍕', cor: '#d4a106', chegada: 'A Pizzaria Forno de Ouro quer encher a terça-feira, o dia mais fraco. Hora de anúncio e promoção!', missoes: [
      { tipo: 'escolha', titulo: 'Para quem anunciar', dados: 'A pizzaria entrega num raio de 5 km.', pergunta: 'Qual público configurar no anúncio?', opcoes: [
        ['Pessoas que moram ou estão a até 5 km da pizzaria', 3, 'Isso: não adianta anunciar para quem não recebe a pizza.'],
        ['Só quem já segue o perfil', 1, 'Fala com quem já conhece, mas não traz gente nova.'],
        ['O Brasil inteiro', 0, 'Dinheiro jogado fora: quase ninguém está na área de entrega.'],
        ['Qualquer pessoa do mundo que goste de comida', 0, 'Amplo demais e fora da área de entrega.']] },
      { tipo: 'escolha', titulo: 'Promoção clara', pergunta: 'Qual promoção comunicar?', opcoes: [
        ['Terça em dobro: comprou uma, leva outra. Só às terças, pelo link.', 3, 'Regra simples, dia definido e caminho para comprar. Clareza vende.'],
        ['Promoção imperdível!!! Consulte as condições', 1, 'Mistério demais: a pessoa não sabe o que ganha.'],
        ['Desconto para quem marcar 50 amigos', 0, 'Parece spam e incomoda os amigos das pessoas.'],
        ['Pizza grátis para sempre', 0, 'Insustentável e ninguém acredita.']] },
      { tipo: 'escolha', titulo: 'Foto de cliente', dados: 'Uma cliente postou uma foto linda da pizza e marcou a pizzaria.', pergunta: 'O que fazer?', opcoes: [
        ['Pedir autorização, repostar com crédito e agradecer', 3, 'Conteúdo de cliente é prova social poderosa, e com respeito fica ainda melhor.'],
        ['Só curtir', 1, 'Simpático, mas desperdiça uma ótima prova social.'],
        ['Repostar sem pedir nem dar crédito', 0, 'Falta de respeito com a cliente e com o trabalho dela.'],
        ['Pedir para ela apagar', 0, 'Por quê?! É propaganda gratuita e verdadeira.']] },
      { tipo: 'escolha', titulo: 'Analisando o resultado', dados: 'O post da promoção teve muito alcance, mas poucos pedidos.', pergunta: 'Qual o próximo passo?', opcoes: [
        ['Revisar a oferta, a chamada e o link, e testar uma nova versão', 3, 'Isso é olhar dado e ajustar: testar, aprender e melhorar.'],
        ['Postar a mesma coisa de novo, sem mudar nada', 1, 'Repetir sem ajustar costuma repetir o resultado.'],
        ['Desistir das redes sociais', 0, 'Um teste não define tudo. Ajusta e tenta de novo!'],
        ['Comprar seguidores', 0, 'Seguidor comprado não pede pizza.']] },
    ] },
    { id: 'maryos', cliente: 'Lançamento do site da MA RY', ico: '💾', cor: '#fb0790', chegada: 'Fase final! A própria Mary quer lançar o site da MA RY e fazer todo mundo passar horas no site. Eu tô junto com você nessa!', missoes: [
      { tipo: 'ordem', titulo: 'Planejamento', pergunta: 'Coloque as etapas do planejamento na ordem:', itens: ['Definir o objetivo', 'Conhecer o público', 'Planejar o calendário', 'Produzir os conteúdos', 'Publicar', 'Analisar e ajustar'],
        dica: 'Sem objetivo não dá para medir, e sem análise não dá para melhorar. O ciclo recomeça sempre.' },
      { tipo: 'escolha', titulo: 'Tom de voz', pergunta: 'Qual tom de voz combina com a MA RY?', opcoes: [
        ['Irreverente, inteligente e acolhedor', 3, 'É a cara da MA RY: humor com conteúdo e carinho com quem chega.'],
        ['Formal e distante', 1, 'Seguro, mas não tem nada a ver com a personalidade da marca.'],
        ['Agressivo e debochado com todo mundo', 0, 'Irreverência não é falta de respeito.'],
        ['Cada post de um jeito', 0, 'Sem consistência ninguém reconhece a marca.']] },
      { tipo: 'multi', k: 3, titulo: 'Fazer ficar', pergunta: 'Escolha 3 coisas que fazem as pessoas passarem mais tempo no site:', opcoes: [
        ['Jogos e experiências interativas', true], ['Novidades frequentes para descobrir', true], ['Conquistas e recompensas', true],
        ['Pop-up a cada 5 segundos', false], ['Som alto que toca sozinho', false], ['Cadastro obrigatório para tudo', false]],
        dica: 'As pessoas ficam onde se divertem e descobrem coisas, não onde são interrompidas.' },
      { tipo: 'escolha', titulo: 'O segredo', pergunta: 'Qual é o segredo de uma boa social media?', opcoes: [
        ['Estratégia, consistência e escuta do público', 3, 'Isso! Você agora é Lenda do Feed. 💗'],
        ['Postar 20 vezes por dia', 1, 'Quantidade sem estratégia cansa o público.'],
        ['Copiar o concorrente', 0, 'Quem copia sempre chega depois.'],
        ['Sorte', 0, 'Sorte ajuda, mas trabalho bem feito ajuda muito mais.']] },
    ] },
  ];
  const CARGOS = [[0, 'Estágio'], [600, 'Assistência de mídia'], [1600, 'Analista de social'], [3200, 'Estrategista'], [5200, 'Head de social media'], [7600, 'Lenda do feed']];
  const CHAVE = 'mary-agencia';
  const ler = () => { try { return JSON.parse(localStorage.getItem(CHAVE)) || { estrelas: {}, seguidores: 0, diaBonus: '' }; } catch { return { estrelas: {}, seguidores: 0, diaBonus: '' }; } };
  const gravar = p => { try { localStorage.setItem(CHAVE, JSON.stringify(p)); } catch {} };
  const hoje = () => new Date().toLocaleDateString('sv-SE');
  const chaveM = (f, i) => f.id + ':' + i;
  const embaralhar = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  // no site fala sempre a Nena (visitantes); na Área do Cliente fala sempre a Nany (clientes). Uma não aparece no espaço da outra.
  const GUIA = document.body.classList.contains('client-os') ? 'nany' : 'nena', NOME_GUIA = GUIA === 'nena' ? 'Nena' : 'Nany';
  const fala = (quem, txt) => `<div class="ag-fala ag-${GUIA}"><img src="${GUIA === 'nena' ? NENA : NANY}" alt="${NOME_GUIA}"><p><b>${NOME_GUIA}:</b> ${txt}</p></div>`;
  const estrelasTxt = n => '★'.repeat(n) + '☆'.repeat(3 - n);

  // ---------- peças compartilhadas (também usadas na Caça aos Diamantes) ----------
  let p = ler();
  const liberada = i => i === 0 || FASES[i - 1].missoes.every((_, j) => (p.estrelas[chaveM(FASES[i - 1], j)] || 0) >= 1);
  /** Monta as opções de uma missão em `ops` e chama concluir(estrelas, comentário). Funciona com mouse, toque e teclado (1–9, setas, Enter). */
  function perguntaUI(ops, m, concluir) {
    let feito = false;
    const fim = (est, txt) => { feito = true; window.MarySons?.tocar(est >= 3 ? 'vitoria' : est ? 'acerto' : 'erro'); concluir(est, txt); };
    if (m.tipo === 'escolha') {
      embaralhar(m.opcoes).forEach(([t, nota, coment], n) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'ag-op'; b.innerHTML = `<kbd>${n + 1}</kbd> ${esc(t)}`; b.addEventListener('click', () => { if (feito) return; ops.querySelectorAll('button').forEach(x => (x.disabled = true)); b.classList.add(nota >= 3 ? 'is-otima' : nota >= 2 ? 'is-boa' : 'is-fraca'); fim(nota, esc(coment)); }); ops.append(b); });
    } else if (m.tipo === 'multi') {
      const marcadas = new Set();
      const conta = document.createElement('p'); conta.className = 'ag-conta'; conta.textContent = `Escolha ${m.k}`;
      const ok = document.createElement('button'); ok.type = 'button'; ok.className = 'ag-btn'; ok.textContent = 'Conferir (Enter)'; ok.disabled = true;
      embaralhar(m.opcoes).forEach(([t, certa], n) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'ag-op ag-chip'; b.innerHTML = `<kbd>${n + 1}</kbd> ${esc(t)}`; b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', () => { if (feito) return; if (marcadas.has(b)) marcadas.delete(b); else if (marcadas.size < m.k) marcadas.add(b); b.setAttribute('aria-pressed', String(marcadas.has(b))); conta.textContent = `${marcadas.size} de ${m.k}`; ok.disabled = marcadas.size !== m.k; });
        b.dataset.certa = certa ? '1' : ''; ops.append(b); });
      ok.addEventListener('click', () => { if (feito || ok.disabled) return; const acertos = [...marcadas].filter(b => b.dataset.certa).length; ops.querySelectorAll('.ag-chip').forEach(b => { b.disabled = true; b.classList.add(b.dataset.certa ? 'is-otima' : marcadas.has(b) ? 'is-fraca' : 'is-neutra'); }); ok.remove(); fim(acertos, `${acertos} de ${m.k} certas. ${esc(m.dica)}`); });
      ops.append(conta, ok);
    } else {
      const escolha = [];
      const alvo = document.createElement('ol'); alvo.className = 'ag-ordem';
      embaralhar(m.itens).forEach((t, n) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'ag-op'; b.innerHTML = `<kbd>${n + 1}</kbd> ${esc(t)}`;
        b.addEventListener('click', () => { if (b.disabled || feito) return; escolha.push(t); b.disabled = true; const li = document.createElement('li'); li.textContent = t; alvo.append(li);
          if (escolha.length === m.itens.length) { const certos = escolha.filter((x, k) => x === m.itens[k]).length, n2 = m.itens.length; const est = certos === n2 ? 3 : certos >= Math.ceil(n2 / 2) ? 2 : certos >= 1 ? 1 : 0;
            [...alvo.children].forEach((li2, k) => li2.classList.add(escolha[k] === m.itens[k] ? 'is-otima' : 'is-fraca'));
            fim(est, `${certos} de ${n2} na posição certa. A ordem é: ${m.itens.map(esc).join(' → ')}. ${esc(m.dica)}`); } });
        ops.append(b); });
      ops.append(alvo);
    }
    // teclado: números escolhem, setas andam entre as opções, Enter confirma
    const tecla = e => {
      if (!ops.isConnected) { document.removeEventListener('keydown', tecla, true); return; }
      if (feito || e.target.closest?.('input,textarea')) return;
      const bts = [...ops.querySelectorAll('.ag-op:not(:disabled)')];
      const n = Number(e.key);
      if (n >= 1 && n <= 9) { const b = [...ops.querySelectorAll('.ag-op')][n - 1]; if (b && !b.disabled) { e.preventDefault(); e.stopPropagation(); b.click(); } return; }
      if (['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft'].includes(e.key) && bts.length) {
        e.preventDefault(); e.stopPropagation(); const i = bts.indexOf(document.activeElement); const d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1;
        bts[(i + d + bts.length) % bts.length].focus(); return;
      }
      // conserto (30/11): com as opções escolhidas pelo teclado o foco fica numa opção e o Enter não conferia — a missão de
      // "escolha 3" travava a fase de Missões da Caça aos Diamantes. Agora, com a quantidade certa marcada, Enter confere.
      if (e.key === 'Enter') { const ok = ops.querySelector('.ag-btn:not(:disabled)'); if (ok) { e.preventDefault(); e.stopPropagation(); ok.click(); } }
    };
    document.addEventListener('keydown', tecla, true);
    setTimeout(() => ops.querySelector('.ag-op')?.focus({ preventScroll: true }), 30);
  }
  /** Soma estrelas e seguidores de uma missão e dispara as conquistas. */
  function pontuar(i, j, estrelas, evento, doDia = false) {
    p = ler();
    const f = FASES[i], k = chaveM(f, j), antes = p.estrelas[k] || 0, ganhou = Math.max(0, estrelas - antes) * 60 * (i + 1) + (estrelas ? 20 : 0);
    let bonus = 0; if (doDia && estrelas > 0 && p.diaBonus !== hoje()) { bonus = ganhou + 100; p.diaBonus = hoje(); }
    if (estrelas > antes) p.estrelas[k] = estrelas;
    p.seguidores += ganhou + bonus; gravar(p);
    if (estrelas && f.missoes.every((_, x) => (p.estrelas[chaveM(f, x)] || 0) >= 1)) evento?.('agencia_fase', f.id);
    if (estrelas && FASES.every(ff => ff.missoes.every((_, x) => (p.estrelas[chaveM(ff, x)] || 0) >= 1))) evento?.('agencia_completa');
    return { ganhou, bonus };
  }
  window.MaryAgencia = { FASES, perguntaUI, pontuar, ler: () => (p = ler()), gravar: x => { p = x; gravar(x); }, liberada: i => { p = ler(); return liberada(i); }, chaveM, fala, esc, NENA, NANY };

  window.MaryAppsRegistro.agencia = {
    montar(w, { evento, abrir }) {
      const c = w.corpo; c.className = 'os-win-corpo ag';
      p = ler();
      const cargo = () => [...CARGOS].reverse().find(([min]) => p.seguidores >= min)[1];
      const totalEstrelas = () => Object.values(p.estrelas).reduce((a, b) => a + b, 0);
      const missaoDoDia = () => { const lista = []; FASES.forEach((f, i) => liberada(i) && f.missoes.forEach((_, j) => lista.push([i, j]))); const n = [...hoje()].reduce((a, ch) => a + ch.charCodeAt(0), 0); return lista[n % lista.length]; };
      const topo = () => `<div class="ag-topo"><b>📱 Agência MA RY</b><span>💼 ${cargo()}</span><span>👥 ${p.seguidores.toLocaleString('pt-BR')} seguidores</span><span>⭐ ${totalEstrelas()}/${FASES.length * 12}</span><span>💎 ${(p.diamantesTotal || 0).toLocaleString('pt-BR')}</span></div>`;
      // menu com setas
      const navSetas = (sel) => { const bts = [...c.querySelectorAll(sel)]; bts[0]?.focus({ preventScroll: true });
        c.onkeydown = e => { const i = bts.indexOf(document.activeElement); if (i < 0) return; if (['ArrowRight', 'ArrowDown'].includes(e.key)) { e.preventDefault(); bts[(i + 1) % bts.length].focus(); } if (['ArrowLeft', 'ArrowUp'].includes(e.key)) { e.preventDefault(); bts[(i - 1 + bts.length) % bts.length].focus(); } }; };

      function inicio() {
        p = ler();
        c.innerHTML = topo() + fala('nena', p.seguidores ? 'Que bom te ver de volta! Escolhe o jogo de hoje. 💗' : 'Bem-vinda(o) à Agência MA RY! Eu sou a ' + NOME_GUIA + ' e vou te trazer os clientes.' + ' Bora crescer esse perfil? 💗')
          + `<div class="ag-hub"><button type="button" class="ag-hub-bt" data-j="aventura"><span>💎</span><b>Caça aos Diamantes</b><small>pule, corra e cumpra missões</small></button>
            <button type="button" class="ag-hub-bt" data-j="labirinto"><span>👾</span><b>Labirinto Viral</b><small>pegue as curtidas e fuja dos haters</small></button>
            <button type="button" class="ag-hub-bt" data-j="missoes"><span>🗺️</span><b>Missões da agência</b><small>responda e ganhe estrelas</small></button></div>`;
        c.querySelectorAll('[data-j]').forEach(b => b.addEventListener('click', () => b.dataset.j === 'missoes' ? mapa() : abrir(b.dataset.j)));
        navSetas('.ag-hub-bt');
      }
      function mapa() {
        p = ler();
        const [dI, dJ] = missaoDoDia(), bonusFeito = p.diaBonus === hoje();
        c.innerHTML = topo() + fala('nany', bonusFeito ? 'Missão do dia concluída! Volte amanhã para outra. ⭐' : `Missão do dia: <b>${esc(FASES[dI].missoes[dJ].titulo)}</b> (${esc(FASES[dI].cliente)}) vale seguidores em dobro! 🔥`)
          + `<div class="ag-mapa">${FASES.map((f, i) => { const est = f.missoes.reduce((a, _, j) => a + (p.estrelas[chaveM(f, j)] || 0), 0), ok = liberada(i);
            return `<button type="button" class="ag-fase${ok ? '' : ' is-trancada'}" data-f="${i}" style="--cor:${f.cor}" ${ok ? '' : 'disabled'}><span class="ag-fase-ico">${ok ? f.ico : '🔒'}</span><b>Fase ${i + 1}</b><small>${esc(f.cliente)}</small><span class="ag-estrelas">${est}/12 ★</span></button>`; }).join('')}</div>
          <div class="ag-acoes">${bonusFeito ? '' : '<button type="button" class="ag-btn ag-dia" data-dia>🔥 Missão do dia</button>'}<button type="button" class="ag-btn2" data-voltar>◀ Voltar</button></div>`;
        c.querySelectorAll('[data-f]').forEach(b => b.addEventListener('click', () => fase(Number(b.dataset.f))));
        c.querySelector('[data-dia]')?.addEventListener('click', () => missao(dI, dJ, true));
        c.querySelector('[data-voltar]').addEventListener('click', inicio);
        navSetas('.ag-fase:not(:disabled), .ag-dia, [data-voltar]');
      }
      function fase(i) {
        const f = FASES[i];
        c.innerHTML = topo() + fala('nany', esc(f.chegada)) + `<h3 class="ag-tit" style="--cor:${f.cor}">${f.ico} ${esc(f.cliente)}</h3><div class="ag-missoes">${f.missoes.map((m, j) => { const e = p.estrelas[chaveM(f, j)] || 0, ok = j === 0 || (p.estrelas[chaveM(f, j - 1)] || 0) >= 1;
          return `<button type="button" class="ag-missao${ok ? '' : ' is-trancada'}" data-m="${j}" ${ok ? '' : 'disabled'}><span>${ok ? j + 1 : '🔒'}</span><b>${esc(m.titulo)}</b><small class="ag-estrelas">${estrelasTxt(e)}</small></button>`; }).join('')}</div><button type="button" class="ag-btn2" data-voltar>◀ Voltar ao mapa</button>`;
        c.querySelectorAll('[data-m]').forEach(b => b.addEventListener('click', () => missao(i, Number(b.dataset.m))));
        c.querySelector('[data-voltar]').addEventListener('click', mapa);
        navSetas('.ag-missao:not(:disabled), [data-voltar]');
      }
      function missao(i, j, doDia = false) {
        c.onkeydown = null;
        const f = FASES[i], m = f.missoes[j];
        c.innerHTML = topo() + `<div class="ag-missao-tela" style="--cor:${f.cor}"><p class="ag-sub">${f.ico} ${esc(f.cliente)} · missão ${j + 1}: <b>${esc(m.titulo)}</b>${doDia ? ' · 🔥 missão do dia' : ''}</p>
          ${m.dados ? fala('nany', esc(m.dados)) : ''}<p class="ag-perg">${esc(m.pergunta)}</p><div class="ag-ops"></div><div class="ag-resultado"></div></div>`;
        const ops = c.querySelector('.ag-ops'), res = c.querySelector('.ag-resultado');
        perguntaUI(ops, m, (estrelas, comentario) => {
          const { ganhou, bonus } = pontuar(i, j, estrelas, evento, doDia);
          res.innerHTML = `<div class="ag-estrelao ${estrelas ? '' : 'is-zero'}">${estrelasTxt(estrelas)}</div>` + fala('nena', comentario + (estrelas ? ` <br><small>+${(ganhou + bonus).toLocaleString('pt-BR')} seguidores${bonus ? ' (bônus do dia! 🔥)' : ''}</small>` : ' Tenta de novo, você consegue! 💪'))
            + `<div class="ag-acoes"><button type="button" class="ag-btn2" data-a="repetir">🔁 Repetir</button>${estrelas && j < f.missoes.length - 1 ? '<button type="button" class="ag-btn" data-a="prox">Próxima missão ▶</button>' : ''}${estrelas && j === f.missoes.length - 1 ? '<button type="button" class="ag-btn" data-a="mapa">Fase concluída! Ver mapa 🗺️</button>' : ''}<button type="button" class="ag-btn2" data-a="fase">Ver missões</button></div>`;
          res.querySelector('[data-a=repetir]').addEventListener('click', () => missao(i, j));
          res.querySelector('[data-a=prox]')?.addEventListener('click', () => missao(i, j + 1));
          res.querySelector('[data-a=mapa]')?.addEventListener('click', mapa);
          res.querySelector('[data-a=fase]').addEventListener('click', () => fase(i));
          res.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          navSetas('.ag-resultado button');
          (res.querySelector('[data-a=prox], [data-a=mapa]') || res.querySelector('[data-a=repetir]'))?.focus({ preventScroll: true });
        });
      }
      inicio();
    },
  };
})();
