// MA RY Messenger · chamada de vídeo e de voz (01/12/2026).
// Só entre quem já pode conversar no bate-papo (o servidor confere). O servidor apenas repassa os sinais
// (/api/criancas/conversas/_sinal); o áudio e o vídeo vão direto de um navegador para o outro (WebRTC). Nada é gravado.
(function chamada() {
  if (window.MaryChamada) return;
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const URL_SINAL = '/api/criancas/conversas/_sinal';
  let ice = [{ urls: ['stun:stun.l.google.com:19302'] }];
  let atual = null; // { id, chave, nome, foto, video, pc, local, pendentes:[], tela, saida, timer }
  let tocando = null;

  async function sinal(para, tipo, extra = {}) {
    const r = await fetch(URL_SINAL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ para, tipo, ...extra }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'Não deu para chamar agora.');
  }
  const aviso = t => { const el = document.createElement('div'); el.className = 'bp-toast'; el.setAttribute('role', 'status'); el.textContent = t; document.body.append(el); setTimeout(() => el.remove(), 4400); };

  // toque de chamada (sem arquivo: dois bipes suaves repetidos)
  function tocar() {
    parar();
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const bip = (t, f) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; o.type = 'sine'; g.gain.setValueAtTime(0, ctx.currentTime + t); g.gain.linearRampToValueAtTime(.18, ctx.currentTime + t + .03); g.gain.linearRampToValueAtTime(0, ctx.currentTime + t + .35); o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + .4); };
      const ciclo = () => { bip(0, 880); bip(.45, 660); };
      ciclo(); const t = setInterval(ciclo, 2200);
      tocando = { ctx, t };
    } catch {}
  }
  function parar() { if (!tocando) return; clearInterval(tocando.t); tocando.ctx.close().catch(() => {}); tocando = null; }

  async function midia(video) {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('Este navegador não deixa usar câmera e microfone. Tente no Chrome.');
    try { return await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true }, video: video ? { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' } : false }); }
    catch (e) {
      if (video) { try { const s = await navigator.mediaDevices.getUserMedia({ audio: true }); aviso('A câmera não abriu. Seguindo só com voz.'); return s; } catch {} }
      throw new Error(e?.name === 'NotAllowedError' ? 'Para chamar, permita o uso do microfone (e da câmera) no cadeado ao lado do endereço do site.' : 'Não encontrei microfone neste aparelho.');
    }
  }

  function novaConexao(c) {
    const pc = new RTCPeerConnection({ iceServers: ice });
    pc.onicecandidate = e => { if (e.candidate) sinal(c.chave, 'ice', { id: c.id, dados: e.candidate.toJSON() }).catch(() => {}); };
    pc.ontrack = e => { const v = c.tela?.querySelector('.ch-remoto'); if (v && v.srcObject !== e.streams[0]) { v.srcObject = e.streams[0]; v.play?.().catch(() => {}); } };
    pc.onconnectionstatechange = () => {
      const st = pc.connectionState;
      if (st === 'connected') { estado(c, c.video ? 'Em chamada de vídeo' : 'Em chamada de voz'); c.tela?.classList.add('is-conectada'); iniciarRelogio(c); }
      if (st === 'failed') { estado(c, 'A conexão caiu.'); setTimeout(() => encerrar(true), 1500); }
    };
    c.local.getTracks().forEach(t => pc.addTrack(t, c.local));
    return pc;
  }
  async function aplicarPendentes(c) { for (const x of c.pendentes.splice(0)) { try { await c.pc.addIceCandidate(x); } catch {} } }

  function tela(c, entrada) {
    const el = document.createElement('section');
    el.className = 'ch-janela' + (c.video ? ' is-video' : ' is-voz');
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Chamada com ' + c.nome);
    el.innerHTML = `<header class="ch-barra"><span aria-hidden="true">${c.video ? '📹' : '📞'}</span><strong>${esc(c.nome)}</strong><span class="ch-tempo" aria-live="off"></span></header>
      <div class="ch-palco">
        <video class="ch-remoto" autoplay playsinline></video>
        <div class="ch-avatar">${c.foto ? `<img src="${esc(c.foto)}" alt="">` : '<span>🙂</span>'}<b>${esc(c.nome)}</b></div>
        <video class="ch-local" autoplay playsinline muted></video>
      </div>
      <p class="ch-estado" role="status">${entrada ? (c.video ? 'Chamada de vídeo chegando…' : 'Chamada de voz chegando…') : 'Chamando…'}</p>
      <div class="ch-botoes">
        ${entrada ? `<button type="button" class="ch-atender" data-ch="atender">${c.video ? '📹' : '📞'} Atender</button><button type="button" class="ch-desligar" data-ch="recusar">Recusar</button>`
                  : `<button type="button" data-ch="mic" aria-pressed="false">🎙️ Microfone</button>${c.video ? '<button type="button" data-ch="cam" aria-pressed="false">📷 Câmera</button>' : ''}<button type="button" class="ch-desligar" data-ch="desligar">Desligar</button>`}
      </div>`;
    document.body.append(el);
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-ch]'); if (!b) return;
      const acao = b.dataset.ch;
      if (acao === 'desligar') encerrar();
      if (acao === 'recusar') { sinal(c.chave, 'recusar', { id: c.id }).catch(() => {}); fechar(); }
      if (acao === 'atender') atender();
      if (acao === 'mic' && c.local) { const t = c.local.getAudioTracks()[0]; if (t) { t.enabled = !t.enabled; b.setAttribute('aria-pressed', String(!t.enabled)); b.textContent = t.enabled ? '🎙️ Microfone' : '🔇 Mudo'; } }
      if (acao === 'cam' && c.local) { const t = c.local.getVideoTracks()[0]; if (t) { t.enabled = !t.enabled; b.setAttribute('aria-pressed', String(!t.enabled)); b.textContent = t.enabled ? '📷 Câmera' : '🚫 Câmera desligada'; } }
    });
    return el;
  }
  function estado(c, txt) { const p = c.tela?.querySelector('.ch-estado'); if (p) p.textContent = txt; }
  function iniciarRelogio(c) {
    if (c.relogio) return;
    const ini = Date.now(), span = c.tela.querySelector('.ch-tempo');
    c.relogio = setInterval(() => { const s = Math.floor((Date.now() - ini) / 1000); span.textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }, 1000);
  }
  function mostrarLocal(c) { const v = c.tela.querySelector('.ch-local'); v.srcObject = c.local; v.hidden = !c.local.getVideoTracks().length; }
  function trocarBotoes(c) {
    c.tela.querySelector('.ch-botoes').innerHTML = `<button type="button" data-ch="mic" aria-pressed="false">🎙️ Microfone</button>${c.local?.getVideoTracks().length ? '<button type="button" data-ch="cam" aria-pressed="false">📷 Câmera</button>' : ''}<button type="button" class="ch-desligar" data-ch="desligar">Desligar</button>`;
  }
  function fechar() {
    parar();
    if (!atual) return;
    clearTimeout(atual.timer); clearInterval(atual.relogio);
    try { atual.pc?.close(); } catch {}
    atual.local?.getTracks().forEach(t => t.stop());
    atual.tela?.remove();
    atual = null;
  }
  function encerrar(semAviso) { if (atual && !semAviso) sinal(atual.chave, 'encerrar', { id: atual.id }).catch(() => {}); fechar(); }

  // eu chamo
  async function iniciar(contato, video) {
    if (atual) return aviso('Você já está numa chamada.');
    const c = atual = { id: (crypto.randomUUID?.() || String(Math.random()).slice(2)), chave: contato.chave, nome: contato.nome, foto: contato.foto, video, pendentes: [] };
    c.tela = tela(c, false);
    try {
      c.local = await midia(video);
      if (atual !== c) { c.local.getTracks().forEach(t => t.stop()); return; }
      c.video = Boolean(c.local.getVideoTracks().length);
      mostrarLocal(c); trocarBotoes(c);
      c.pc = novaConexao(c);
      const oferta = await c.pc.createOffer();
      await c.pc.setLocalDescription(oferta);
      await sinal(c.chave, 'oferta', { id: c.id, video: c.video, dados: c.pc.localDescription.toJSON() });
      estado(c, 'Chamando ' + c.nome + '…');
      c.timer = setTimeout(() => { if (atual === c && c.pc.connectionState !== 'connected') { estado(c, c.nome + ' não atendeu.'); setTimeout(() => encerrar(), 1800); } }, 45000);
    } catch (e) { aviso(e.message); fechar(); }
  }
  // chegou uma chamada
  async function atender() {
    const c = atual; if (!c || !c.oferta) return;
    parar(); estado(c, 'Conectando…');
    try {
      c.local = await midia(c.video);
      mostrarLocal(c); trocarBotoes(c);
      c.pc = novaConexao(c);
      await c.pc.setRemoteDescription(c.oferta);
      await aplicarPendentes(c);
      const resposta = await c.pc.createAnswer();
      await c.pc.setLocalDescription(resposta);
      await sinal(c.chave, 'resposta', { id: c.id, dados: c.pc.localDescription.toJSON() });
    } catch (e) { aviso(e.message); sinal(c.chave, 'recusar', { id: c.id }).catch(() => {}); fechar(); }
  }

  async function receber(s, contatoDe) {
    if (s.tipo === 'oferta') {
      if (atual) { sinal(s.de, 'ocupado', { id: s.id }).catch(() => {}); return; }
      const k = contatoDe(s.de) || { nome: 'Alguém', foto: null };
      const c = atual = { id: s.id, chave: s.de, nome: k.nome, foto: k.foto, video: s.video, oferta: s.dados, pendentes: [] };
      c.tela = tela(c, true); tocar();
      try { window.MaryChat?.aviso?.({ titulo: 'MA RY Messenger', nome: k.nome, texto: s.video ? '📹 Chamada de vídeo' : '📞 Chamada de voz', avatar: k.foto || '/assets/icones/visitante.svg', abrir: () => window.focus() }); } catch {}
      c.timer = setTimeout(() => { if (atual === c && !c.pc) fechar(); }, 45000);
      return;
    }
    const c = atual; if (!c || c.id !== s.id) return;
    if (s.tipo === 'resposta' && c.pc) { await c.pc.setRemoteDescription(s.dados); await aplicarPendentes(c); estado(c, 'Conectando…'); }
    if (s.tipo === 'ice' && s.dados) { if (c.pc?.remoteDescription) { try { await c.pc.addIceCandidate(s.dados); } catch {} } else c.pendentes.push(s.dados); }
    if (s.tipo === 'recusar') { estado(c, c.nome + ' não pode atender agora.'); setTimeout(fechar, 1800); }
    if (s.tipo === 'ocupado') { estado(c, c.nome + ' está em outra chamada.'); setTimeout(fechar, 1800); }
    if (s.tipo === 'encerrar') { estado(c, 'Chamada encerrada.'); setTimeout(fechar, 900); }
  }

  // busca os sinais: rápido durante uma chamada, mais devagar no resto do tempo
  function vigiar(contatoDe) {
    let ocupado = false;
    const rodada = async () => {
      if (!ocupado) {
        ocupado = true;
        try {
          const r = await fetch(URL_SINAL, { cache: 'no-store' });
          if (r.ok) { const d = await r.json(); if (d.ice?.length) ice = d.ice; for (const s of d.sinais || []) await receber(s, contatoDe).catch(() => {}); }
        } catch {}
        ocupado = false;
      }
      setTimeout(rodada, atual ? 1000 : 2500);
    };
    rodada();
  }
  addEventListener('beforeunload', () => encerrar());
  window.MaryChamada = { iniciar, vigiar, ativa: () => Boolean(atual) };
})();
