// MA RY OS · conquistas e colecionáveis (base usada pelos apps novos).
// Uso: MaryConquistas.registrar('arte_criada') ou MaryConquistas.registrar('easter_egg', 'pasta-secreta').
// Visitante: progresso fica neste navegador. Quem está logado: progresso no servidor (o que fez antes de entrar é levado junto).
// Não toca som e não muda nenhum jogo: o bichinho só é lido.
(function maryConquistas() {
  if (window.MaryConquistas) return;
  const CHAVE = 'mary-conquistas-v1';
  const ler = () => { try { return JSON.parse(localStorage.getItem(CHAVE)) || { eventos: [], vistas: [] }; } catch { return { eventos: [], vistas: [] }; } };
  const gravar = s => { try { localStorage.setItem(CHAVE, JSON.stringify(s)); } catch {} };
  const REF = /^[a-z0-9][a-z0-9-]{0,39}$/;
  let dados = null; // { catalogo, progresso }
  const carregar = () => dados ? Promise.resolve(dados) : fetch('/api/conquistas', { cache: 'no-store' }).then(r => r.json()).then(d => (dados = d));
  const logado = () => Boolean(dados && dados.progresso);

  // mesma regra do servidor (src/conquistas.js · avaliar)
  function avaliar(cat, eventos) {
    const data = new Date().toISOString().slice(0, 10);
    const conquistas = new Set(), itens = new Set(), missoes = [];
    for (const m of cat.missoes) {
      if ((m.inicio && data < m.inicio) || (m.fim && data > m.fim)) continue;
      if (m.passos.every(p => eventos.some(e => e.evento === p.evento && (!p.ref || e.ref === p.ref)))) { missoes.push(m.id); if (m.conquista) conquistas.add(m.conquista); if (m.item) itens.add(m.item); }
    }
    const todos = [...eventos, ...missoes.map(id => ({ evento: 'missao_concluida', ref: id }))];
    const contar = ev => new Set(todos.filter(e => e.evento === ev).map((e, i) => e.ref || '#' + i)).size;
    for (const q of cat.conquistas) if (q.evento && contar(q.evento) >= (q.vezes || 1)) conquistas.add(q.id);
    for (const q of cat.conquistas) if (conquistas.has(q.id) && q.item) itens.add(q.item);
    return { conquistas: [...conquistas], itens: [...itens], missoes };
  }
  const real = (cat, id) => { const q = cat.conquistas.find(x => x.id === id); return q && q.secreta ? { ...q, ...q.revelada } : q; };

  // aviso visual, sem som
  function avisar(q, itens = []) {
    let pilha = document.querySelector('.cq-avisos');
    if (!pilha) { pilha = document.createElement('div'); pilha.className = 'cq-avisos'; pilha.setAttribute('aria-live', 'polite'); document.body.append(pilha); }
    const t = document.createElement('div'); t.className = 'cq-aviso'; t.setAttribute('role', 'status');
    const ico = document.createElement('span'); ico.className = 'cq-ico'; ico.textContent = q.icone || '🏆'; ico.setAttribute('aria-hidden', 'true');
    const txt = document.createElement('div');
    const s = document.createElement('small'); s.textContent = 'Conquista desbloqueada!';
    const b = document.createElement('strong'); b.textContent = q.nome;
    const p = document.createElement('p'); p.textContent = q.descricao || '';
    txt.append(s, b, p);
    if (itens.length) { const g = document.createElement('p'); g.className = 'cq-ganhou'; g.textContent = 'Ganhou: ' + itens.map(i => (i.icone ? i.icone + ' ' : '') + i.nome).join(', '); txt.append(g); }
    const x = document.createElement('button'); x.type = 'button'; x.className = 'cq-x'; x.textContent = '×'; x.setAttribute('aria-label', 'Fechar aviso');
    t.append(ico, txt, x); pilha.append(t);
    const some = () => { t.classList.add('cq-saindo'); setTimeout(() => t.remove(), 350); };
    x.addEventListener('click', some);
    setTimeout(some, 7000);
  }

  async function registrar(evento, ref = '') {
    ref = String(ref || '');
    if (ref && !REF.test(ref)) return null;
    const d = await carregar().catch(() => null);
    if (!d || !d.catalogo.eventos[evento]) return null;
    const cat = d.catalogo, s = ler();
    const unico = cat.eventos[evento].unico || ref;
    if (unico && s.eventos.some(e => e.evento === evento && e.ref === ref)) return null;
    s.eventos.push({ evento, ref, em: Date.now() });
    if (s.eventos.length > 500) s.eventos = s.eventos.slice(-500);
    gravar(s);
    if (logado()) {
      const r = await fetch('/api/conquistas/evento', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ evento, ref }) }).then(x => x.ok ? x.json() : null).catch(() => null);
      if (r) r.novas.forEach((q, i) => avisar(real(cat, q.id) || q, i === 0 ? r.itens : []));
      dados = null; return r;
    }
    // visitante: avalia aqui mesmo
    const r = avaliar(cat, s.eventos);
    const novas = r.conquistas.filter(id => !s.vistas.includes(id));
    s.vistas.push(...novas); gravar(s);
    const itensNovos = r.itens.filter(id => !(s.itens || []).includes(id));
    s.itens = [...(s.itens || []), ...itensNovos]; gravar(s);
    novas.forEach((id, i) => avisar(real(cat, id), i === 0 ? itensNovos.map(x => ({ id: x, ...cat.itens[x] })) : []));
    return { novas, itens: itensNovos };
  }

  /** Lista para telas de perfil: conquistas com obtida/não obtida, itens do inventário e passos das missões. */
  async function estado() {
    const d = await carregar();
    const cat = d.catalogo, s = ler();
    const r = d.progresso ? { conquistas: d.progresso.conquistas.map(x => x.id), itens: d.progresso.itens.map(x => x.id) } : avaliar(cat, s.eventos);
    const eventos = d.progresso ? null : s.eventos;
    return {
      conquistas: cat.conquistas.map(q => r.conquistas.includes(q.id) ? { ...real(cat, q.id), obtida: true } : { ...q, obtida: false }),
      itens: r.itens.map(id => ({ id, ...cat.itens[id] })),
      missoes: cat.missoes.map((m, i) => ({ ...m, feitos: d.progresso ? d.progresso.missoes[i]?.passos || [] : m.passos.map(p => eventos.some(e => e.evento === p.evento && (!p.ref || e.ref === p.ref))) })),
    };
  }

  // quem entra na conta leva junto o que fez como visitante (uma vez)
  async function sincronizar() {
    dados = null; const d = await carregar().catch(() => null); if (!d?.progresso) return;
    const s = ler(); if (!s.eventos.length || s.sincronizado) return;
    const r = await fetch('/api/conquistas/sincronizar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ eventos: s.eventos.map(({ evento, ref }) => ({ evento, ref })) }) }).catch(() => null);
    if (r?.ok) { s.sincronizado = true; gravar(s); dados = null; }
  }
  /** Mostra os avisos de conquistas que o servidor devolveu ({ novas, itens }). */
  async function mostrar(r) { if (!r?.novas?.length) return; const d = await carregar().catch(() => null); dados = null; r.novas.forEach((x, i) => avisar((d && real(d.catalogo, x.id)) || x, i === 0 ? r.itens || [] : [])); }
  carregar().then(d => {
    if (!d.progresso) return;
    const s = ler();
    if (!s.eventos.length || s.sincronizado) return;
    fetch('/api/conquistas/sincronizar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ eventos: s.eventos.map(({ evento, ref }) => ({ evento, ref })) }) })
      .then(r => { if (r.ok) { s.sincronizado = true; gravar(s); dados = null; } }).catch(() => {});
  }).catch(() => {});

  // ligações só de leitura com o que já existe
  const lerBichinho = () => {
    try {
      const b = JSON.parse(localStorage.getItem('mary-bichinho-v2'));
      if (!b) return;
      if (b.chocou) registrar('bichinho_chocou');
      if (b.fase === 'adulto') registrar('bichinho_adulto');
    } catch {}
  };
  setTimeout(lerBichinho, 1500);
  setInterval(lerBichinho, 30000);
  const comunidade = location.pathname.match(/^\/comunidade\/([a-z0-9-]{1,40})$/);
  if (comunidade) setTimeout(() => registrar('comunidade_visitada', comunidade[1]), 1200);

  if (!document.querySelector('link[href^="/assets/conquistas.css"]')) {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/assets/conquistas.css?v=1'; document.head.append(l);
  }
  window.MaryConquistas = { registrar, estado, mostrar, sincronizar };
})();
