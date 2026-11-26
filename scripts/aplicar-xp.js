// Aplica (uma vez) a camada visual XP em views/painel.html. Seguro rodar de novo: detecta se já foi aplicado.
import fs from 'node:fs';
import path from 'node:path';

const file = path.join(import.meta.dirname, '..', 'views', 'painel.html');
let html = fs.readFileSync(file, 'utf8');
if (html.includes('xp-start-xp')) { console.log('Camada XP já aplicada.'); process.exit(0); }

const swap = (from, to, label) => {
  if (typeof from === 'string' ? !html.includes(from) : !from.test(html)) throw new Error('Não encontrado: ' + label);
  html = html.replace(from, () => to);
};

// Ícones próprios (SVG simples no estilo XP)
const ico = {
  folder: '<svg class="xp-ico" viewBox="0 0 32 32" aria-hidden="true"><path d="M3 8h9l3 3h14v15H3z" fill="#f7c95c" stroke="#b5832a"/><path d="M3 13h26v13H3z" fill="#fbdc83" stroke="#b5832a"/></svg>',
  files: '<svg class="xp-ico" viewBox="0 0 32 32" aria-hidden="true"><path d="M8 4h12l5 5v19H8z" fill="#fff" stroke="#6a87b8"/><path d="M20 4v5h5" fill="#dce8fb" stroke="#6a87b8"/><path d="M11 14h11M11 18h11M11 22h8" stroke="#3b6fd0" stroke-width="1.6"/></svg>',
  mail: '<svg class="xp-ico" viewBox="0 0 32 32" aria-hidden="true"><rect x="3" y="8" width="26" height="17" rx="2" fill="#fff8d8" stroke="#b08a2e"/><path d="M3 9l13 10L29 9" fill="none" stroke="#b08a2e" stroke-width="1.6"/></svg>',
  heart: '<svg class="xp-ico" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 27S4 19 4 11a6 6 0 0 1 12-2 6 6 0 0 1 12 2c0 8-12 16-12 16z" fill="#fb0790" stroke="#a4086b"/><path d="M9 10a3 3 0 0 1 4-2" stroke="#fff" stroke-width="1.6" fill="none"/></svg>',
  brief: '<svg class="xp-ico" viewBox="0 0 32 32" aria-hidden="true"><rect x="6" y="5" width="20" height="23" rx="2" fill="#fff" stroke="#7a7a7a"/><rect x="11" y="3" width="10" height="5" rx="1" fill="#c9c9c9" stroke="#7a7a7a"/><path d="M10 14l2 2 4-4M10 21l2 2 4-4M18 15h5M18 22h5" stroke="#2f8f2f" stroke-width="1.6" fill="none"/></svg>',
  music: '<svg class="xp-ico" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13" fill="#1d5fd0" stroke="#0b3a9c"/><circle cx="16" cy="16" r="9" fill="#5fa0ff"/><path d="M13 21V10l8-2v11" stroke="#fff" stroke-width="2" fill="none"/><circle cx="11.5" cy="21" r="2" fill="#fff"/><circle cx="19.5" cy="19" r="2" fill="#fff"/></svg>',
  user: '<svg class="xp-ico" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="11" r="6" fill="#f8c9a0" stroke="#a86b3b"/><path d="M5 28c1-7 6-10 11-10s10 3 11 10z" fill="#3b7be0" stroke="#1d4ea0"/></svg>',
  paint: '<svg class="xp-ico" viewBox="0 0 32 32" aria-hidden="true"><rect x="3" y="5" width="26" height="18" rx="2" fill="#5fa0ff" stroke="#1d4ea0"/><rect x="6" y="8" width="20" height="12" fill="#ffd1ea"/><path d="M12 27h8M16 23v4" stroke="#555" stroke-width="2"/><circle cx="12" cy="13" r="2" fill="#fb0790"/><circle cx="18" cy="15" r="2" fill="#feffc7"/></svg>',
  pen: '<svg class="xp-ico" viewBox="0 0 32 32" aria-hidden="true"><path d="M6 26l2-7L22 5l5 5-14 14z" fill="#feffc7" stroke="#8a6a1f"/><path d="M6 26l2-7 5 5z" fill="#fb0790"/></svg>',
  contract: '<svg class="xp-ico" viewBox="0 0 32 32" aria-hidden="true"><path d="M7 4h18v24H7z" fill="#fff" stroke="#7a7a7a"/><path d="M10 9h12M10 13h12M10 17h8" stroke="#888" stroke-width="1.5"/><circle cx="21" cy="23" r="4" fill="#e23b3b" stroke="#a11"/></svg>',
  help: '<svg class="xp-ico" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13" fill="#2b74e3" stroke="#0b3a9c"/><path d="M12 12a4 4 0 1 1 6 3c-2 1-2 2-2 4" stroke="#fff" stroke-width="2.6" fill="none"/><circle cx="16" cy="23" r="1.7" fill="#fff"/></svg>',
  web: '<svg class="xp-ico" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13" fill="#7cc4ff" stroke="#1d4ea0"/><path d="M3 16h26M16 3c-6 7-6 19 0 26M16 3c6 7 6 19 0 26" stroke="#1d4ea0" fill="none"/><path d="M6 9c5 2 15 2 20 0M6 23c5-2 15-2 20 0" stroke="#1d4ea0" fill="none"/></svg>',
};

