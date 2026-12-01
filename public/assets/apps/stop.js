// Stop MA RY (adedonha): sorteia uma letra e você preenche 8 categorias antes do tempo acabar ou aperta STOP.
// A Mary joga junto com um dicionário próprio. Pontos: 10 por resposta confirmada no dicionário e diferente da Mary,
// 5 se for igual à da Mary ou se a palavra não estiver no dicionário (vale pela honestidade), 0 se não começar com a letra.
(function () {
  if (!document.querySelector('link[href^="/assets/apps/palavras.css"]')) { const L = document.createElement('link'); L.rel = 'stylesheet'; L.href = '/assets/apps/palavras.css?v=3'; document.head.append(L); }
  const CATS = [
    ['nome', 'Nome', 'Ana, Amanda, Alice, Antônio, André, Beatriz, Bruna, Bruno, Bia, Carla, Camila, Caio, Carlos, Clara, Daniela, Diego, Davi, Débora, Eduarda, Eduardo, Elisa, Enzo, Fernanda, Felipe, Fábio, Flávia, Gabriela, Gustavo, Giovana, Gabriel, Isabela, Igor, Iara, Ingrid, Juliana, João, Júlia, Jorge, Larissa, Lucas, Letícia, Leonardo, Luana, Mariana, Mary, Marcos, Mateus, Melissa, Natália, Nicolas, Nina, Olívia, Otávio, Patrícia, Paulo, Pedro, Priscila, Rafaela, Rafael, Renata, Rodrigo, Sabrina, Sofia, Samuel, Sérgio, Tatiana, Thiago, Talita, Valentina, Vitória, Vinícius, Viviane'],
    ['lugar', 'Cidade, estado ou país', 'Aracaju, Amazonas, Argentina, Alemanha, Belém, Bahia, Brasil, Bélgica, Belo Horizonte, Curitiba, Ceará, Canadá, Chile, Campinas, Dinamarca, Diadema, Distrito Federal, Espírito Santo, Espanha, Egito, Equador, Florianópolis, Fortaleza, França, Finlândia, Goiânia, Goiás, Grécia, Guarujá, Itália, Irlanda, Índia, Ilhéus, Jundiaí, Japão, João Pessoa, Jamaica, Londrina, Londres, Lisboa, Líbano, Maceió, Manaus, Minas Gerais, México, Natal, Niterói, Noruega, Nova York, Olinda, Osasco, Paraná, Pernambuco, Paris, Portugal, Peru, Recife, Rio de Janeiro, Roma, Rússia, Salvador, Santos, São Paulo, Suíça, Teresina, Tocantins, Tóquio, Turquia, Uberaba, Uberlândia, Uruguai, Vitória, Veneza, Venezuela'],
    ['fruta', 'Fruta, verdura ou legume', 'Abacaxi, Acerola, Alface, Abóbora, Amora, Banana, Batata, Beterraba, Brócolis, Caju, Cenoura, Cereja, Couve, Chuchu, Damasco, Espinafre, Ervilha, Figo, Framboesa, Feijão, Goiaba, Graviola, Inhame, Jabuticaba, Jaca, Jiló, Kiwi, Laranja, Limão, Lichia, Maçã, Manga, Melancia, Morango, Mandioca, Maracujá, Nectarina, Nabo, Pêra, Pêssego, Pepino, Pimentão, Quiabo, Rabanete, Repolho, Romã, Salsinha, Siriguela, Tangerina, Tomate, Tâmara, Uva, Umbu, Vagem'],
    ['animal', 'Animal', 'Abelha, Arara, Avestruz, Baleia, Borboleta, Burro, Cachorro, Cavalo, Cobra, Coelho, Dromedário, Dálmata, Elefante, Esquilo, Ema, Foca, Formiga, Flamingo, Gato, Girafa, Galinha, Golfinho, Hipopótamo, Iguana, Jacaré, Jabuti, Joaninha, Leão, Lobo, Lontra, Macaco, Morcego, Minhoca, Naja, Onça, Ovelha, Orca, Pato, Pinguim, Panda, Papagaio, Rato, Raposa, Rinoceronte, Sapo, Sabiá, Tartaruga, Tigre, Tucano, Tubarão, Urso, Urubu, Vaca, Veado'],
    ['cor', 'Cor', 'Amarelo, Azul, Anil, Bege, Branco, Bordô, Cinza, Ciano, Coral, Creme, Dourado, Esmeralda, Fúcsia, Gelo, Grafite, Índigo, Jade, Laranja, Lilás, Lavanda, Marrom, Magenta, Mostarda, Neon, Nude, Ocre, Ouro, Prata, Preto, Pink, Rosa, Roxo, Rubi, Salmão, Turquesa, Terracota, Uva, Verde, Vermelho, Vinho, Violeta'],
    ['objeto', 'Objeto', 'Agulha, Almofada, Anel, Bola, Bolsa, Borracha, Caneta, Cadeira, Celular, Disquete, Dado, Escova, Espelho, Estojo, Faca, Fita, Garfo, Garrafa, Guarda-chuva, Isqueiro, Ímã, Jarra, Janela, Lápis, Livro, Lanterna, Mesa, Mochila, Martelo, Notebook, Novelo, Óculos, Oclinhos, Panela, Pente, Prato, Relógio, Régua, Sofá, Sapato, Tesoura, Toalha, Telefone, Urna, Vaso, Vassoura, Vela'],
    ['profissao', 'Profissão', 'Advogada, Arquiteta, Atriz, Bombeiro, Bailarina, Barbeiro, Cantora, Cozinheira, Costureira, Dentista, Designer, Diretora, Engenheira, Enfermeira, Eletricista, Fotógrafa, Farmacêutica, Fisioterapeuta, Garçom, Gerente, Influenciadora, Jornalista, Juíza, Locutora, Livreira, Médica, Motorista, Manicure, Nutricionista, Oftalmologista, Professora, Padeiro, Pintora, Programadora, Pedreiro, Recepcionista, Redatora, Social media, Secretária, Sapateiro, Taxista, Técnica, Uróloga, Veterinária, Vendedora'],
    ['tv', 'Filme, série ou novela', 'Avatar, Avenida Brasil, Aladdin, Barbie, Bob Esponja, Chiquititas, Carrossel, Cinderela, Divertida Mente, Dragon Ball, Encanto, Elite, Friends, Floribella, Frozen, Gossip Girl, Grey\'s Anatomy, Gilmore Girls, Harry Potter, High School Musical, Ilha da Fantasia, Interestelar, Jurassic Park, Jumanji, Laços de Família, Lilo e Stitch, Malhação, Matrix, Meninas Malvadas, Mulan, Narnia, Nemo, O Clone, Os Simpsons, Pantanal, Procurando Nemo, Ratatouille, Rebelde, Rei Leão, Shrek, Senhora do Destino, Titanic, Toy Story, Tieta, Up, Velozes e Furiosos, Vale Tudo'],
  ];
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
  const DIC = Object.fromEntries(CATS.map(([id, , lista]) => [id, lista.split(',').map(x => x.trim()).filter(Boolean)]));
  const DICN = Object.fromEntries(Object.entries(DIC).map(([id, l]) => [id, new Set(l.map(norm))]));
  const LETRAS = 'ABCDEFGIJLMNOPRSTV'.split('');
  const TEMPO = 90;
  let parar = () => {};

  window.MaryAppsRegistro.stop = {
    aoFechar: () => { parar(); return true; },
    montar(w) {
      const c = w.corpo; c.classList.add('pl', 'sp');
      let rodada = null, timer = 0, total = 0;
      function capa() {
        c.innerHTML = `<div class="pl-capa sp-capa"><div class="pl-capa-selo">adedonha</div><h3><span class="sp-mao">✋</span>STOP!<br><span>da MA RY</span></h3>
          <ul class="sp-capa-cats">${CATS.map(([, n]) => `<li>${n}</li>`).join('')}</ul>
          <p>Uma letra sorteada, 8 categorias e ${TEMPO} segundos. A Mary joga contra você!</p>
          <button type="button" class="pl-btn" data-jogar>Sortear letra 🎲</button>
          <details class="sp-regras"><summary>Como funcionam os pontos</summary><p>10 pontos por resposta que está no dicionário da Mary e é diferente da dela. 5 pontos se for igual à da Mary ou se a palavra não estiver no dicionário. 0 se não começar com a letra.</p></details></div>`;
        c.querySelector('[data-jogar]').addEventListener('click', sortear);
      }
      function sortear() {
        const letra = LETRAS[Math.floor(Math.random() * LETRAS.length)];
        c.innerHTML = `<div class="sp-sorteio" aria-live="polite"><span class="sp-roleta">A</span><small>Sorteando a letra…</small></div>`;
        const rol = c.querySelector('.sp-roleta'); let k = 0;
        const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
        const giro = setInterval(() => { rol.textContent = LETRAS[k++ % LETRAS.length]; if (k % 2) window.MarySons?.tocar('tique'); }, 70);
        setTimeout(() => { clearInterval(giro); comecar(letra); }, reduz ? 100 : 1100);
      }
      function comecar(letra) {
        rodada = { letra, fim: Date.now() + TEMPO * 1000, acabou: false }; window.MarySons?.tocar('fase'); let ultS = TEMPO;
        c.innerHTML = `<div class="sp-topo"><span class="sp-letra" aria-label="Letra ${letra}">${letra}</span><span class="sp-tempo" data-tempo>${TEMPO}s</span><button type="button" class="sp-stop" data-stop>STOP! ✋</button></div>
          <form class="sp-folha" autocomplete="off">${CATS.map(([id, nome]) => `<label><span>${nome}</span><input name="${id}" maxlength="40" placeholder="${letra}…" spellcheck="false"></label>`).join('')}</form>
          <p class="sp-dica">Aperte STOP quando terminar. Vale com ou sem acento.</p>`;
        c.querySelector('input')?.focus();
        c.querySelector('[data-stop]').addEventListener('click', encerrar);
        c.querySelector('.sp-folha').addEventListener('submit', e => { e.preventDefault(); encerrar(); });
        clearInterval(timer);
        timer = setInterval(() => {
          if (!c.isConnected) return parar();
          const s = Math.max(0, Math.ceil((rodada.fim - Date.now()) / 1000));
          const t = c.querySelector('[data-tempo]'); if (t) { t.textContent = s + 's'; t.classList.toggle('is-pouco', s <= 15); }
          if (s !== ultS) { ultS = s; if (s > 0 && s <= 5) window.MarySons?.tocar('tique'); }
          if (s <= 0) encerrar();
        }, 250);
      }
      function respostaMary(id, letra) {
        const ops = DIC[id].filter(x => norm(x).startsWith(letra));
        return ops.length && Math.random() < .75 ? ops[Math.floor(Math.random() * ops.length)] : '';
      }
      function encerrar() {
        if (!rodada || rodada.acabou) return; rodada.acabou = true; clearInterval(timer); window.MarySons?.tocar('stop');
        const letra = rodada.letra, dados = new FormData(c.querySelector('.sp-folha'));
        let pts = 0, ptsMary = 0;
        const linhas = CATS.map(([id, nome]) => {
          const eu = String(dados.get(id) || '').trim(), mary = respostaMary(id, letra), n = norm(eu), nm = norm(mary);
          let p = 0, nota = '';
          if (!n) nota = 'em branco';
          else if (!n.startsWith(letra)) nota = 'não começa com ' + letra;
          else if (nm && n === nm) { p = 5; nota = 'igual à da Mary'; }
          else if (DICN[id].has(n)) { p = 10; nota = 'confirmada ✓'; }
          else { p = 5; nota = 'fora do dicionário'; }
          const pm = !nm ? 0 : n === nm ? 5 : 10;
          pts += p; ptsMary += pm;
          return `<tr><th>${nome}</th><td>${eu ? escHtml(eu) : '—'}<small>${nota}</small></td><td class="sp-pts">${p}</td><td>${mary || '—'}</td><td class="sp-pts">${pm}</td></tr>`;
        }).join('');
        total += pts;
        const ganhou = pts > ptsMary, empate = pts === ptsMary;
        setTimeout(() => window.MarySons?.tocar(ganhou ? 'vitoria' : empate ? 'acerto' : 'derrota'), 450);
        c.innerHTML = `<div class="sp-topo"><span class="sp-letra">${letra}</span><b class="sp-placar">Você ${pts} × ${ptsMary} Mary</b></div>
          <div class="pl-fim ${ganhou ? 'is-ok' : empate ? '' : 'is-erro'}" role="status"><b>${ganhou ? 'Você ganhou da Mary! 🎉' : empate ? 'Empatou! 🤝' : 'A Mary ganhou essa… 😏'}</b><span>Total da sessão: ${total} pontos</span></div>
          <div class="sp-tabela-wrap"><table class="sp-tabela"><thead><tr><th>Categoria</th><th>Você</th><th>Pts</th><th>Mary</th><th>Pts</th></tr></thead><tbody>${linhas}</tbody></table></div>
          <div class="sp-acoes"><button type="button" class="pl-btn" data-de-novo>Nova letra 🎲</button><button type="button" class="pl-btn-2" data-capa>Capa</button></div>`;
        c.querySelector('[data-de-novo]').addEventListener('click', sortear);
        c.querySelector('[data-capa]').addEventListener('click', capa);
        if (pts) window.MaryApps?.pontuar?.('stop', pts);
      }
      const escHtml = v => String(v).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
      parar = () => { clearInterval(timer); parar = () => {}; };
      capa();
    },
  };
})();
