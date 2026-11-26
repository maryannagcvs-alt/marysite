// Gabaritei os Anos 00: 30 coisas que todo mundo que viveu os anos 90/2000 fez. Responde "Já!" ou "Nunca" (S/N, ←/→, 1/2).
(function () {
  if (!document.querySelector('link[href^="/assets/apps/anos00.css"]')) { const L = document.createElement('link'); L.rel = 'stylesheet'; L.href = '/assets/apps/anos00.css?v=1'; document.head.append(L); }
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // [emoji, "você já…", comentário se "Já!", comentário se "Nunca"]
  const ITENS = [
    ['🎵', 'baixou música no Ares', 'E torceu para não vir vírus junto com a música. 😅', 'Nem um MP3 com nome errado? Impressionante.'],
    ['🏏', 'jogou bets na rua', 'Com taco de madeira e lata de óleo de casinha. Clássico!', 'A rua sentiu a sua falta.'],
    ['🤸', 'pulou elástico', 'Joelho, cintura, sovaco… quem chegava no pescoço era lenda.', 'Nem na altura do tornozelo?!'],
    ['🔮', 'leu o horóscopo do João Bidu', 'E acreditou em cada palavra. Principalmente na parte do amor.', 'Seu signo ficou sem saber das previsões.'],
    ['📰', 'leu a revista Capricho', 'Teste de "qual garoto combina com você" era ciência exata.', 'Os testes da revista ficaram sem resposta!'],
    ['🌀', 'rodou Beyblade', '3, 2, 1… deixa rasgar! 🌪️', 'A arena ficou parada sem você.'],
    ['📻', 'gravou música do rádio em fita', 'E o locutor falou bem em cima da parte boa.', 'Nem uma fita gravada com vinheta da rádio?'],
    ['🐣', 'cuidou de um bichinho virtual', 'Até na hora da aula ele pedia comida.', 'Nenhum bichinho morreu de fome com você. Pelo menos isso!'],
    ['🥏', 'colecionou discos que vinham no salgadinho', 'E jogou "bafo" valendo os repetidos.', 'Os salgadinhos eram só salgadinhos para você?'],
    ['💌', 'trocou papel de carta', 'Os mais bonitos ficavam guardados e nunca eram usados.', 'A pasta de papéis de carta não foi a mesma.'],
    ['📔', 'respondeu caderno de perguntas', 'Nome, signo, cor favorita, crush… tudo registrado.', 'Aqui no site tem um caderno esperando por você! 📔'],
    ['📳', 'chamou atenção de alguém no messenger', 'A janela tremeu e o coração também.', 'Nem um "chamar atenção" de leve?'],
    ['👥', 'deixou depoimento no Orkut', 'E esperou a pessoa aceitar. Ansiedade pura.', 'Seu perfil era um mistério.'],
    ['🖥️', 'foi à lan house', 'Uma hora de internet e muita vontade de viver.', 'Nenhuma ficha de uma hora? Raro!'],
    ['📺', 'acordou cedo para ver desenho na TV', 'No fim de semana, mais cedo que em dia de aula. 🥣', 'Dormir também é uma escolha válida.'],
    ['🐍', 'jogou o joguinho da cobrinha no celular', 'E a cobra sempre batia no próprio rabo.', 'A cobrinha ficou com fome.'],
    ['📱', 'mandou torpedo com abreviação', '"vc vem? bjs" — 160 caracteres bem gastos.', 'Nunca economizou caractere? Que luxo!'],
    ['🌙', 'esperou dar meia-noite para usar a internet', 'O pulso ficava mais barato e a noite, mais longa.', 'Sortuda(o) com internet liberada!'],
    ['🎮', 'soprou o cartucho do videogame', 'Ninguém sabe se funcionava, mas todo mundo soprava.', 'Seus cartuchos sempre funcionaram de primeira? Impossível.'],
    ['🦋', 'usou presilha de borboleta ou gel no cabelo', 'Quanto mais, melhor. Brilho era obrigatório.', 'Seu cabelo foi poupado da era do gel.'],
    ['📗', 'completou (ou quase) um álbum de figurinhas', '"Tenho, tenho, falta!" no portão da escola.', 'Nem um álbum começado?'],
    ['🏐', 'brincou de queimada no recreio', 'E sempre tinha alguém que jogava forte demais.', 'Escapou de todas as boladas!'],
    ['🍬', 'colou tatuagem de chiclete', 'O chiclete durava 2 minutos, a tatuagem a semana toda.', 'Braço limpinho a infância inteira?'],
    ['📺', 'assistiu Malhação', 'E sabe cantar pelo menos uma música da trilha. 🎶', 'Nem um capítulo? Na hora do lanche?'],
    ['💿', 'gravou um CD e escreveu o nome com caneta', '"Músicas boas 3 (a melhor)". Arte pura.', 'Nenhum CD com letra de caneta? Sério?'],
    ['📿', 'usou pulseirinhas de silicone coloridas', 'Cada cor tinha um significado secreto…', 'Seu braço não entrou na moda.'],
    ['📞', 'ligou para a rádio para pedir música', 'E ficou ouvindo para escutar o próprio nome.', 'A rádio nunca soube do seu gosto musical.'],
    ['🎨', 'desenhou no Paint do computador', 'Com o balde de tinta vazando para o desenho todo.', 'Aqui no site tem um Paint para você estrear! 🎨'],
    ['☎️', 'decorou o telefone fixo dos amigos', 'Ainda lembra de algum de cabeça, confessa.', 'Agenda de papel ou memória fraca?'],
    ['🎧', 'dividiu o fone de ouvido com alguém', 'Um lado para cada, e a música mais romântica do mundo.', 'Fone é pessoal, entendemos.'],
  ];
  const TITULOS = [[30, 'GABARITOU! Lenda viva dos anos 00 👑'], [26, 'Patrimônio histórico dos anos 2000 🏛️'], [20, 'Raiz, com orgulho 🌱'], [12, 'Cria dos anos 2000 (com ressalvas) 😌'], [5, 'Visitante do milênio 🛸'], [0, 'Chegou agora, mas é bem-vinda(o)! 💗']];

  window.MaryAppsRegistro.anos00 = {
    montar(w, { evento }) {
      const c = w.corpo; c.className = 'os-win-corpo a0';
      let i = 0, respostas = [];
      function inicio() {
        i = 0; respostas = [];
        c.innerHTML = `<div class="a0-capa"><span class="a0-logo">GABARITEI<br><b>OS ANOS 00</b></span><p>30 coisas que todo mundo que viveu os anos 90 e 2000 fez.<br>Quantas você viveu?</p><button type="button" class="a0-btn" data-ir>Começar (Enter)</button></div>`;
        c.querySelector('[data-ir]').addEventListener('click', carta); c.querySelector('[data-ir]').focus({ preventScroll: true });
      }
      function carta() {
        const [ico, txt] = ITENS[i];
        c.innerHTML = `<div class="a0-topo"><span>${i + 1}/30</span><i style="--v:${(i / 30) * 100}%"></i><span>✔ ${respostas.filter(Boolean).length}</span></div>
          <div class="a0-carta"><span class="a0-ico">${ico}</span><p>Você já…</p><h3>${esc(txt)}?</h3></div>
          <div class="a0-bts"><button type="button" class="a0-nao" data-r="0">✖ Nunca <kbd>N</kbd></button><button type="button" class="a0-sim" data-r="1">✔ Já! <kbd>S</kbd></button></div><p class="a0-coment" aria-live="polite"></p>`;
        c.querySelectorAll('[data-r]').forEach(b => b.addEventListener('click', () => responder(b.dataset.r === '1')));
        c.querySelector('.a0-sim').focus({ preventScroll: true });
      }
      let travado = false;
      function responder(sim) {
        if (travado) return; travado = true;
        respostas[i] = sim; window.MarySons?.tocar('virar');
        const cm = c.querySelector('.a0-coment'); cm.textContent = ITENS[i][sim ? 2 : 3];
        c.querySelector('.a0-carta').classList.add(sim ? 'is-sim' : 'is-nao');
        c.querySelectorAll('[data-r]').forEach(b => (b.disabled = true));
        setTimeout(() => { travado = false; i++; if (i < ITENS.length) carta(); else fim(); }, 1300);
      }
      function fim() {
        const n = respostas.filter(Boolean).length, titulo = TITULOS.find(([min]) => n >= min)[1];
        window.MarySons?.tocar('vitoria');
        if (n) window.MaryApps?.pontuar?.('anos00', n); // pontos MA RY: 1 por resposta certa
        evento('anos00_jogou'); if (n === 30) evento('anos00_gabarito');
        const faltou = ITENS.filter((_, k) => !respostas[k]);
        const texto = `Gabaritei os Anos 00: ${n}/30 — ${titulo}\nJoga também no site da MA RY! 💾`;
        c.innerHTML = `<div class="a0-capa"><span class="a0-nota">${n}<small>/30</small></span><h3>${esc(titulo)}</h3>
          ${faltou.length ? `<details><summary>O que faltou viver (${faltou.length})</summary><ul>${faltou.map(([ico, t]) => `<li>${ico} ${esc(t)}</li>`).join('')}</ul></details>` : '<p>Você viveu tudo! Os anos 2000 agradecem. 💾✨</p>'}
          <div class="a0-acoes"><button type="button" class="a0-btn" data-a="copiar">Copiar meu resultado</button><button type="button" class="a0-btn2" data-a="de-novo">Jogar de novo</button></div></div>`;
        c.querySelector('[data-a=copiar]').addEventListener('click', e => navigator.clipboard?.writeText(texto).then(() => { e.target.textContent = 'Copiado! ✔'; }).catch(() => prompt('Copie:', texto)));
        c.querySelector('[data-a=de-novo]').addEventListener('click', inicio);
        c.querySelector('[data-a=copiar]').focus({ preventScroll: true });
      }
      // teclado: S/N, setas, 1/2
      c.addEventListener('keydown', e => {
        if (!c.querySelector('.a0-carta') || travado) return;
        const k = e.key.toLowerCase();
        if (k === 's' || k === 'arrowright' || k === '2') { e.preventDefault(); responder(true); }
        if (k === 'n' || k === 'arrowleft' || k === '1') { e.preventDefault(); responder(false); }
      });
      inicio();
    },
  };
})();