// 1. Estilos e scripts
swap('<link rel="stylesheet" href="/assets/site.css">', '<link rel="stylesheet" href="/assets/site.css"><link rel="stylesheet" href="/assets/xp.css"><link rel="stylesheet" href="/assets/player.css"><script>window.MARY_WALLPAPERS=["classic","mary","cream","xp-azul","xp-entardecer","pink-coracoes","pink-glitter","nostalgia-sabado","nostalgia-fita","games-8bit","games-arcade","custom"];</script>', 'css');
swap('</body>', '<script src="/assets/xp.js"></script><script src="/assets/player.js"></script></body>', 'scripts');

// 2. Sem logo gigante sobre o papel de parede
swap(/\s*<div class="xp-wallpaper-label">[\s\S]*?<\/div>/, '', 'rótulo do desktop');

// 3. Janela Propriedades com abas
const cursors = html.match(/<fieldset class="cursor-choices">[\s\S]*?<\/fieldset>/)[0];
const colors = html.match(/<div class="theme-toolbar">[\s\S]*?<button type="button" id="panel-reset">Cor original<\/button><\/div>/)[0];
const wp = (value, label) => `<label><input type="radio" name="wallpaper-choice" value="${value}"${value === 'classic' ? ' checked' : ''}><span class="wallpaper-sample wallpaper-${value}"></span>${label}</label>`;
const personalize = `<section class="xp-window xp-personalize" id="xp-personalize" hidden aria-label="Propriedades de Vídeo">
    <div class="xp-window-bar"><strong>Propriedades de Vídeo</strong><button type="button" data-xp-close="personalize" aria-label="Fechar personalização">×</button></div>
    <div class="xp-window-content">
      <div class="xp-tabs" role="tablist" aria-label="Personalizar">
        <button type="button" role="tab" id="tab-desktop" aria-controls="panel-desktop" aria-selected="true">Área de trabalho</button>
        <button type="button" role="tab" id="tab-colors" aria-controls="panel-colors" aria-selected="false" tabindex="-1">Aparência</button>
        <button type="button" role="tab" id="tab-cursors" aria-controls="panel-cursors" aria-selected="false" tabindex="-1">Ponteiros</button>
      </div>
      <div class="xp-tabpanel" role="tabpanel" id="panel-desktop" aria-labelledby="tab-desktop">
        <div class="xp-monitor" aria-hidden="true"><div class="xp-monitor-screen" id="xp-monitor-screen"></div></div>
        <fieldset class="xp-group"><legend>Plano de fundo</legend>
          <p class="wp-category">Clássicos do Windows XP</p><div class="wp-list">${wp('classic', 'Campo clássico')}${wp('xp-azul', 'Azul XP')}${wp('xp-entardecer', 'Entardecer')}</div>
          <p class="wp-category">MA RY Pink</p><div class="wp-list">${wp('mary', 'Rosa MA RY')}${wp('cream', 'Creme retrô')}${wp('pink-coracoes', 'Corações')}${wp('pink-glitter', 'Glitter')}</div>
          <p class="wp-category">Desenhos nostálgicos <small>· arte própria inspirada nos anos 2000</small></p><div class="wp-list">${wp('nostalgia-sabado', 'Sábado de manhã')}${wp('nostalgia-fita', 'Fita VHS')}</div>
          <p class="wp-category">Games</p><div class="wp-list">${wp('games-8bit', '8 bits')}${wp('games-arcade', 'Fliperama')}</div>
          <p class="wp-category">Personalizados</p><div class="wp-list"><label hidden><input type="radio" name="wallpaper-choice" value="custom" id="wp-custom" disabled><span class="wallpaper-sample" style="background:linear-gradient(135deg,#ddd,#999)"></span>Minha imagem</label></div>
        </fieldset>
        <fieldset class="xp-group"><legend>Usar uma imagem minha</legend><div class="wp-upload">
          <label for="wp-file">Escolha uma imagem do seu dispositivo (JPG, PNG ou WebP, até 5 MB). Use apenas imagens que você tem direito de usar.</label>
          <input type="file" id="wp-file" accept="image/jpeg,image/png,image/webp">
          <div class="row"><button type="button" class="xp-btn" id="wp-apply" disabled>Aplicar imagem</button><button type="button" class="xp-btn" id="wp-remove" hidden>Remover minha imagem</button></div>
          <div class="wp-fit" role="radiogroup" aria-label="Posição da imagem"><span>Posição:</span><label><input type="radio" name="wallpaper-fit" value="fill" checked> Preencher</label><label><input type="radio" name="wallpaper-fit" value="fit"> Ajustar</label><label><input type="radio" name="wallpaper-fit" value="center"> Centralizar</label><label><input type="radio" name="wallpaper-fit" value="tile"> Lado a lado</label></div>
        </div></fieldset>
        <button type="button" class="xp-btn" id="wp-default">Restaurar fundo padrão</button>
      </div>
      <div class="xp-tabpanel" role="tabpanel" id="panel-colors" aria-labelledby="tab-colors" hidden>
        <fieldset class="xp-group"><legend>Cor das janelas</legend>${colors}</fieldset>
      </div>
      <div class="xp-tabpanel" role="tabpanel" id="panel-cursors" aria-labelledby="tab-cursors" hidden>
        <fieldset class="xp-group"><legend>Ponteiro do mouse</legend>${cursors}</fieldset>
      </div>
      <p id="personalize-status" class="notice" role="status"></p>
      <div class="xp-dialog-buttons"><button type="button" class="xp-btn" data-close-dialog>OK</button></div>
    </div>
  </section>`;
