(() => {
  const root=document.querySelector('#city-app');
  if(!root)return;
  const projectId=root.dataset.project;
  const embed=root.dataset.embed==='1';
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const avatars=[
    {id:'pink',name:'Exploradora',position:'0%'},
    {id:'mateus',name:'Mateus',position:'50%'},
    {id:'criador',name:'Criador',position:'100%'}
  ];
  const stampPaths={
    prefeitura:'<path d="M3 10 12 4l9 6M5 11h14M6 12v7m4-7v7m4-7v7m4-7v7M3 21h18"/>',
    boutique:'<path d="M10 4a2 2 0 1 1 4 0c0 1-1 2-2 3l-7 4 3 2 2 7h8l2-7 3-2-7-4"/><path d="M9 13h6"/>',
    cafeteria:'<path d="M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9Zm13 1h2a2 2 0 0 1 0 4h-2M3 21h17M9 3c-2 2 2 2 0 4m5-4c-2 2 2 2 0 4"/>',
    mercado:'<path d="M3 4h2l2 11h12l2-8H6M8 18a1 1 0 1 0 0 2 1 1 0 1 0 0-2Zm10 0a1 1 0 1 0 0 2 1 1 0 1 0 0-2Z"/>',
    banco:'<path d="M3 9 12 4l9 5M4 10h16M6 11v8m4-8v8m4-8v8m4-8v8M3 20h18M12 7h.01"/>',
    estudio:'<path d="M4 9h16v11H4zM4 9l-1-4 16-2 1 4-16 2ZM8 4l3 4m2-5 3 4m-5 5 5 3-5 3z"/>',
    lanhouse:'<path d="M3 4h18v13H3zM8 21h8m-4-4v4M6 8h12m-8 3h4"/>',
    fabrica:'<path d="M3 20V9l5 3V9l5 3V4h5v8l3 2v6H3Zm4-4h2m3 0h2m3 0h2"/>',
    investigacao:'<circle cx="10" cy="10" r="6"/><path d="m14.5 14.5 6 6M7 10h6m-3-3v6"/>',
    sede:'<path d="m3 8 4 3 5-7 5 7 4-3-2 12H5L3 8Z"/><path d="M8 17v-5l4 3 4-3v5"/>'
  };
  const icon=id=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${stampPaths[id]||stampPaths.sede}</svg>`;
  const stampHtml=b=>`<button type="button" class="city-stamp" data-stamp="${esc(b.id)}" data-state="${esc(state.state[b.id])}" title="${esc(statusLabel(state.state[b.id]))}"><span class="city-stamp-num">${journey.indexOf(b.id)+1||''}</span><span class="city-stamp-icon">${icon(b.id)}</span><span>${esc(b.name)}</span></button>`;
  const journey=['prefeitura','boutique','cafeteria','mercado','banco','estudio','lanhouse','fabrica','investigacao','sede'];
  // rede de ruas desenhada (25/11, tarde): mesmos caminhos de src/city-catalog.js, só por ruas e calçadas
  const routeSegments=[
    '15,76 16,79 22,81 30,81 40,80 50,79 60,80 68,82 74,84 78,84',
    '40,80 36,72 35,63 32,58 29,52 27,49','29,52 23,47 17,45 14,42',
    '35,63 38,54 44,49 49,46 49,43','38,54 38,46 37,38 39,32 41,29',
    '60,80 65,73 67,63 67,56 70,52 73,50 75,48','67,63 63,52 61.5,46 61.5,38 61.5,31 62,26',
    '70,52 74,51 77,49 80,48 83,48','77,49 78,42 80,36 84,32'
  ];
  let state,building=null,currentId=null,zoom=1,panX=0,panY=0,sceneWidth=1672,walking=false,skipWalk=false,walkToken=0,fastWalk=false;
  let avatarPos=[50,79],lastBuilding=null,avatarId='pink',sound=false,editMap=false,showRoute=false /* a fundadora não quer o tracejado no mapa */,saveTimer,saveQueue=Promise.resolve(),tourAngle=0,pending=null;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  async function api(path,body){
    const response=await fetch('/api/cidade/'+path,{method:body===undefined?'GET':'POST',
      headers:body===undefined?{}:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),cache:'no-store'});
    const data=await response.json().catch(()=>({}));
    if(!response.ok)throw Error(data.error||'Não foi possível falar com a cidade.');
    return data;
  }
  function toast(message){
    const box=root.querySelector('#city-toast');if(!box)return;box.textContent=message;box.hidden=false;
    clearTimeout(box._timer);box._timer=setTimeout(()=>box.hidden=true,4800);
  }
  function tone(){
    if(!sound)return;
    try{const a=new (window.AudioContext||window.webkitAudioContext)(),o=a.createOscillator(),g=a.createGain();
      o.type='sine';o.frequency.setValueAtTime(660,a.currentTime);o.frequency.exponentialRampToValueAtTime(880,a.currentTime+.08);
      g.gain.setValueAtTime(.035,a.currentTime);g.gain.exponentialRampToValueAtTime(.001,a.currentTime+.12);
      o.connect(g).connect(a.destination);o.start();o.stop(a.currentTime+.13);setTimeout(()=>a.close(),300);
    }catch{}
  }
  const progressText=()=>`${state.progress.done} de ${state.progress.total} respostas necessárias · ${state.progress.percent}%${state.progress.remaining?` · cerca de ${state.progress.minutes} min restantes`:''}`;
  // ---- celular (01/12/2026): mapa vertical da arte da fundadora + barra e cartões como na arte ----
  const MAPA_CEL='/assets/city/mapa-v2-celular.png',CEL_W=941,CEL_H=876;
  const POS_CEL={investigacao:[0,12.3,26,18.3],fabrica:[25.5,3.2,29.8,21.7],cinema:[55.3,5.5,21.5,18.8],escola:[77,7.2,23,22.8],mercado:[15.9,23.2,25.5,21.1],cafeteria:[40.9,23.7,18.6,18.3],boutique:[59.5,24.9,17.5,19.4],academia:[77,32.9,23,20.5],banco:[0,37.4,26.6,20.5],copiadora:[60.6,45.4,19.7,17.1],prefeitura:[2.7,58,29.2,20.5],sede:[70.1,54.6,29.9,42.2],estudio:[52.6,72.8,17.5,20.5],lanhouse:[2.1,75.1,24.4,20.5]};
  const celQuery=matchMedia('(max-width:600px)');
  const celular=()=>/mapa-v2/.test(state?.map||'')&&celQuery.matches;
  const asp=()=>celular()?[CEL_W,CEL_H]:[1672,941];
  const posDe=b=>{const p=celular()&&POS_CEL[b.id];return p?{x:p[0],y:p[1],w:p[2],h:p[3]}:b;};
  const entradaDe=b=>{const p=posDe(b);return celular()?[+(p.x+p.w/2).toFixed(1),+(p.y+p.h).toFixed(1)]:b.entrance;};
  celQuery.addEventListener?.('change',()=>{if(state&&!building){avatarPos=celular()?[50,66]:[50,79];render();}});
  function celHud(){
    if(!celular())return '';
    return `<div class="cel-topo"><div class="cel-cliente"><span class="city-guide-portrait" data-guide="${guia('nany')}" aria-hidden="true"></span><div class="cel-cliente-txt"><strong>${esc(state.profile.nome||state.project.title)}</strong><small class="cel-prog">⭐ ${state.progress.done} de ${state.progress.total} respostas necessárias</small><div class="city-meter cel-meter"><span style="width:${state.progress.percent}%"></span></div></div><b class="cel-pct">${state.progress.percent}%</b></div></div>
      <div class="cel-baixo">
        <button type="button" class="cel-cartao" data-action="cinema"><span class="cel-selo cel-selo-cinema">🎬 CINEMA<span class="cin-pill-n" hidden></span></span><span class="cel-txt"><b>Aprovações pendentes</b><small>O que preciso aprovar</small></span><span class="cel-seta" aria-hidden="true">›</span></button>
        <button type="button" class="cel-cartao" data-action="dossier"><span class="cel-selo">📁 Dossiê</span><span class="cel-txt"><b>Visão do seu projeto</b><small>Respostas, etapas e documentos</small></span><span class="cel-seta" aria-hidden="true">›</span></button>
        <button type="button" class="cel-cartao" data-action="help"><span class="cel-selo">💬 ${semNany()?'Ajuda':'Nany · Ajuda'}</span><span class="cel-txt"><small>Tire dúvidas e receba dicas</small></span><span class="cel-seta" aria-hidden="true">›</span></button>
        <nav class="cel-nav" aria-label="Navegação da cidade"><button type="button" data-action="desktop"><span aria-hidden="true">⌂</span><small>Início</small></button><button type="button" data-action="fullscreen"><span aria-hidden="true">⛶</span><small>Tela cheia</small></button><button type="button" class="cel-m" data-action="${state.admin?'maryos':'next'}" aria-label="${state.admin?'MA RY OS':'Próximo local'}"><img src="/assets/ma-ry-logo-transparente.png" alt=""></button><button type="button" data-action="projeto"><span aria-hidden="true">✎</span><small>Meu projeto</small></button><button type="button" data-action="mais"><span aria-hidden="true">▦</span><small>Mais</small></button></nav>
      </div>`;
  }
  function menuMais(){
    showPanel(`<h2>Mais na cidade</h2><div class="cel-mais">${[['passport','🛂 Passaporte'],['next','➡️ Próximo local'],['academia','🏋️ Mary Gym'],['escola','🎓 Mary School'],['copiadora','🖨️ Mary Copy'],['zoomin','＋ Aproximar'],['zoomout','－ Afastar'],['settings','⚙️ Configurações'],...(state.admin?[['maryos','🏙️ MA RY OS'],['admin','✏️ Editar City']]:[])].map(([a,t])=>`<button type="button" class="city-pill" data-action="${a}" data-fecha-painel="1">${t}</button>`).join('')}</div>`);
  }
  const semNany=()=>state?.nany===false;
  const guia=g=>semNany()&&(g==='nany'||g==='nena')?'mary':g;
  function render(){
    const bs=state.buildings;
    root.innerHTML=`<div class="city-shell${celular()?' city-celular':''}">
      <div class="city-viewport" id="city-viewport" aria-label="Mapa da MA RY City">
        <img class="city-map-backdrop" src="${celular()?MAPA_CEL:esc(state.map)}" alt="" aria-hidden="true">
        <div class="city-scene${pintado()?' mapa-pintado':''}" id="city-scene" style="aspect-ratio:${asp()[0]}/${asp()[1]}">
          <img class="city-map" src="${celular()?MAPA_CEL:esc(state.map)}" alt="Cidade isométrica da MA RY com dez estabelecimentos ao redor de uma praça">
          <!-- 01/12: a fundadora não quer caminho no mapa em nenhum login (sem tracejado e sem números de etapa) -->
          ${bs.map(b=>`<button type="button" class="city-hotspot" data-building="${esc(b.id)}" data-status="${esc(state.state[b.id])}" aria-label="${esc(b.name)}: ${esc(b.subtitle)}; etapa ${journey.indexOf(b.id)+1}; ${esc(statusLabel(state.state[b.id]))}" aria-disabled="${state.state[b.id]==='nao_aplicavel'}"
            style="left:${posDe(b).x}%;top:${posDe(b).y}%;width:${posDe(b).w}%;height:${posDe(b).h}%"><span class="city-sign">${esc(b.name)}<small>${esc(b.subtitle)}</small></span></button>`).join('')}
          ${cinemaSpot()}
          ${academiaSpot()}
          ${escolaSpot()}
          ${copiadoraSpot()}
          <span id="city-avatar" class="city-avatar" style="left:${avatarPos[0]}%;top:${avatarPos[1]}%;background-position:${avatars.find(a=>a.id===avatarId)?.position||'0%'}" aria-hidden="true"></span>
        </div>
      </div>
      <div class="city-hud top"><div class="city-brand city-brand-logo"><img src="/assets/city/mary-city-logo.webp" alt="The Mary City"></div>
        <div class="city-top-actions"><button class="city-pill" data-action="fullscreen" aria-label="Alternar tela cheia">⛶ Tela cheia</button><button class="city-pill" data-action="academia">🏋️ Academia<span class="aca-pill-n" hidden></span></button><button class="city-pill" data-action="escola">🎓 Escola</button><button class="city-pill" data-action="copiadora">🖨️ Copiadora</button><button class="city-pill" data-action="cinema">🎬 Cinema<span class="cin-pill-n" hidden></span></button><button class="city-pill" data-action="projeto">Meu projeto</button><button class="city-pill" data-action="desktop">Voltar ao desktop</button>${state.admin?'<button class="city-pill strong" data-action="maryos">🏙️ MA RY OS</button>':''}<button class="city-pill" data-action="settings">Configurações</button></div></div>
      <div class="city-hud bottom"><div class="city-passport"><h2>Passaporte empresarial</h2><div class="city-passport-list">${bs.map(stampHtml).join('')}</div></div>
        <div class="city-progress"><span class="city-guide-portrait" data-guide="${guia('nany')}" aria-hidden="true"></span><div><strong>${esc(state.profile.nome||state.project.title)}</strong><div class="city-meter"><span style="width:${state.progress.percent}%"></span></div><small>${esc(progressText())}</small></div></div>
        <div class="city-bottom-actions"><button class="city-pill city-passport-launch" data-action="passport">Passaporte</button><button class="city-pill" data-action="zoomout" aria-label="Diminuir zoom">−</button><button class="city-pill" data-action="zoomin" aria-label="Aumentar zoom">+</button>
          <button class="city-pill" data-action="next">Próximo local</button><button class="city-pill" data-action="dossier">Dossiê</button><button class="city-pill" data-action="help">${semNany()?'Ajuda':'Nany · ajuda'}</button>${state.admin?'<button class="city-pill" data-action="admin">Editar City</button>':''}</div></div>
      ${celHud()}
      <div id="city-walk-controls" class="city-walk-controls" hidden><button class="city-pill strong" data-action="skipwalk">Pular caminhada</button></div>
      <section class="city-interior" id="city-interior" hidden aria-label="Interior do estabelecimento">
        <img id="city-interior-bg" class="city-interior-bg" alt=""><div class="city-interior-shade"></div>
        <div id="city-assets-missing" class="city-assets-missing" hidden>Cenário interno em produção. As perguntas continuam disponíveis.</div>
        <div class="city-interior-head"><div class="city-interior-title"><strong id="city-building-name"></strong><small id="city-building-subtitle"></small></div><div class="city-top-actions"><button class="city-pill" id="city-review-open" data-action="review" hidden>Revisar briefing</button><button class="city-pill" id="city-tour-open" data-action="tour" hidden>Girar escritório 360°</button><button class="city-pill" data-action="help">${semNany()?'Ajuda':'Nany'}</button><button class="city-pill" data-action="map">Voltar à cidade</button></div></div>
        <div class="city-360" id="city-360" hidden><img id="city-360-view" src="/assets/city/sede-360-0.webp" alt="Vista frontal do escritório da Mary"><div class="city-360-controls"><button class="city-pill" data-action="rotateleft" aria-label="Girar 90 graus à esquerda">↶ Esquerda</button><span id="city-360-label">Vista 1 de 4 · arraste para girar</span><button class="city-pill" data-action="rotateright" aria-label="Girar 90 graus à direita">Direita ↷</button><button class="city-pill strong" data-action="closetour">Voltar ao briefing</button></div></div>
        <div class="city-dialog-layout" id="city-dialog-layout"><div class="city-dialog"><div class="city-dialog-guide"><span id="city-guide-image" class="city-guide-portrait" data-guide="nany" aria-hidden="true"></span><span id="city-guide-name"></span></div><p id="city-guide-line"></p></div>
          <section class="city-question"><div class="cq-topo"><div class="city-step" id="city-step"></div></div><div class="cq-barra" aria-hidden="true"><span id="city-building-bar"></span></div><h2 id="city-prompt"></h2><div id="city-extra"></div><form id="city-answer-form"><div id="city-input"></div><div class="city-controls"><button type="button" class="city-pill" data-action="previous">Anterior</button><button type="button" class="city-pill" data-action="skipq" id="city-skip-q" hidden>Pular</button><button type="submit" class="city-pill strong" id="city-next-question">Próxima pergunta</button><button type="button" class="city-pill" data-action="skipstage">Voltar depois</button></div></form></section></div>
      </section>
      <div class="city-panel" id="city-panel" hidden><div class="city-modal"><button type="button" class="city-pill" data-action="closepanel" style="float:right">Fechar</button><div id="city-panel-content"></div></div></div>
      <div class="city-admin" id="city-admin" hidden><button class="city-pill" data-action="closeadmin" style="float:right">Fechar</button><div id="city-admin-content"></div></div>
      <div id="city-toast" class="city-toast" role="status" hidden></div>
      <div class="city-print" id="city-print"></div>
    </div>`;
    sizeScene();
    attach();
    updateHud();
    updateRoute();
    contarCinema();
    contarAcademia();
  }
  const statusLabel=s=>({
    nao_iniciado:'Não iniciado',em_andamento:'Em andamento',aguardando_informacao:'Aguardando informação',
    concluido:'Concluído · carimbo no passaporte',bloqueado:'Bloqueado · termine o local anterior',aguardando_validacao:'Enviado para a MA RY',nao_aplicavel:'Não necessário nesta jornada',pronto:'Pronto para concluir'
  }[s]||s);
  function updateHud(){
    root.querySelector('.city-meter span').style.width=state.progress.percent+'%';
    root.querySelector('.city-progress small').textContent=progressText();
    root.querySelectorAll('.cel-meter span').forEach(x=>x.style.width=state.progress.percent+'%');const cp=root.querySelector('.cel-prog');if(cp)cp.textContent=`⭐ ${state.progress.done} de ${state.progress.total} respostas necessárias`;const pc=root.querySelector('.cel-pct');if(pc)pc.textContent=state.progress.percent+'%';
    const modo=root.querySelector('[data-action=mode]');if(modo)modo.textContent='Modo '+(state.mode==='detalhado'?'detalhado':'rápido');
    root.querySelectorAll('.cq-modo [data-action]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.action==='mode-'+state.mode)));
    for(const b of state.buildings){
      const stamp=root.querySelector('[data-stamp="'+b.id+'"]'),hot=root.querySelector('[data-building="'+b.id+'"]');
      if(!stamp||!hot)continue;
      stamp.dataset.state=hot.dataset.status=state.state[b.id];stamp.title=statusLabel(state.state[b.id]);
      hot.setAttribute('aria-label',`${b.name}: ${b.subtitle}; ${statusLabel(state.state[b.id])}`);
    }
    if(building){const p=state.progress.byBuilding[building.id];const bar=root.querySelector('#city-building-bar');if(bar&&p)bar.style.width=(p.required?Math.round(p.done/p.required*100):100)+'%';}
  }
  function updateRoute(){
    root.querySelector('#city-route')?.setAttribute('hidden','');
    root.querySelectorAll('.city-route-stop').forEach(el=>el.hidden=true);
    root.querySelector('[data-action=route]')?.setAttribute('aria-pressed',String(showRoute));
  }
  function updateTransform(){
    const viewport=root.querySelector('#city-viewport');
    // o mapa sempre cobre a tela inteira: nunca aparece borda vazia (pedido da fundadora)
    const maxX=0,minX=Math.min(0,viewport.clientWidth-sceneWidth*zoom);
    const maxY=0,minY=Math.min(0,viewport.clientHeight-sceneWidth*asp()[1]/asp()[0]*zoom);
    panX=Math.max(Math.min(maxX,panX),Math.min(minX,maxX));
    panY=Math.max(Math.min(maxY,panY),Math.min(minY,maxY));
    root.querySelector('#city-scene').style.transform=`translate(${panX}px,${panY}px) scale(${zoom})`;
  }
  function sizeScene(){
    const viewport=root.querySelector('#city-viewport');
    if(!viewport)return;
    sceneWidth=Math.max(viewport.clientWidth,viewport.clientHeight*asp()[0]/asp()[1]);
    root.querySelector('#city-scene').style.width=sceneWidth+'px';
    panX=(viewport.clientWidth-sceneWidth*zoom)/2;
    panY=(viewport.clientHeight-sceneWidth*asp()[1]/asp()[0]*zoom)/2;
    updateTransform();
  }
  function changeZoom(delta){
    const next=Math.max(1,Math.min(2.2,zoom+delta));
    const viewport=root.querySelector('#city-viewport'),cx=viewport.clientWidth/2,cy=viewport.clientHeight/2;
    panX=cx-(cx-panX)*next/zoom;panY=cy-(cy-panY)*next/zoom;zoom=next;updateTransform();
  }
  function setAvatar(pos){
    avatarPos=[...pos];
    const el=root.querySelector('#city-avatar');el.style.left=pos[0]+'%';el.style.top=pos[1]+'%';
  }
  const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  async function walkTo(b,questionId){
    const token=++walkToken;
    walking=true;skipWalk=false;
    const sprite=root.querySelector('#city-avatar'),walkControls=root.querySelector('#city-walk-controls');
    walkControls.hidden=false;sprite.classList.add('walking');
    const start=lastBuilding?(lastBuilding.route||[]).slice().reverse():[];
    const destination=b.route||[];
    const path=[celular()?entradaDe(b):(destination.at(-1)||b.entrance)]; // sem percorrer trajeto na tela (01/12): vai direto à porta
    for(const point of path){
      if(token!==walkToken)return;
      if(skipWalk||fastWalk||reduced.matches){sprite.style.transition='none';setAvatar(point);break;}
      sprite.style.transition='left .35s linear, top .35s linear';
      sprite.classList.toggle('left',point[0]<avatarPos[0]);
      setAvatar(point);await pause(360);
    }
    if(token!==walkToken)return;
    sprite.style.transition='none';setAvatar(path.at(-1));sprite.classList.remove('walking');
    walkControls.hidden=true;walking=false;lastBuilding=b;openInterior(b,questionId);tone();
  }
  function openBuilding(id,questionId){
    const b=state.buildings.find(v=>v.id===id);if(!b)return;
    if(state.state[id]==='nao_aplicavel'){toast('Este local permanece na cidade, mas não é necessário para os serviços deste projeto.');return;}
    if(state.state[id]==='bloqueado'){toast(`🔒 ${b.name} abre quando você terminar ${state.unlockAfter?.[id]||'o local anterior'}.`);return;}
    if(editMap){toast('Arraste a área para reposicionar; desative o editor para entrar.');return;}
    if(building?.id===id&&!root.querySelector('#city-interior').hidden){openInterior(b,questionId);return;}
    walkTo(b,questionId).catch(e=>toast(e.message));
  }
  const respondida=a=>{if(!a)return false;if(a.special)return a.special!=='outro'||Boolean(String(a.other||'').trim());const v=a.value;return !(v===null||v===undefined||v===''||(Array.isArray(v)&&!v.length)||(typeof v==='object'&&!Array.isArray(v)&&!Object.keys(v).length));};
  const answerOf=q=>state.answers[q.id]||(q.reused?state.answers[q.reused.from]:null);
  const questionsHere=()=>state.questions.filter(q=>q.building===building?.id&&q.inMode);
  function openInterior(b,questionId){
    building=b;
    root.querySelector('#city-360').hidden=true;
    root.querySelector('#city-tour-open').hidden=b.id!=='sede';
    root.querySelector('#city-review-open').hidden=b.id!=='sede';
    const list=questionsHere();
    const retomar=state.resume?.building===b.id?list.find(q=>q.id===state.resume.question&&!respondida(answerOf(q))):null;
    currentId=(questionId&&list.some(q=>q.id===questionId)?questionId:null)||retomar?.id||list.find(q=>!respondida(answerOf(q)))?.id||list[0]?.id||null;
    root.querySelector('#city-building-name').textContent=b.name;
    root.querySelector('#city-building-subtitle').textContent=b.subtitle;
    root.querySelector('#city-guide-name').textContent=semNany()&&/Nena|Nany/.test(b.guide||'')?'Mary':b.guide;
    root.querySelector('#city-guide-image').dataset.guide=guia(b.id==='prefeitura'?'nena':b.id==='sede'?'mary':'nany');
    const img=root.querySelector('#city-interior-bg'),missing=root.querySelector('#city-assets-missing');
    img.onload=()=>missing.hidden=true;
    img.onerror=()=>{img.hidden=true;missing.hidden=false;};
    img.hidden=false;missing.hidden=true;img.src=b.interiorUrl;
    root.querySelector('#city-interior').hidden=false;
    renderQuestion();
    api(projectId+'/posicao',{building:b.id,question:currentId}).catch(()=>{});
  }
  function renderQuestion(){
    const list=questionsHere(),form=root.querySelector('#city-answer-form'),input=root.querySelector('#city-input'),extra=root.querySelector('#city-extra'),layout=root.querySelector('#city-dialog-layout');
    let idx=list.findIndex(q=>q.id===currentId);
    if(idx<0&&list.length){idx=0;currentId=list[0].id;}
    const q=list[idx];
    const line=root.querySelector('#city-guide-line');
    if(!q){root.querySelector('#city-step').textContent='Sem perguntas';root.querySelector('#city-prompt').textContent='Este local ainda não tem perguntas configuradas.';input.replaceChildren();extra.replaceChildren();form.hidden=true;line.textContent=building.welcome||'';layout.classList.remove('cq-largo');return;}
    form.hidden=false;
    root.querySelector('#city-step').textContent=`${q.category?q.category+' · ':''}Pergunta ${idx+1} de ${list.length} · ${q.required?'Necessária':'Opcional'}`;
    root.querySelector('#city-prompt').textContent=q.prompt;
    line.textContent=q.intro||(idx===0?building.welcome:'')||'Pode responder com poucos cliques. Se não souber, tudo bem: tem opção para isso.';
    root.querySelector('#city-next-question').textContent=idx===list.length-1?(building.id==='sede'?'Enviar para a MA RY':'Concluir local'):'Próxima pergunta';
    root.querySelector('#city-skip-q').hidden=q.required||idx===list.length-1;
    extra.innerHTML='';
    const pedido=state.requests.find(r=>r.questionId===q.id||(!r.questionId&&r.building===building.id));
    if(pedido)extra.insertAdjacentHTML('beforeend',`<p class="cq-pedido"><strong>A MA RY pediu:</strong> ${esc(pedido.message)}</p>`);
    if(q.reused){const de=state.buildings.find(b=>b.id===q.reused.building);extra.insertAdjacentHTML('beforeend',`<p class="cq-reuso">Você já respondeu isso${de?' em '+esc(de.name):''}. Confira e mude só se quiser.</p>`);}
    const ajuda=[q.guidance,...(q.examples||[]).map(e=>'Exemplo: '+e)].filter(Boolean);
    if(ajuda.length)extra.insertAdjacentHTML('beforeend',`<details class="cq-ajuda"><summary>💡 Ajuda${semNany()?'':' da Nany'}</summary><ul>${ajuda.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></details>`);
    const r=window.MaryCityPerguntas.render(input,q,answerOf(q),{especiais:state.especiais,attachments:state.attachments,toast,
      onChange:(payload,{imediato,avancar})=>{pending={id:q.id,payload,avancar};clearTimeout(saveTimer);saveTimer=setTimeout(()=>flush().catch(e=>toast(e.message)),imediato?60:800);},
      upload:file=>uploadFile(q,file),importar:file=>importFile(q,file)});
    layout.classList.toggle('cq-largo',r.largo);
    root.querySelector('[data-action=previous]').disabled=idx===0;
    updateHud();
  }
  async function uploadFile(q,file){
    const form=new FormData();form.set('questionId',q.id);form.set('file',file);
    const response=await fetch('/api/cidade/'+projectId+'/anexo',{method:'POST',body:form});
    const data=await response.json();if(!response.ok){toast(data.error||'Falha ao enviar anexo.');return null;}
    state.attachments[data.id]={name:data.name,url:'/api/cidade/anexo/'+encodeURIComponent(projectId)+'/'+encodeURIComponent(data.id)};
    return data.id;
  }
  async function importFile(q,file){
    const form=new FormData();form.set('questionId',q.id);form.set('file',file);
    const response=await fetch('/api/cidade/'+projectId+'/importar',{method:'POST',body:form});
    const data=await response.json();if(!response.ok)return toast(data.error||'Falha ao importar.');
    state=await api(projectId);renderQuestion();toast(`${data.imported} item(ns) importado(s). Confira e ajuste se precisar.`);
  }
  // salva a resposta pendente (uma de cada vez) e, nas escolhas únicas, já passa para a próxima
  function flush(){
    const item=pending;pending=null;
    if(!item)return saveQueue;
    saveQueue=saveQueue.catch(()=>{}).then(async()=>{
      const data=await api(projectId+'/resposta',{questionId:item.id,...item.payload});
      state=data.state;updateHud();
      const list=questionsHere(),idx=list.findIndex(q=>q.id===currentId),step=root.querySelector('#city-step');
      if(idx>=0&&step)step.textContent=step.textContent.replace(/Pergunta \d+ de \d+/,`Pergunta ${idx+1} de ${list.length}`);
      if(item.avancar&&currentId===item.id)setTimeout(()=>{if(currentId===item.id&&!pending)nextQuestion().catch(e=>toast(e.message));},260);
    });
    return saveQueue;
  }
  async function nextQuestion(){
    clearTimeout(saveTimer);await flush();
    const list=questionsHere(),idx=list.findIndex(q=>q.id===currentId);
    if(idx<list.length-1){currentId=list[idx+1].id;renderQuestion();tone();api(projectId+'/posicao',{building:building.id,question:currentId}).catch(()=>{});return;}
    try{
      const data=await api(projectId+'/etapa',{building:building.id,action:'complete'});
      state=data.state;updateHud();root.querySelector('#city-interior').hidden=true;
      toast(building.id==='sede'?'Briefing enviado para a MA RY analisar. Obrigada! 💖':`Carimbo de ${building.name} no passaporte! 🎉`);
      tone();
      if(building.id!=='sede'&&state.next){const n=state.buildings.find(b=>b.id===state.next);if(n)setTimeout(()=>toast(`🔓 ${n.name} liberado! É o próximo local.`),1800);}
    }catch(error){
      toast(error.message);
      const falta=questionsHere().find(q=>q.required&&!respondida(answerOf(q)));
      if(falta){currentId=falta.id;renderQuestion();}
    }
  }
  function showPanel(html){
    root.querySelector('#city-panel-content').innerHTML=html;root.querySelector('#city-panel').hidden=false;
  }
  function help(){
    const q=building&&!root.querySelector('#city-interior').hidden?questionsHere().find(x=>x.id===currentId):null;
    const prox=state.buildings.find(b=>b.id===state.next);
    const lacunas=Object.values(state.answers).filter(a=>['nao_sei','nao_definido','orientacao'].includes(a.special)).length;
    const contr=state.signals.filter(s=>s.kind==='contradicao'),sinais=state.signals.filter(s=>s.kind!=='contradicao');
    const propostas=state.insights.filter(i=>i.kind==='ia'&&i.status==='proposta');
    showPanel(`<h2>${semNany()?'Guia da cidade':'Nany · guia da cidade'}</h2>
      ${q?`<h3>Sobre esta pergunta</h3><p>${esc(q.guidance||'Responda com o que você sabe hoje. Se não souber, use "Não sei responder": isso vira uma pendência para a MA RY investigar com você. "Não se aplica" é diferente: tira o assunto da sua jornada.')}</p>${(q.examples||[]).length?`<ul>${q.examples.map(e=>`<li>${esc(e)}</li>`).join('')}</ul>`:''}`:''}
      <p><strong>${esc(progressText())}</strong>. Os locais abrem um de cada vez: termine as perguntas obrigatórias de um para liberar o próximo.</p>
      ${prox?`<p>Próximo local que eu recomendo: <button type="button" class="city-pill strong" data-stamp="${esc(prox.id)}">${esc(prox.name)}</button></p>`:'<p>Você já passou por todos os locais necessários. Vá até a Sede MA RY para revisar e enviar.</p>'}
      ${lacunas?`<p>Você marcou ${lacunas} resposta(s) como "não sei", "não definido" ou "preciso de orientação". Elas ficam como pendências no dossiê, sem problema.</p>`:''}
      ${state.requests.length?`<h3>Pedidos da MA RY</h3>${state.requests.map(r=>`<p class="cq-pedido">${esc(r.message)} <button type="button" class="city-pill" data-goto-b="${esc(r.building)}" data-goto-q="${esc(r.questionId||'')}">Responder</button></p>`).join('')}`:''}
      ${contr.length?`<h3>Coisas que parecem não combinar</h3>${contr.map(s=>`<p class="cq-sinal contradicao">${esc(s.text)}</p>`).join('')}<p class="cq-dica">Pode ser que as duas coisas sejam verdade. Se alguma estiver errada, é só corrigir.</p>`:''}
      ${sinais.length?`<h3>Pistas que eu anotei</h3>${sinais.map(s=>`<p class="cq-sinal ${esc(s.kind)}">${esc(s.text)}</p>`).join('')}`:''}
      ${propostas.length?`<h3>Minhas interpretações (confirme)</h3>${propostas.map(i=>`<div class="cq-insight"><span>${esc(i.text)}</span><div><button type="button" class="city-pill" data-insight="${esc(i.id)}" data-insight-status="validada">É isso</button><button type="button" class="city-pill" data-insight="${esc(i.id)}" data-insight-status="rejeitada">Não é isso</button></div></div>`).join('')}`:''}
      <p>${state.ai&&!semNany()?'<button type="button" class="city-pill" data-action="nany-ia">Pedir à Nany para interpretar minhas respostas abertas</button> <small>Usa inteligência artificial. Nada vira fato sem você confirmar.</small>':'<small>Seleções, ramificações, progresso e estas dicas funcionam sem inteligência artificial.</small>'}</p>
      ${semNany()?'':'<p><button type="button" class="city-pill" data-action="nany-chat">Conversar com a Nany no desktop</button></p>'}`);
  }
  function passport(){showPanel(`<h2>Passaporte empresarial</h2><p>Cada local concluído ganha um carimbo. Escolha um local para continuar ou revisar.</p><div class="city-passport-list city-passport-modal">${state.buildings.map(stampHtml).join('')}</div>`);}
  function settings(){
    showPanel(`<h2>Configurações da cidade</h2><p>Escolha seu personagem. Esta preferência fica neste dispositivo.</p><div class="city-avatar-choices">
      ${avatars.map(a=>`<button type="button" data-avatar="${a.id}" aria-pressed="${a.id===avatarId}"><span class="city-avatar-preview" style="background-position:${a.position}"></span><span>${esc(a.name)}</span></button>`).join('')}</div>
      <p><button class="city-pill" data-action="sound">${sound?'Desligar som':'Ligar som'}</button>
      <button class="city-pill" data-action="motion" aria-pressed="${fastWalk}">${reduced.matches?'Movimento reduzido ativo':fastWalk?'Ligar caminhada':'Desligar caminhada (modo rápido)'}</button></p>
      <p>Use Tab para percorrer os locais e os botões de zoom para ampliar o mapa. Nada tem cronômetro: tudo fica salvo e você continua quando quiser.</p>`);
  }
  const exportLinks=(predio='')=>{const q=predio?'&predio='+encodeURIComponent(predio):'';const base='/api/cidade/'+encodeURIComponent(projectId)+'/dossie?formato=';
    return `<a class="city-pill strong" href="${base}html${q}" target="_blank" rel="noopener">Abrir para imprimir ou salvar PDF</a><a class="city-pill" href="${base}csv${q}">Planilha (CSV)</a><a class="city-pill" href="${base}download${q}">Arquivo de dados (JSON)</a>`;};
  async function showDossier(predio=''){
    const d=await api(projectId+'/dossie'+(predio?'?predio='+encodeURIComponent(predio):''));
    const gav=Object.entries(d.labels).map(([g,t])=>{const itens=d.drawers[g];if(!itens.length)return '';
      return `<details ${['fatos','pendencias','contradicoes'].includes(g)?'open':''}><summary>${esc(t)} (${itens.length})</summary><dl>${itens.map(e=>`<dt>${e.building?esc(e.building)+' · ':''}${esc(e.question)}</dt><dd>${e.attachment?`<a href="${esc(e.attachment.url)}" target="_blank" rel="noopener">${esc(e.attachment.name)}</a>`:esc(e.answer||'Pendente')}${e.evidence?` <small>(${esc(state.evidencias[e.evidence]||e.evidence)})</small>`:''}</dd>`).join('')}</dl></details>`;}).join('');
    showPanel(`<h2>Dossiê empresarial${d.building?' · '+esc(d.building):''}</h2><p>${esc(d.project.title)} · ${d.progress.percent}% das respostas necessárias</p>
      <label>Ver só um estabelecimento <select id="cq-dossie-predio"><option value="">Dossiê completo</option>${state.buildings.filter(b=>state.state[b.id]!=='nao_aplicavel').map(b=>`<option value="${esc(b.id)}" ${b.id===predio?'selected':''}>${esc(b.name)}</option>`).join('')}</select></label>
      <div class="cq-exportar">${exportLinks(predio)}</div>
      <div class="cq-gavetas">${gav||'<p>Nada respondido ainda.</p>'}${d.legacy.length?`<details><summary>Respostas da versão anterior da cidade (${d.legacy.length})</summary><dl>${d.legacy.map(e=>`<dt>${esc(e.question)}</dt><dd>${esc(e.answer)}</dd>`).join('')}</dl></details>`:''}</div>
      <p class="cq-dica">${esc(d.note)}</p>`);
    root.querySelector('#cq-dossie-predio').addEventListener('change',e=>showDossier(e.target.value).catch(err=>toast(err.message)));
  }
  async function review(){
    const d=await api(projectId+'/dossie');
    showPanel(`<h2>Revisar briefing</h2><p>Confira o que foi coletado em cada local. Toque em "Corrigir" para mudar uma resposta. Nada precisa ser respondido de novo.</p>
      <div class="cq-gavetas">${d.sections.map(s=>`<details ${s.entries.some(e=>e.drawer==='pendencias')?'open':''}><summary>${esc(s.building)} · ${esc(statusLabel(s.status))} · ${s.entries.filter(e=>e.drawer!=='pendencias').length} resposta(s)</summary><ul class="cq-revisao">${s.entries.map(e=>`<li><strong>${esc(e.question)}</strong>: ${e.drawer==='pendencias'&&!e.answer?'<em>pendente</em>':esc(e.answer)} <button type="button" data-goto-b="${esc(s.buildingId)}" data-goto-q="${esc(e.questionId)}">Corrigir</button></li>`).join('')}</ul></details>`).join('')}</div>
      ${d.drawers.contradicoes.length?`<h3>Pontos para esclarecer</h3>${d.drawers.contradicoes.map(e=>`<p class="cq-sinal contradicao">${esc(e.answer)}</p>`).join('')}`:''}
      <p>Tudo certo? Responda a última pergunta da Sede e toque em "Enviar para a MA RY".</p>`);
  }
  function rotateTour(step){
    tourAngle=(tourAngle+step+4)%4;
    const image=root.querySelector('#city-360-view');
    image.src='/assets/city/sede-360-'+tourAngle+'.webp';
    image.alt=['Vista frontal do escritório da Mary','Janela e área dos animais','Entrada e sala de espera','Estantes e estação de trabalho'][tourAngle];
    root.querySelector('#city-360-label').textContent=`Vista ${tourAngle+1} de 4 · arraste para girar`;
  }
  function abrirMaryOs(){ // Central de Administração (só a administradora; o servidor confere)
    if(window.MaryCityOS)return window.MaryCityOS.open();
    return new Promise((resolve,reject)=>{const x=document.createElement('script');x.src='/assets/city/city-os.js';x.onload=resolve;x.onerror=()=>reject(Error('Não foi possível abrir a Central.'));document.head.append(x);}).then(()=>window.MaryCityOS.open());
  }
  // Cinema MA RY (26/11/2026): onde o cliente aprova o que a MA RY produziu. Fica fora da jornada do briefing
  // (não entra no passaporte nem na ordem dos locais). Desenho próprio em SVG, sem imagem de terceiros.
  const pintado=()=>/mapa-v2/.test(state?.map||''); // arte nova: Cine Mary, Mary Gym, Mary School e Mary Copy já estão desenhados no mapa
  const noMapa=(antigo,novo,id)=>celular()&&POS_CEL[id]?`left:${POS_CEL[id][0]}%;top:${POS_CEL[id][1]}%;width:${POS_CEL[id][2]}%;height:${POS_CEL[id][3]}%`:pintado()?`left:${novo.x}%;top:${novo.y}%;width:${novo.w}%;height:${novo.h}%`:`left:${antigo.x}%;top:${antigo.y}%;width:${antigo.w}%`;
  const CINEMA_V2={x:56.2,y:10.6,w:18.5,h:18},ACADEMIA_V2={x:81.9,y:34,w:18,h:16},ESCOLA_V2={x:79.5,y:9,w:19.7,h:25},COPIADORA_V2={x:64,y:47.8,w:12.3,h:19};
  const CINEMA_POS={x:13.5,y:10.5,w:8.5}; // no bosque acima da Delegacia e do Mercado, fora das placas e dos painéis
  function cinemaSpot(){
    const luzes=Array.from({length:9},(_,i)=>`<circle class="cin-bulb" cx="${16+i*11}" cy="19" r="2.2" fill="#FEFFC7"/>`).join('');
    return `<button type="button" class="city-cinema-spot" data-action="cinema" style="${noMapa(CINEMA_POS,CINEMA_V2,'cinema')}" aria-label="Cinema MA RY: o que preciso aprovar?">
      <svg viewBox="0 0 120 96" aria-hidden="true"><path d="M8 40h104v52H8z" fill="#f6c3e0" stroke="#6d1254" stroke-width="2"/><path d="M4 36h112v8H4z" fill="#B03D9F"/>
      <path d="M10 36 18 8h84l8 28z" fill="#FB0790" stroke="#FEFFC7" stroke-width="2.5"/>${luzes}<text x="60" y="31" text-anchor="middle" font-family="Trebuchet MS,Verdana,sans-serif" font-size="11" font-weight="900" fill="#FEFFC7" letter-spacing="1.5">CINEMA</text>
      <rect x="14" y="50" width="18" height="26" rx="2" fill="#FEFFC7" stroke="#B03D9F" stroke-width="2"/><path d="M18 56h10M18 61h10M18 66h6" stroke="#FB0790" stroke-width="2"/>
      <rect x="88" y="50" width="18" height="26" rx="2" fill="#FEFFC7" stroke="#B03D9F" stroke-width="2"/><path d="m93 57 9 6-9 6z" fill="#FB0790"/>
      <path d="M42 92V58a18 18 0 0 1 36 0v34z" fill="#6d1254"/><path d="M45 92V59a15 15 0 0 1 30 0v33z" fill="#ffd86b" opacity=".85"/><path d="M60 58v34" stroke="#6d1254" stroke-width="2"/></svg>
      <span class="city-sign">Cine Mary<small>Aprovações</small></span><span class="city-cinema-badge" hidden></span></button>`;
  }
  function carregarCinema(){
    if(!document.querySelector('link[href^="/assets/city/city-cinema.css"]')){const l=document.createElement('link');l.rel='stylesheet';l.href='/assets/city/city-cinema.css';document.head.append(l);}
    if(window.MaryCityCinema)return Promise.resolve();
    return new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='/assets/city/city-cinema.js';s.onload=resolve;s.onerror=()=>reject(Error('Não foi possível abrir o Cinema.'));document.head.append(s);});
  }
  function mostrarContagemCinema(n){
    root.querySelectorAll('.city-cinema-badge,.cin-pill-n').forEach(b=>{b.textContent=n;b.hidden=!n;});
    contarAcademia(); // aprovar no Cinema também tira o item da Academia
    root.querySelector('.city-cinema-spot')?.setAttribute('aria-label',`Cinema MA RY: o que preciso aprovar?${n?' '+n+' material(is) em pré-estreia':''}`);
  }
  function contarCinema(){carregarCinema().then(()=>window.MaryCityCinema.contar(projectId)).then(mostrarContagemCinema).catch(()=>{});}
  async function abrirCinema(){
    if(editMap){toast('Desative o editor do mapa para entrar no Cinema.');return;}
    await carregarCinema();
    await window.MaryCityCinema.open({root,projectId,onCount:mostrarContagemCinema});
  }
  // Academia MA RY (28/11/2026): "O que eu preciso fazer?" Junta o que está pendente com o cliente e leva até onde resolver.
  // Também fica fora da jornada do briefing. Desenho próprio em SVG (halteres), sem imagem de terceiros.
  const ACADEMIA_POS={x:61.5,y:63,w:8}; // no canteiro entre a praça e a Agência, longe dos botões do topo
  function academiaSpot(){
    return `<button type="button" class="city-academia-spot" data-action="academia" style="${noMapa(ACADEMIA_POS,ACADEMIA_V2,'academia')}" aria-label="Academia MA RY: o que eu preciso fazer?">
      <svg viewBox="0 0 120 96" aria-hidden="true"><path d="M10 38h100v54H10z" fill="#FEFFC7" stroke="#6d1254" stroke-width="2"/><path d="M4 30h112v10H4z" fill="#B03D9F"/>
      <rect x="22" y="6" width="76" height="24" rx="6" fill="#FB0790" stroke="#FEFFC7" stroke-width="2.5"/><text x="60" y="23" text-anchor="middle" font-family="Trebuchet MS,Verdana,sans-serif" font-size="11" font-weight="900" fill="#FEFFC7" letter-spacing="1">ACADEMIA</text>
      <g fill="#6d1254"><rect x="30" y="49" width="60" height="5" rx="2"/><rect x="24" y="42" width="8" height="19" rx="2"/><rect x="16" y="45" width="7" height="13" rx="2"/><rect x="88" y="42" width="8" height="19" rx="2"/><rect x="97" y="45" width="7" height="13" rx="2"/></g>
      <rect x="18" y="66" width="22" height="18" rx="2" fill="#f6c3e0" stroke="#B03D9F" stroke-width="2"/><rect x="80" y="66" width="22" height="18" rx="2" fill="#f6c3e0" stroke="#B03D9F" stroke-width="2"/>
      <path d="M48 92V68h24v24z" fill="#6d1254"/><path d="M51 92V71h18v21z" fill="#ffd86b" opacity=".85"/></svg>
      <span class="city-sign">Mary Gym<small>Tarefas e evolução</small></span><span class="city-academia-badge" hidden></span></button>`;
  }
  function carregarAcademia(){
    if(!document.querySelector('link[href^="/assets/city/city-academia.css"]')){const l=document.createElement('link');l.rel='stylesheet';l.href='/assets/city/city-academia.css';document.head.append(l);}
    if(window.MaryCityAcademia)return Promise.resolve();
    return new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='/assets/city/city-academia.js';s.onload=resolve;s.onerror=()=>reject(Error('Não foi possível abrir a Academia.'));document.head.append(s);});
  }
  function mostrarContagemAcademia(n){
    root.querySelectorAll('.city-academia-badge,.aca-pill-n').forEach(b=>{b.textContent=n;b.hidden=!n;});
    root.querySelector('.city-academia-spot')?.setAttribute('aria-label',`Academia MA RY: o que eu preciso fazer?${n?' '+n+' pendência(s)':''}`);
  }
  function contarAcademia(){carregarAcademia().then(()=>window.MaryCityAcademia.contar(projectId)).then(mostrarContagemAcademia).catch(()=>{});}
  async function abrirAcademia(){
    if(editMap){toast('Desative o editor do mapa para entrar na Academia.');return;}
    await carregarAcademia();
    await window.MaryCityAcademia.open({root,projectId,embed,onCount:mostrarContagemAcademia,
      abrirCinema:()=>abrirCinema().catch(e=>toast(e.message)),
      abrirEscola:()=>abrirLugar('escola').catch(e=>toast(e.message)),
      abrirLocal:(id,q)=>{const antes=fastWalk;fastWalk=true;openBuilding(id,q);fastWalk=antes;},
      ajuda:()=>help()});
  }
  // Escola MA RY ("Como eu devo fazer?") e Copiadora MA RY ("O que posso utilizar?") · 01/12/2026. Fora da jornada do briefing, como Cinema e Academia.
  const ESCOLA_POS={x:29,y:79,w:8},COPIADORA_POS={x:45,y:81,w:7.5}; // calçada e parque ao sul da praça, sem cobrir nenhum prédio
  function escolaSpot(){
    return `<button type="button" class="city-escola-spot city-extra-spot" data-action="escola" style="${noMapa(ESCOLA_POS,ESCOLA_V2,'escola')}" aria-label="Escola MA RY: como eu devo fazer?">
      <svg viewBox="0 0 120 100" aria-hidden="true"><path d="M8 44h104v52H8z" fill="#FEFFC7" stroke="#6d1254" stroke-width="2"/><path d="M2 46L60 14l58 32z" fill="#B03D9F" stroke="#6d1254" stroke-width="2"/>
      <rect x="30" y="24" width="60" height="18" rx="5" fill="#FB0790" stroke="#FEFFC7" stroke-width="2"/><text x="60" y="37" text-anchor="middle" font-family="Trebuchet MS,Verdana,sans-serif" font-size="10" font-weight="900" fill="#FEFFC7" letter-spacing="1">ESCOLA</text>
      <circle cx="60" cy="58" r="7" fill="#fff" stroke="#6d1254" stroke-width="2"/><path d="M60 54v4l3 2" stroke="#6d1254" stroke-width="1.6" fill="none"/>
      <g fill="#f6c3e0" stroke="#B03D9F" stroke-width="2"><rect x="16" y="68" width="18" height="16" rx="2"/><rect x="86" y="68" width="18" height="16" rx="2"/></g><path d="M50 96V72h20v24z" fill="#6d1254"/></svg>
      <span class="city-sign">Mary School<small>Revisão e orientação</small></span></button>`;
  }
  function copiadoraSpot(){
    return `<button type="button" class="city-copiadora-spot city-extra-spot" data-action="copiadora" style="${noMapa(COPIADORA_POS,COPIADORA_V2,'copiadora')}" aria-label="Copiadora MA RY: o que posso utilizar?">
      <svg viewBox="0 0 120 96" aria-hidden="true"><path d="M10 36h100v56H10z" fill="#FEFFC7" stroke="#6d1254" stroke-width="2"/><path d="M4 28h112v10H4z" fill="#FB0790"/>
      <rect x="20" y="6" width="80" height="22" rx="6" fill="#B03D9F" stroke="#FEFFC7" stroke-width="2.5"/><text x="60" y="21" text-anchor="middle" font-family="Trebuchet MS,Verdana,sans-serif" font-size="10" font-weight="900" fill="#FEFFC7" letter-spacing="1">COPIADORA</text>
      <rect x="34" y="50" width="52" height="22" rx="4" fill="#6d1254"/><rect x="42" y="42" width="36" height="12" fill="#fff" stroke="#6d1254" stroke-width="2"/><rect x="42" y="66" width="36" height="14" fill="#fff" stroke="#6d1254" stroke-width="2"/><path d="M47 71h26M47 75h18" stroke="#FB0790" stroke-width="2"/></svg>
      <span class="city-sign">Mary Copy<small>Conteúdos prontos</small></span></button>`;
  }
  function carregarLugar(qual){
    const nomes={escola:['city-escola','MaryCityEscola'],copiadora:['city-copiadora','MaryCityCopiadora']},[arq,glob]=nomes[qual];
    if(!document.querySelector(`link[href^="/assets/city/${arq}.css"]`)){const l=document.createElement('link');l.rel='stylesheet';l.href=`/assets/city/${arq}.css`;document.head.append(l);}
    if(window[glob])return Promise.resolve(window[glob]);
    return new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=`/assets/city/${arq}.js`;s.onload=()=>resolve(window[glob]);s.onerror=()=>reject(Error('Não foi possível abrir.'));document.head.append(s);});
  }
  async function abrirLugar(qual){
    if(editMap){toast('Desative o editor do mapa antes.');return;}
    const m=await carregarLugar(qual);
    await m.open({root,projectId,embed,aoMudar:()=>contarAcademia()});
  }
  function carregarAdmin(){
    if(window.MaryCityAdmin)return Promise.resolve();
    return new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='/assets/city/city-admin.js';s.onload=resolve;s.onerror=()=>reject(Error('Não foi possível abrir o editor.'));document.head.append(s);});
  }
  async function showAdmin(){
    if(!state.admin)return;
    await carregarAdmin();
    window.MaryCityAdmin.open({root,projectId,api,toast,esc,getState:()=>state,
      reload:async(tudo)=>{state=await api(projectId);if(tudo){render();await showAdmin();}else updateHud();},
      setEditMap:v=>{editMap=v;root.querySelector('#city-admin').hidden=true;root.querySelector('.city-shell').classList.toggle('city-editor-active',editMap);toast(editMap?'Arraste uma área no mapa. Clique em Editar City para voltar.':'Editor encerrado.');},
      isEditMap:()=>editMap,showDossier});
  }
  async function setMode(mode){
    if(state.mode===mode)return;
    clearTimeout(saveTimer);await flush();
    state=(await api(projectId+'/modo',{mode})).state;updateHud();
    if(building&&!root.querySelector('#city-interior').hidden)renderQuestion();
    toast(mode==='detalhado'?'Modo detalhado: entram as perguntas complementares.':'Modo rápido: só o essencial.');
  }
  function attach(){
    const viewport=root.querySelector('#city-viewport');
    let pointer=null;
    viewport.addEventListener('pointerdown',event=>{
      if(event.target.closest('.city-cinema-spot,.city-academia-spot,.city-extra-spot'))return; // o arraste do mapa não engole o clique no Cinema
      const hot=event.target.closest('.city-hotspot');
      if(hot&&editMap&&state.admin){
        const b=state.buildings.find(v=>v.id===hot.dataset.building);
        pointer={type:'hot',id:event.pointerId,hot,b,x:event.clientX,y:event.clientY,bx:b.x,by:b.y,moved:false};
        hot.setPointerCapture(event.pointerId);return;
      }
      if(hot)return;
      pointer={type:'pan',id:event.pointerId,x:event.clientX,y:event.clientY,px:panX,py:panY};
      viewport.setPointerCapture(event.pointerId);viewport.classList.add('dragging');
    });
    viewport.addEventListener('pointermove',event=>{
      if(!pointer||pointer.id!==event.pointerId)return;
      if(pointer.type==='pan'){panX=pointer.px+event.clientX-pointer.x;panY=pointer.py+event.clientY-pointer.y;updateTransform();}
      else{
        const dx=(event.clientX-pointer.x)/(sceneWidth*zoom)*100,dy=(event.clientY-pointer.y)/(sceneWidth*asp()[1]/asp()[0]*zoom)*100;
        pointer.b.x=Math.max(0,Math.min(100-pointer.b.w,pointer.bx+dx));
        pointer.b.y=Math.max(0,Math.min(100-pointer.b.h,pointer.by+dy));
        pointer.hot.style.left=pointer.b.x+'%';pointer.hot.style.top=pointer.b.y+'%';pointer.moved=true;
      }
    });
    viewport.addEventListener('pointerup',async event=>{
      if(!pointer||pointer.id!==event.pointerId)return;
      viewport.classList.remove('dragging');
      if(pointer.type==='hot'&&pointer.moved){
        const b=pointer.b;
        try{await api('admin/predio',{id:b.id,x:+b.x.toFixed(2),y:+b.y.toFixed(2),w:b.w,h:b.h,entrance:b.entrance});toast('Área reposicionada.');}
        catch(error){toast(error.message);}
      }pointer=null;
    });
    viewport.addEventListener('pointercancel',()=>{pointer=null;viewport.classList.remove('dragging');});
    viewport.addEventListener('wheel',event=>{event.preventDefault();changeZoom(event.deltaY<0?.12:-.12);},{passive:false});
    const tour=root.querySelector('#city-360');let startX=null;
    tour.addEventListener('pointerdown',event=>{if(event.target.closest('button'))return;startX=event.clientX;tour.setPointerCapture(event.pointerId);});
    tour.addEventListener('pointerup',event=>{if(startX===null)return;const dx=event.clientX-startX;startX=null;if(Math.abs(dx)>35)rotateTour(dx<0?1:-1);});
    tour.addEventListener('pointercancel',()=>{startX=null;});
    if(!root._cityClickAttached){root._cityClickAttached=true;
    root.addEventListener('click',async event=>{
      if(event.target.closest('#city-admin-content'))return; // o editor cuida dos próprios cliques
      const hot=event.target.closest('[data-building]'),stamp=event.target.closest('[data-stamp]'),avatar=event.target.closest('[data-avatar]'),go=event.target.closest('[data-goto-b]'),ins=event.target.closest('[data-insight]');
      if(hot){if(!editMap)openBuilding(hot.dataset.building);return;}
      if(stamp){root.querySelector('#city-panel').hidden=true;openBuilding(stamp.dataset.stamp);return;}
      if(go){root.querySelector('#city-panel').hidden=true;const antes=fastWalk;fastWalk=true;openBuilding(go.dataset.gotoB,go.dataset.gotoQ||null);fastWalk=antes;return;}
      if(ins){try{state=(await api(projectId+'/insight',{id:ins.dataset.insight,status:ins.dataset.insightStatus})).state;help();}catch(e){toast(e.message);}return;}
      if(avatar){avatarId=avatar.dataset.avatar;try{localStorage.setItem('mary-city-avatar',avatarId);}catch{}root.querySelector('#city-avatar').style.backgroundPosition=avatars.find(a=>a.id===avatarId).position;settings();return;}
      const action=event.target.closest('[data-action]')?.dataset.action;
      if(!action)return;
      if(action==='desktop'){if(embed)parent.postMessage({tipo:'mary-city-fechar'},location.origin);else location.href='/cliente';}
      if(action==='projeto'){if(embed)parent.postMessage({tipo:'mary-city-projeto',projeto:projectId},location.origin);else location.href='/cliente?projeto='+encodeURIComponent(projectId);}
      if(action==='nany-chat'){if(embed)parent.postMessage({tipo:'mary-city-nany'},location.origin);else location.href='/cliente?projeto='+encodeURIComponent(projectId);}
      if(action==='fullscreen'){
        const shell=root.querySelector('.city-shell');
        try{if(document.fullscreenElement)await document.exitFullscreen();else await shell.requestFullscreen();}
        catch{toast('O navegador não permitiu abrir em tela cheia.');}
      }
      if(action==='settings')settings();
      if(action==='passport')passport();
      if(action==='closepanel')root.querySelector('#city-panel').hidden=true;
      if(action==='mais'){menuMais();return;}
      if(event.target.closest('[data-fecha-painel]'))root.querySelector('#city-panel').hidden=true;
      if(action==='zoomin')changeZoom(.2);
      if(action==='zoomout')changeZoom(-.2);
      if(action==='route'){updateRoute();}
      if(action==='skipwalk')skipWalk=true;
      if(action==='map'){clearTimeout(saveTimer);await flush().catch(e=>toast(e.message));root.querySelector('#city-interior').hidden=true;}
      if(action==='tour'){root.querySelector('#city-360').hidden=false;tourAngle=0;rotateTour(0);}
      if(action==='closetour')root.querySelector('#city-360').hidden=true;
      if(action==='rotateleft')rotateTour(-1);
      if(action==='rotateright')rotateTour(1);
      if(action==='previous'){clearTimeout(saveTimer);await flush().catch(e=>toast(e.message));const list=questionsHere(),i=list.findIndex(q=>q.id===currentId);if(i>0){currentId=list[i-1].id;renderQuestion();}}
      if(action==='skipq'){clearTimeout(saveTimer);await flush().catch(e=>toast(e.message));const list=questionsHere(),i=list.findIndex(q=>q.id===currentId);if(i<list.length-1){currentId=list[i+1].id;renderQuestion();}}
      if(action==='skipstage'){clearTimeout(saveTimer);await flush().catch(e=>toast(e.message));try{state=(await api(projectId+'/etapa',{building:building.id,action:'skip'})).state;}catch(e){toast(e.message);}updateHud();root.querySelector('#city-interior').hidden=true;toast('Tudo salvo. Volte quando quiser.');}
      if(action==='next'){const b=state.buildings.find(v=>v.id===state.next);if(b)openBuilding(b.id);else toast('Todos os locais necessários foram visitados.');}
      if(action==='help')help();
      if(action==='mode')setMode(state.mode==='detalhado'?'rapido':'detalhado').catch(e=>toast(e.message));
      if(action==='mode-rapido'||action==='mode-detalhado'){const noPainel=!root.querySelector('#city-panel').hidden&&root.querySelector('.city-avatar-choices');await setMode(action.slice(5)).catch(e=>toast(e.message));if(noPainel)settings();}
      if(action==='sound'){sound=!sound;settings();}
      if(action==='motion'){fastWalk=!fastWalk;settings();}
      if(action==='dossier')showDossier().catch(e=>toast(e.message));
      if(action==='review')review().catch(e=>toast(e.message));
      if(action==='nany-ia'){const btn=event.target.closest('button');btn.disabled=true;btn.textContent='A Nany está lendo…';try{const r=await api(projectId+'/nany',{});state=r.state;help();}catch(e){toast(e.message);btn.disabled=false;}}
      if(action==='admin')showAdmin().catch(e=>toast(e.message));
      if(action==='cinema')abrirCinema().catch(e=>toast(e.message));
      if(action==='academia')abrirAcademia().catch(e=>toast(e.message));
      if(action==='escola'||action==='copiadora')abrirLugar(action).catch(e=>toast(e.message));
      if(action==='maryos'&&state.admin)abrirMaryOs().catch(e=>toast(e.message));
      if(action==='closeadmin'){root.querySelector('#city-admin').hidden=true;editMap=false;root.querySelector('.city-shell').classList.remove('city-editor-active');}
    });
    }
    root.querySelector('#city-answer-form').addEventListener('submit',event=>{event.preventDefault();nextQuestion().catch(e=>toast(e.message));});
    if(!root._cityKeyAttached){root._cityKeyAttached=true;document.addEventListener('keydown',event=>{
      if(event.key==='Escape'){root.querySelector('#city-panel').hidden=true;root.querySelector('#city-admin').hidden=true;}
    });}
  }
  (async()=>{
    try{avatarId=localStorage.getItem('mary-city-avatar')||'pink';}catch{}
    if(!avatars.some(a=>a.id===avatarId))avatarId='pink';
    try{
      state=await api(projectId);render();
      if(state.requests.length)toast(`A MA RY pediu ${state.requests.length} complemento(s). Abra ${semNany()?'a ajuda':'a Nany'} para ver.`);
      else if(state.resume?.building&&!['concluido','aguardando_validacao','bloqueado'].includes(state.state[state.resume.building])){const b=state.buildings.find(x=>x.id===state.resume.building);if(b)toast(`Bem-vinda de volta! Você parou em ${b.name}. Toque no prédio para continuar.`);}
    }
    catch(error){root.innerHTML='<main class="city-loading"><h1>Não foi possível abrir a cidade</h1><p>'+esc(error.message)+'</p><a href="/cliente">Voltar à Área do Cliente</a></main>';}
  })();
  window.addEventListener('resize',()=>{if(state)sizeScene();});
  window.addEventListener('pagehide',()=>{if(!pending)return;clearTimeout(saveTimer);const item=pending;pending=null;try{fetch('/api/cidade/'+projectId+'/resposta',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({questionId:item.id,...item.payload})});}catch{}});
  document.addEventListener('fullscreenchange',()=>{
    const button=root.querySelector('[data-action=fullscreen]');
    if(button)button.textContent=document.fullscreenElement?'⛶ Sair da tela cheia':'⛶ Tela cheia';
    if(state)sizeScene();
  });
})();
