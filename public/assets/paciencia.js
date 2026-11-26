// Paciência (Klondike) da MA RY: clique numa carta para selecionar e clique no destino para mover.
// Duplo clique manda a carta para as pilhas de saída. Visual próprio (verso rosa MA RY).
(function paciencia() {
  const box = document.getElementById('jogo-paciencia');
  if (!box) return;
  const NAIPES = ['♥', '♦', '♣', '♠'], VAL = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const verm = c => c.n < 2;
  let estoque, descarte, saida, mesa, sel, movs, vira3 = false, historico;

  box.innerHTML = `<div class="pc-barra"><button type="button" data-novo>Novo jogo</button><button type="button" data-desfazer>Desfazer</button><label><input type="checkbox" data-tres> Virar 3</label><span data-placar></span></div><div class="pc-mesa" data-mesa></div><p class="pc-dica">Clique numa carta e depois no destino · duplo clique manda para as saídas</p>`;
  const $ = s => box.querySelector(s), area = $('[data-mesa]');

  function novo() {
    const b = []; for (let n = 0; n < 4; n++) for (let v = 1; v <= 13; v++) b.push({ n, v, aberta: false });
    for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
    mesa = Array.from({ length: 7 }, (_, i) => { const col = b.splice(0, i + 1); col[i].aberta = true; return col; });
    estoque = b; descarte = []; saida = [[], [], [], []]; sel = null; movs = 0; historico = [];
    desenhar();
  }
  const foto = () => JSON.stringify({ estoque, descarte, saida, mesa, movs });
  const guardar = () => { historico.push(foto()); if (historico.length > 200) historico.shift(); };
  function desfazer() { const h = historico.pop(); if (!h) return; ({ estoque, descarte, saida, mesa, movs } = JSON.parse(h)); sel = null; desenhar(); }

  const carta = (c, attrs = '') => c.aberta
    ? `<div class="pc-carta ${verm(c) ? 'is-verm' : ''}" ${attrs}><span>${VAL[c.v - 1]}${NAIPES[c.n]}</span><b>${NAIPES[c.n]}</b><span class="pc-inv">${VAL[c.v - 1]}${NAIPES[c.n]}</span></div>`
    : `<div class="pc-carta is-verso" ${attrs}></div>`;
  const ehSel = (lugar, i, k) => sel && sel.lugar === lugar && sel.i === i && (k === undefined || k >= sel.k);

  function desenhar() {
    const topo = descarte.slice(vira3 ? -3 : -1);
    area.innerHTML = `<div class="pc-linha">
      <div class="pc-pilha" data-estoque>${estoque.length ? carta({ aberta: false }) : '<span class="pc-recicla">↻</span>'}</div>
      <div class="pc-pilha pc-descarte">${topo.map((c, k) => carta(c, `data-lugar="descarte" style="--d:${k}" ${k === topo.length - 1 ? '' : 'data-morta'} class-sel="${ehSel('descarte', 0) && k === topo.length - 1}"`)).join('')}</div>
      <div class="pc-vao"></div>
      ${saida.map((p, i) => `<div class="pc-pilha pc-saida" data-lugar="saida" data-i="${i}">${p.length ? carta(p[p.length - 1], `data-lugar="saida" data-i="${i}" class-sel="${ehSel('saida', i)}"`) : `<span>${NAIPES[i]}</span>`}</div>`).join('')}
    </div><div class="pc-linha pc-colunas">${mesa.map((col, i) => `<div class="pc-coluna" data-lugar="mesa" data-i="${i}">${col.map((c, k) => carta(c, `data-lugar="mesa" data-i="${i}" data-k="${k}" style="--k:${k}" class-sel="${c.aberta && ehSel('mesa', i, k)}"`)).join('') || '<div class="pc-vazio">K</div>'}</div>`).join('')}</div>`;
    area.querySelectorAll('[class-sel="true"]').forEach(el => el.classList.add('is-sel'));
    const ganhou = saida.every(p => p.length === 13);
    $('[data-placar]').textContent = ganhou ? `Você ganhou em ${movs} movimentos! 💗` : `Movimentos: ${movs}`;
    if (ganhou) area.classList.add('is-ganhou'); else area.classList.remove('is-ganhou');
  }

  function pegar() { // cartas selecionadas
    if (!sel) return [];
    if (sel.lugar === 'descarte') return descarte.slice(-1);
    if (sel.lugar === 'saida') return saida[sel.i].slice(-1);
    return mesa[sel.i].slice(sel.k);
  }
  function tirar() {
    if (sel.lugar === 'descarte') descarte.pop();
    else if (sel.lugar === 'saida') saida[sel.i].pop();
    else { mesa[sel.i].splice(sel.k); const ult = mesa[sel.i][mesa[sel.i].length - 1]; if (ult && !ult.aberta) ult.aberta = true; }
  }
  const podeSaida = (c, i, qtd) => qtd === 1 && c.n === i && c.v === saida[i].length + 1;
  const podeMesa = (c, i) => { const col = mesa[i], t = col[col.length - 1]; return t ? t.aberta && t.v === c.v + 1 && verm(t) !== verm(c) : c.v === 13; };
  function mover(destino, i) {
    const cs = pegar(); if (!cs.length) return false;
    const ok = destino === 'saida' ? podeSaida(cs[0], i, cs.length) : podeMesa(cs[0], i);
    if (!ok || (sel.lugar === destino && sel.i === i)) return false;
    guardar(); tirar();
    (destino === 'saida' ? saida[i] : mesa[i]).push(...cs);
    if (saida.every(p => p.length === 13)) window.MarySons?.tocar('vitoria'); else window.MarySons?.tocar(destino === 'saida' ? 'encaixe' : 'carta');
    movs++; sel = null; desenhar(); return true;
  }
  function automatico(lugar, i, k) {
    sel = { lugar, i, k };
    const cs = pegar(); if (cs.length !== 1) { sel = null; return; }
    if (!mover('saida', cs[0].n)) { sel = null; desenhar(); }
  }

  area.addEventListener('click', e => {
    if (e.target.closest('[data-estoque]')) {
      guardar(); sel = null; window.MarySons?.tocar('carta');
      if (estoque.length) { const n = vira3 ? 3 : 1; for (let k = 0; k < n && estoque.length; k++) { const c = estoque.pop(); c.aberta = true; descarte.push(c); } }
      else { estoque = descarte.reverse().map(c => ({ ...c, aberta: false })); descarte = []; }
      movs++; return desenhar();
    }
    const el = e.target.closest('[data-lugar]'); if (!el || el.hasAttribute('data-morta')) { sel = null; return desenhar(); }
    const lugar = el.dataset.lugar, i = +el.dataset.i || 0, k = el.dataset.k !== undefined ? +el.dataset.k : undefined;
    if (lugar === 'mesa' && k !== undefined && !mesa[i][k].aberta) { // virar carta fechada do topo
      if (k === mesa[i].length - 1) { guardar(); mesa[i][k].aberta = true; movs++; } sel = null; return desenhar();
    }
    if (sel && (lugar === 'mesa' || lugar === 'saida') && mover(lugar, i)) return;
    if (sel && sel.lugar === lugar && sel.i === i && sel.k === k) { sel = null; return desenhar(); }
    const vazio = lugar === 'saida' ? !saida[i].length : lugar === 'mesa' ? !mesa[i].length : !descarte.length;
    sel = vazio ? null : { lugar, i, k: lugar === 'mesa' ? (k ?? mesa[i].length - 1) : undefined };
    desenhar();
  });
  area.addEventListener('dblclick', e => {
    const el = e.target.closest('[data-lugar]'); if (!el) return;
    const lugar = el.dataset.lugar, i = +el.dataset.i || 0;
    if (lugar === 'descarte' && descarte.length) automatico('descarte', 0);
    if (lugar === 'mesa' && mesa[i].length) automatico('mesa', i, mesa[i].length - 1);
  });
  $('[data-novo]').addEventListener('click', novo);
  $('[data-desfazer]').addEventListener('click', desfazer);
  $('[data-tres]').addEventListener('change', e => { vira3 = e.target.checked; novo(); });
  novo();
})();