swap(/<section class="xp-window xp-personalize" id="xp-personalize"[\s\S]*?<\/section>/, personalize, 'janela personalizar');

// 4. Meu Perfil com foto + janela de Ajuda
swap(/<section class="xp-window xp-profile" id="xp-profile"[\s\S]*?<\/section>/, `<section class="xp-window xp-profile" id="xp-profile" hidden aria-label="Meu perfil"><div class="xp-window-bar"><strong>Meu Perfil</strong><button type="button" data-xp-close="profile" aria-label="Fechar meu perfil">×</button></div><div class="xp-window-content"><h2>Meu Perfil</h2><p id="xp-profile-account">Carregando conta…</p>
  <div class="xp-avatar-row"><div class="xp-avatar-preview" data-user-photo></div><div class="stack"><label>Foto da conta (aparece no menu Iniciar)<input type="file" id="xp-avatar-file" accept="image/jpeg,image/png,image/webp"></label><button type="button" class="xp-btn" id="xp-avatar-remove" hidden>Remover foto</button><p id="xp-avatar-status" role="status"></p></div></div>
  <p>Seus projetos e preferências ficam vinculados à sua conta.</p></div></section>
  <section class="xp-window xp-help" id="xp-help" hidden aria-label="Ajuda"><div class="xp-window-bar"><strong>Ajuda e suporte</strong><button type="button" data-xp-close="help" aria-label="Fechar ajuda">×</button></div><div class="xp-window-content"><h2>Como usar sua Área do Cliente</h2><ul><li><strong>Meus Projetos</strong>: abre o seu projeto e todas as etapas.</li><li><strong>Aprovações</strong>: veja cada entrega e aprove ou peça ajuste (descreva o que mudar).</li><li><strong>Mensagens</strong>: abra uma solicitação para a MA RY.</li><li><strong>Meus Arquivos</strong>: envie logo, fotos e links de apoio.</li><li><strong>Personalizar</strong>: troque fundo, cores e ponteiro. Tudo fica salvo na sua conta.</li></ul><p>Atendimento de segunda a sexta-feira, das 10h às 18h, com horário marcado. <a href="https://wa.me/5511942796857" target="_blank" rel="noopener noreferrer">Falar com a Mary pelo WhatsApp</a>.</p></div></section>`, 'perfil');

