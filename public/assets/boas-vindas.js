// Boas-vindas do login (Área do Cliente e administradora): a tela "bem-vindo(a)" e o som de abertura começam JUNTOS.
// Roda logo depois do clique em "Entrar" (o clique libera o som no navegador). Só depois que o som termina
// (ou no máximo ~6 s) o site segue para o painel, que então não repete a tela nem o som.
(function () {
  if (window.MaryBoasVindas) return;
  const css = `.bv2{position:fixed;inset:0;z-index:100000;display:grid;place-items:center;color:#fff;font-family:Tahoma,Verdana,sans-serif;
    background:radial-gradient(circle,#fff 0 1.2px,transparent 2px) 0 0/26px 26px,radial-gradient(circle at 50% 40%,#ff7cc0,#fb0790 45%,#b03d9f 80%,#6b1c54);opacity:0;transition:opacity .25s}
    .bv2.is-vis{opacity:1}
    .bv2-in{display:grid;justify-items:center;gap:1rem;text-align:center;padding:1rem;opacity:0;transform:scale(.92);transition:opacity .45s,transform .6s cubic-bezier(.2,1.4,.4,1)}
    .bv2.is-on .bv2-in{opacity:1;transform:none}
    .bv2 img{width:min(260px,60vw);height:auto;filter:brightness(0) invert(1) drop-shadow(0 0 8px #fff) drop-shadow(0 2px 6px #6b1c5488)}
    .bv2 p{margin:0;font:italic 700 clamp(1.6rem,5vw,2.6rem) Tahoma,Verdana,sans-serif;text-shadow:2px 2px 3px #0005}
    .bv2.is-sai{opacity:0;transition:opacity .35s}
    @media (prefers-reduced-motion:reduce){.bv2,.bv2-in{transition:none}}`;
  function boasVindas(destino) {
    const ir = () => { location.href = destino; };
    try { sessionStorage.setItem('mary-xp-bv-feita', '1'); } catch {}
    const st = document.createElement('style'); st.textContent = css; document.head.append(st);
    const ov = document.createElement('div'); ov.className = 'bv2'; ov.setAttribute('role', 'status');
    ov.innerHTML = '<div class="bv2-in"><img src="/assets/ma-ry-logo-transparente.png" alt="MA RY"><p>bem-vindo(a)</p></div>';
    document.body.append(ov); requestAnimationFrame(() => ov.classList.add('is-vis'));
    let saiu = false;
    const sair = () => { if (saiu) return; saiu = true; ov.classList.add('is-sai'); setTimeout(ir, 300); };
    const comecar = duracaoMs => { ov.classList.add('is-on'); setTimeout(sair, Math.max(2200, Math.min(duracaoMs || 3000, 6000))); };
    const W = window.MaryWinks, comSom = !W || W.prefs?.().som !== false;
    if (!comSom || !W) { comecar(2400); return; }
    // sem arquivo próprio cadastrado: o acorde do próprio site, que toca na hora
    W.load().then(c => {
      if (!c.somInicio) { W.startupSound(); comecar(2600); return; }
      const a = new Audio('/api/winks/som-inicio'); a.volume = .8; a.preload = 'auto';
      let foi = false;
      const tocar = () => { if (foi) return; foi = true; a.play().then(() => comecar((a.duration && isFinite(a.duration) ? a.duration * 1000 : 3000) + 150)).catch(() => comecar(2400)); };
      a.addEventListener('canplaythrough', tocar, { once: true });
      a.addEventListener('error', () => { if (!foi) { foi = true; comecar(2400); } }, { once: true });
      a.addEventListener('ended', () => setTimeout(sair, 150), { once: true });
      setTimeout(tocar, 1200); // se o arquivo demorar, começa assim mesmo (tela e som juntos)
      a.load();
    }).catch(() => comecar(2400));
  }
  window.MaryBoasVindas = boasVindas;
})();
