// Modo ensaio da Nena (só para a administradora testar): respostas PRONTAS, sem IA, sem gastar créditos e sem gravar nada no servidor.
// Serve para ver a janela, os sons, os winks, o aviso e o "chamar atenção" funcionando. Não é a Nena de verdade.
(function () {
  if (window.MaryNenaEnsaio) return;
  const CHAVE = 'mary-nena-ensaio';
  const ler = () => { try { return sessionStorage.getItem(CHAVE) === '1'; } catch { return false; } };
  const gravar = v => { try { v ? sessionStorage.setItem(CHAVE, '1') : sessionStorage.removeItem(CHAVE); } catch {} };
  const espera = ms => new Promise(r => setTimeout(r, ms));
  const sorteia = l => l[Math.floor(Math.random() * l.length)];
  const sem = t => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

  const PROJETOS = {
    portexcondo: 'o PortexCondo, nosso ecossistema de gestão condominial',
    portexlite: 'o PortexLite, gestão condominial sob encomenda',
    movvo: 'o movvo, controle de acesso por tag',
    portextv: 'o PortexTV, comunicação visual em telas',
    mollo: 'o projeto Mollo',
    zekoo: 'o projeto Zekoo',
    versso: 'o projeto Versso',
    gadasi: 'o projeto Gadasi',
    diggoo: 'o projeto Diggoo',
    mille: 'o projeto Mille',
    commo: 'o projeto Commo',
    'social-media': 'os conteúdos de social media',
  };
  const projetoDaPagina = () => { const m = location.pathname.match(/^\/scrap\/([a-z-]+)/); return m && PROJETOS[m[1]]; };
  const jogando = () => !!document.querySelector('.pub-win:not([hidden]), .os-win:not([hidden])');

  // Roteiro: palavras-chave → respostas no jeito da Nena, seguindo as regras (sem preço, sem prometer resultado, sem pedir senha).
  const ROTEIRO = [
    [/senha|cartao|cpf|token/, ['Opa, senha e dado sensível aqui não, tá? 🙈 Nem eu nem a Mary pedimos isso pelo chat. Me conta o que você precisa que eu te ajudo de outro jeito!']],
    [/preco|valor|quanto custa|orcamento|custa|pacote/, ['Preço eu não sei mesmo, juro! 💸 Cada projeto da MA RY é montado sob medida pela Mary. O que eu posso fazer é entender o que você precisa e marcar uma conversa com ela. Bora?', 'Essa parte é com a Mary: toda proposta é personalizada. Me conta um pouquinho do seu negócio que eu já deixo tudo encaminhado pra ela. 💌']],
    [/condominio|portexcondo|sindic|portaria/, ['Ahhh, condomínio é com o PortexCondo! 🏢 Ele organiza a gestão do condomínio num lugar só. Quer que eu marque uma conversa com a Mary pra ela te mostrar como funciona?']],
    [/social media|instagram|post|conteudo|reels|feed/, ['Social media é a praia da Mary! 📱 Ela cria conteúdo com estratégia, humor e personalidade, nada de post genérico. Qual é o seu negócio? Assim eu entendo melhor o que faz sentido pra você.']],
    [/site|sistema|automac|integrac|app/, ['Sistema e automação também rolam por aqui! ⚙️ Me conta qual é a dor: muita planilha, muito retrabalho, atendimento bagunçado? Aí eu encaminho certinho pra Mary avaliar.']],
    [/jogo|jogar|paciencia|campo minado|diamante|labirinto|quiz/, ['Os jogos ficam em Iniciar › Todos os programas › Jogos! 🎮 Pode jogar à vontade, sem cadastro. Eu fico quietinha aqui no canto e não te atrapalho. 😉']],
    [/reuniao|agendar|marcar|horario|conversa com a mary|call/, ['Amo! 📅 No modo ensaio eu não marco nada de verdade, mas na vida real eu veria os horários livres da Mary e só confirmaria depois da agenda responder. A Mary atende de segunda a sexta, das 10h às 18h.']],
    [/humano|pessoa|atendente|whatsapp|falar com a mary/, ['Claro! A Mary atende de segunda a sexta, das 10h às 18h. Se preferir, é só clicar no botão rosa do WhatsApp. 💗']],
    [/so olhando|so passeando|so vendo|nada nao|to de boa|curiosidade/, ['Fica à vontade! 🌸 Passeia, joga, explora o museu… se precisar de mim, é só chamar. Prometo não ficar insistindo. 😄']],
    [/garant|seguidores|vender mais|resultado/, ['Vou ser sincera: ninguém sério garante seguidor ou venda, tá? 😅 A MA RY garante as entregas combinadas e muita estratégia. O resultado depende de vários fatores, e a Mary conversa sobre isso com você.']],
    [/obrigad|valeu|brigad/, ['Imagina! 💗 Tô sempre por aqui.', 'De nada! Qualquer coisa, é só chamar. ✨']],
    [/tchau|ate mais|fui|bye/, ['Tchauzinho! 👋 Volta sempre, o site tá sempre aberto pra diversão.']],
    [/voce e ia|e robo|e uma ia|e humana|quem e voce/, ['Sou uma inteligência artificial, a assistente virtual da MA RY! 🤖💗 Posso errar, mas me esforço. Quem decide tudo de verdade é a Mary.']],
    [/^(oi+|ola|oie|eai|e ai|bom dia|boa tarde|boa noite)\b/, ['Oiiii! 💗 Que bom te ver por aqui! Tá procurando alguma coisa ou só dando uma voltinha?', 'Oie! ✨ Me conta, como posso te ajudar hoje?']],
  ];
  function responder(texto) {
    const t = sem(texto);
    for (const [re, respostas] of ROTEIRO) if (re.test(t)) return sorteia(respostas);
    const proj = projetoDaPagina();
    if (proj) return `Vi que você tá olhando ${proj}! 👀 Quer que eu te conte mais ou que eu chame a Mary pra uma conversa?`;
    return sorteia(['Hmm, me conta mais? 🤔 Quero entender direitinho pra te ajudar.', 'Entendi! E isso é pra você ou pro seu negócio? Assim eu te direciono melhor. 💌', 'Boa pergunta! Isso a Mary responde melhor que eu. Quer que eu deixe anotado pra ela?']);
  }
  const entrada = (extra) => ({ from: 'nena', at: new Date().toISOString(), ...extra });

  // Mesmo formato que o servidor devolve, para o chat tratar igual (sons, winks, avisos).
  async function enviar(corpo) {
    await espera(900 + Math.random() * 1200);
    if (corpo.nudge) return { entries: [{ from: 'visitante', nudge: true, at: new Date().toISOString() }, entrada({ text: 'Opa, tô aqui! 😄 Me chamou?' })], status: 'ia' };
    if (corpo.wink) {
      const winks = window.MaryWinks ? (await MaryWinks.load()).items : [];
      const volta = winks.length ? sorteia(winks).id : null;
      return { entries: [entrada(volta ? { text: 'Amei o wink! Toma um de volta: 😘', wink: volta } : { text: 'Amei o wink! 😘' })], status: 'ia' };
    }
    return { entries: [{ from: 'visitante', text: corpo.message || '', at: new Date().toISOString() }, entrada({ text: responder(corpo.message || '') })], status: 'ia' };
  }

  // Faixa dentro da janela da Nena e painel de testes
  function faixa() {
    const win = document.querySelector('#nena-window'); if (!win) return;
    let f = win.querySelector('.ne-faixa');
    if (!ler()) { f?.remove(); return; }
    if (f) return;
    f = document.createElement('div'); f.className = 'ne-faixa'; f.setAttribute('role', 'status');
    f.innerHTML = '<b>🎭 Modo ensaio</b><span>Respostas prontas, sem IA. Nada é gravado.</span><button type="button" data-ne="painel">Testes</button><button type="button" data-ne="sair">Sair</button>';
    win.querySelector('.msn-bar')?.after(f);
    f.addEventListener('click', e => { const b = e.target.closest('[data-ne]'); if (!b) return; if (b.dataset.ne === 'sair') desligar(); else painel(); });
  }
  function painel() {
    document.querySelector('.ne-painel')?.remove();
    const p = document.createElement('div'); p.className = 'ne-painel'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Testes do ensaio da Nena');
    p.innerHTML = `<header><b>🎭 Testes da Nena</b><button type="button" data-ne="x" aria-label="Fechar">×</button></header>
      <button type="button" data-ne="chegada">1. Nena acabou de entrar (som de online)</button>
      <button type="button" data-ne="mensagem">2. Aviso "Nena diz…" (som de nova mensagem)</button>
      <button type="button" data-ne="atencao">3. Chamar atenção (o que acontece aos 5 min parada)</button>
      <button type="button" data-ne="atencao-jogo">3b. Chamar atenção com jogo aberto (não deve aparecer)</button>
      <button type="button" data-ne="nova">Recomeçar a conversa</button>
      <p>Na conversa, experimente: "oi", "quanto custa?", "social media", "condomínio", "quero marcar reunião", "tô só olhando", "você é robô?".</p>`;
    document.body.append(p);
    p.addEventListener('click', async e => {
      const b = e.target.closest('[data-ne]'); if (!b) return;
      const ac = b.dataset.ne;
      if (ac === 'x') return p.remove();
      if (ac === 'chegada') { await MaryWinks?.preparar?.(); MaryWinks?.onlineSound(); MaryChat.aviso({ titulo: 'Atendimento Ma Ry', nome: 'Nena', texto: 'acabou de entrar.', avatar: '/assets/nena.png?v=2', abrir: () => MaryNena.open() }); }
      if (ac === 'mensagem') { await MaryWinks?.preparar?.(); MaryWinks?.messageSound(); MaryChat.aviso({ titulo: 'Atendimento Ma Ry', nome: 'Nena', texto: 'Olá! Sou Nena, assistente virtual da MA RY. Precisa de ajuda?', avatar: '/assets/nena.png?v=2', abrir: () => MaryNena.open() }); }
      if (ac === 'atencao') { p.remove(); MaryNena.close(); MaryChat.wink({ name: 'Nena', avatar: '/assets/nena.png?v=2' }); }
      if (ac === 'atencao-jogo') {
        if (jogando()) b.textContent = '✔ Tem jogo aberto: a Nena NÃO chamou atenção.';
        else b.textContent = 'Abra um jogo antes (Iniciar › Todos os programas › Jogos) e clique de novo.';
      }
      if (ac === 'nova') { try { sessionStorage.removeItem('mary-nena-conversa'); } catch {} location.reload(); }
    });
  }
  function ligar() { gravar(true); try { sessionStorage.removeItem('mary-nena-conversa'); } catch {} location.reload(); }
  function desligar() { gravar(false); document.querySelector('.ne-painel')?.remove(); try { sessionStorage.removeItem('mary-nena-conversa'); } catch {} location.reload(); }

  window.MaryNenaEnsaio = { ativo: ler, enviar, ligar, desligar, painel };
  if (ler()) { faixa(); setTimeout(faixa, 600); }
})();