// 5. Menu Iniciar
const item = (attr, icon, title, sub) => `<button type="button" ${attr}>${ico[icon]}<span><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</span></button>`;
const right = (attr, icon, title) => `<button type="button" ${attr}>${ico[icon]}<span>${title}</span></button>`;
swap(/<nav class="xp-start-menu" id="xp-start-menu"[\s\S]*?<\/nav>/, `<nav class="xp-start-menu xp-start-xp" id="xp-start-menu" hidden aria-label="Menu Iniciar">
    <div class="xp-start-top"><div class="xp-start-photo" data-user-photo aria-hidden="true">C</div><div class="xp-start-who"><strong id="xp-start-name">Cliente</strong><small>Área do Cliente</small></div><img class="xp-start-brand" src="/assets/ma-ry-logo.png" alt="MA RY"></div>
    <div class="xp-start-body">
      <div class="xp-start-left">
        ${item('data-xp-action="projects"', 'folder', 'Meus Projetos', 'Contrato, etapas e entregas')}
        ${item('data-xp-section="materiais"', 'files', 'Meus Arquivos', 'Logo, fotos e links')}
        ${item('data-xp-section="solicitacoes"', 'mail', 'Mensagens', 'Solicitações para a MA RY')}
        ${item('data-xp-section="aprovacoes"', 'heart', 'Aprovações', 'Aprovar ou pedir ajuste')}
        <div class="xp-start-sep"></div>
        ${item('data-xp-section="briefing"', 'brief', 'Briefing', '')}
        ${item('data-xp-action="music"', 'music', 'Mini Player', '')}
      </div>
      <div class="xp-start-right">
        ${right('data-xp-action="profile"', 'user', 'Meu Perfil')}
        ${right('data-xp-action="personalize"', 'paint', 'Personalizar Meu Computador')}
        ${right('data-xp-action="testimonials"', 'pen', 'Depoimentos')}
        ${right('data-xp-section="contrato"', 'contract', 'Contrato e Entregas')}
        <div class="xp-start-sep"></div>
        ${right('data-xp-action="help"', 'help', 'Ajuda e suporte')}
        <a href="/">${ico.web}<span>Site da MA RY</span></a>
      </div>
    </div>
    <div class="xp-start-bottom"><a href="/sair"><span class="xp-power logoff" aria-hidden="true">⇄</span>Fazer logoff</a><button type="button" id="xp-shutdown"><span class="xp-power off" aria-hidden="true">⏻</span>Desligar computador</button></div>
  </nav>`, 'menu iniciar');

// 6. Ajustes pontuais no script do painel (gerenciador de janelas intacto)
swap("id==='profile'?profileWindow:", "id==='profile'?profileWindow:id==='help'?document.querySelector('#xp-help'):", 'getWindow help');
swap("else if(action.dataset.xpAction==='music')showWindow('music');", "else if(action.dataset.xpAction==='music')showWindow('music');else if(action.dataset.xpAction==='help')showWindow('help');", 'ação ajuda');
swap(':not([data-xp-task="music"])', ':not([data-xp-task="music"]):not([data-xp-task="help"])', 'tarefas fixas');
swap("['classic','mary','cream'].includes(choice)?choice:'classic'", "(window.MARY_WALLPAPERS||['classic']).includes(choice)?choice:'classic'", 'lista de fundos');

fs.writeFileSync(file, html);
console.log('Camada XP aplicada em views/painel.html');
