// Currículo da MA RY: um só texto para a página interativa (/curriculo) e para o PDF (/curriculo?imprimir=1).
// Mudou alguma coisa aqui? Rode "npm run curriculo" para gerar o PDF de novo.
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const IMG = '/assets/curriculo/';
export const PDF = IMG + 'curriculo-ma-ry.pdf';

export const CV = {
  nome: 'Maryanna Gonçalves', cargo: 'Analista de Marketing e Social Media', local: 'Uberaba, MG', lema: 'Criatividade, Caos e soluções',
  contatos: [
    ['WhatsApp', '(34) 99729-6843', 'https://wa.me/5534997296843'],
    ['E-mail', 'contato@madosaas.com.br', 'mailto:contato@madosaas.com.br'],
    ['Instagram', '@madosaas', 'https://www.instagram.com/madosaas/'],
    ['Site', 'www.madosaas.com.br', 'https://www.madosaas.com.br/'],
  ],
  // **negrito**
  perfil: [
    'Profissional de **Marketing Digital, Social Media e Estratégia de Conteúdo**, com **4 anos de experiência, desde 2022**, e atuação multidisciplinar em comunicação, posicionamento de marca, storytelling, inteligência artificial e automação de processos.',
    'Fundadora da **MA RY — Criatividade, Caos e Soluções**, com um portfólio de **12 sistemas e soluções digitais** para segmentos como saúde, hotelaria, varejo, segurança, alimentação e gestão empresarial.',
    'Formação complementar em marketing digital, social media, storytelling, produção de conteúdo e edição audiovisual, com **oito cursos** realizados ou iniciados entre 2024 e 2026.',
    'Meu diferencial é conectar **criatividade, estratégia e tecnologia** em soluções que vão além da comunicação tradicional e ajudam o negócio a inovar, se organizar e crescer.',
  ],
  frase: 'Eu defendo a nostalgia, eu defendo marcas que querem deixar saudades, que querem ser lembradas, que tenham a sua identidade. Eu busco a forma de fazer as marcas serem eternas.',
  habilidades: ['estratégia de conteúdo', 'pautas e calendários editoriais', 'roteiros para Reels narrados', 'legendas e carrosséis', 'Instagram e TikTok', 'campanhas a partir das dúvidas de clientes', 'imagens e animações com IA', 'redes sociais e painéis digitais', 'e-commerce e vendas', 'marketing de nostalgia', 'storytelling e branding', 'automação de atendimento', 'agentes de IA'],
  experiencia: [
    { onde: 'MA RY', quando: 'Atual', papel: 'Social media e estrategista de conteúdo', itens: [
      ['Posicionamento', 'Avalio o posicionamento de perfis no Instagram e identifico onde a comunicação deixa dúvidas sobre o serviço, o público atendido ou a forma de contratação.'],
      ['Calendário editorial', 'Planejo calendários editoriais para profissionais autônomos e pequenos negócios, definindo temas, formatos e frequência de publicação; organizo pautas por objetivo, da apresentação da marca à demonstração do produto e ao convite para falar com a equipe comercial.'],
      ['Roteiros e textos', 'Escrevo roteiros para Reels narrados, legendas e carrosséis.'],
      ['Criação com IA', 'Uso inteligência artificial na criação de imagens e animações.'],
      ['Campanhas', 'Desenvolvo materiais de divulgação e adapto campanhas para redes sociais e painéis digitais, com textos curtos e hierarquia visual para leitura em poucos segundos, adaptando a mensagem ao público e ao tempo de exposição de cada canal.']] },
    { onde: 'Shop Circular – Second Hand', quando: '2022–2023', papel: 'Atendimento e vendas', temas: ['loja virtual', 'canais digitais', 'prospecção', 'parceiros comerciais'], itens: ['Atualizei a loja virtual, realizei vendas por canais digitais e acompanhei pedidos pelo aplicativo. Também prospectei clientes e mantive contato com parceiros comerciais.'] },
    { onde: 'JM Locações e Decorações', quando: '2015–2022', papel: 'Empreendedora', temas: ['atendimento', 'orçamentos', 'compras', 'fornecedores'], itens: ['Gerenciei o atendimento do negócio familiar, da elaboração de orçamentos à execução dos eventos, coordenando pedidos, compras e fornecedores.'] },
  ],
  projetos: [
    ['TikTok', 'Perfil próprio com **mais de 8 mil seguidores**: vídeos sobre a rotina dos meus animais e a alimentação de cães em situação de rua.'],
    ['Mollo e Pluggo', '**Comunicação de produto:** demonstrações em vídeo de sistemas para consultórios odontológicos e atendimento via WhatsApp, com foco nas tarefas diárias de quem usa cada produto.'],
    ['Marketing de nostalgia', '**@madosaas:** elementos visuais do MSN, do Orkut e do Windows XP para dar unidade à comunicação da MA RY nas redes sociais e no site.'],
  ],
  cursos: [['2026', 'Rota 100k', 'Afonso Molina'], ['2026', 'Edição Viral', 'Oney Araújo'], ['2025', 'Academia Brasileira de Social Media Storyteller', 'Millena Nóbrega'], ['2025', 'Código Viral', 'Oney Araújo'], ['2025', 'Formação Social Media', 'Ícaro de Carvalho'], ['2025', 'Gestão de Marketing Digital', 'Ícaro de Carvalho'], ['2024', 'Social Media de Elite', 'Valter Azevedo'], ['2024', 'Cientista do Marketing', 'V4 Company']],
  formacao: [['Consultoria de Imagem', 'Senac, 2021']],
  sistemas: [['Mollo', 'Para dentistas, clínicas e consultórios compartilhados.', 'finalizado'], ['mare', 'Sistema de reservas coligado ao Booking e à Decolar, para hotéis que não querem vários sites, além de toda a gestão da hotelaria.'], ['Zekoo', 'Para petshops: sites, PDVs e estoque.'], ['Pluggo', 'API da Meta, estilo Manychat, para automação de atendimento, com o Dirso, a IA que monta sozinho a trilha de atendimento.', 'publicado'], ['Gadasi Serviços', 'Site e sistema de geolocalização e controle de vigilância.'], ['Mille', 'Para revendedoras, vendedoras autônomas e lojas.'], ['movvo', 'Controlador de acesso, leitor de tag UHF.'], ['PortexCondo', 'Ecossistema para condomínios.'], ['Versso', 'Para quem quer administrar dois negócios distintos ao mesmo tempo.'], ['PortexTv', 'Para telões e telas de exibição.'], ['Commo', 'Para restaurantes.'], ['Inkko', 'Para tatuadores.']],
  sites: ['www.madosaas.com.br', 'Site da HPEI', 'Site da Marcela Simões', 'Site do Colégio Arcangelus'],
  albuns: [
    { id: 'keysilene', nome: 'Keysilene de Paula', sub: 'Advocacia Previdenciária', fotos: ['Previdência é assunto de família.', 'Decide quando alguém pode parar de trabalhar.', 'Eu não falo dela com palavra difícil.', 'Prazer, eu sou Keysilene de Paula.', 'Fica por aqui.', 'Peça de apresentação: Prazer, eu sou Keysilene de Paula.', 'O que faz uma advogada previdenciária?', 'O INSS negou seu benefício. E agora?', 'Banner de telão: Pensão negada pelo INSS? Podemos reverter.'] },
    { id: 'telefoto', nome: 'Telefoto Uberaba', sub: 'Fotografia, memória e revelação', fotos: ['O tempo passa. Sua história permanece.', '37 anos revelando a história de Uberaba.', 'Um dia, uma fotografia pode ser tudo que resta de alguém.', 'Um dia, uma fotografia pode ser tudo que resta de alguém (variante).', 'Escolha suas fotos favoritas. A Telefoto revela para você.', 'Escolha suas fotos favoritas (variante).', 'Sua melhor fotografia não merece ficar escondida.', 'Sua melhor fotografia não merece ficar escondida (variante).', 'Você lembra da última vez que abriu um álbum de família?', 'Quantas fotos você tem no celular e quantas tem em casa?', 'Seu celular guarda fotos. Nós revelamos histórias.', 'Sua história merece ser revelada.'] },
    { id: 'freitas', nome: 'Rações e Pesca Freitas', sub: 'Conteúdo e oferta para petshop', fotos: ['Na Rações e Pesca Freitas tem variedade de sachê.', 'Areias sanitizantes para gato.', 'Aqui tem Churu.', 'Seu pet rejeitou a nova ração?', 'Amor também se vacina!', 'Oferta: Ração Origens Class.'] },
    { id: 'marcela', nome: 'Dra. Marcela Simões', sub: 'Nutricionista', fotos: ['Cansaço que nunca passa?', 'Benefícios da fibra da maçã.', 'Pão com ovo, emagrece?', 'O que você vê como sacrifício, pode ser a sua maior conquista!', 'Não é sobre remover! É sobre substituir com inteligência.', 'A alimentação transformou minha relação comigo mesmo.', 'O estresse já dominou minha vida e influenciou minhas escolhas.', 'E se você conseguisse emagrecer de forma definitiva?', 'A dieta perfeita não existe, mas o equilíbrio perfeito?', 'Chocolate branco: é ou não é chocolate?', 'O luxo está na simplicidade de um prato que cuida de você.', 'Cada refeição é um reflexo do seu compromisso com o seu futuro.'] },
  ],
};

const rico = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
const p = s => `<p>${rico(s)}</p>`;
const linkFora = (href, txt, cls = '') => `<a${cls ? ` class="${cls}"` : ''} href="${href}"${href.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${txt}</a>`;
const tags = l => `<ul class="cv-tags">${l.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
const experiencia = () => `<ol class="cv-linha">${CV.experiencia.map((e, i) => `<li class="cv-exp${i ? '' : ' atual'}"><p class="cv-quando">${esc(e.quando)}</p><article><div class="cv-exp-topo"><h3>${esc(e.onde)}</h3><p>${esc(e.papel)}</p></div>${e.itens.map(t => Array.isArray(t) ? '' : p(t)).join('')}${e.itens.some(Array.isArray) ? `<ul class="cv-frentes">${e.itens.filter(Array.isArray).map(([n, t]) => `<li><h4>${esc(n)}</h4>${p(t)}</li>`).join('')}</ul>` : ''}${e.temas ? tags(e.temas) : ''}</article></li>`).join('')}</ol>`;
const projetos = () => `<div class="cv-tres">${CV.projetos.map(([n, t]) => `<article><h3>${esc(n)}</h3>${p(t)}</article>`).join('')}</div>`;
const cursos = () => `<ul class="cv-cursos">${CV.cursos.map(([a, n, q]) => `<li><b>${a}</b><span><strong>${esc(n)}</strong>${esc(q)}</span></li>`).join('')}</ul>`;
const formacao = () => `<ul class="cv-formacao">${CV.formacao.map(([n, q]) => `<li><strong>${esc(n)}</strong> · ${esc(q)}</li>`).join('')}</ul>`;
const sistemas = () => `<div class="cv-sistemas">${CV.sistemas.map(([n, t, s]) => `<article><h3>${esc(n)}${s ? ` <span class="cv-selo">${s}</span>` : ''}</h3>${p(t)}</article>`).join('')}</div>`;
const fas = '<ul class="cv-fas"><li>fãs <b>★★★★★</b></li><li>confiável <b>♥♥♥♥♥</b></li><li>legal <b>●●●●●</b></li></ul>';

const ICONES = {
  perfil: `<img src="${IMG}cara-sorriso.webp" alt="">`,
  experiencia: '<svg viewBox="0 0 48 48"><path d="M17 13V9q0-3 3-3h8q3 0 3 3v4" fill="none" stroke="#7a1450" stroke-width="3"/><rect x="4" y="13" width="40" height="28" rx="4" fill="#e41486" stroke="#7a1450" stroke-width="2"/><path d="M5 25h38" stroke="#7a1450" stroke-width="2"/><rect x="20" y="21" width="8" height="8" rx="2" fill="#ffd34d" stroke="#7a1450" stroke-width="2"/></svg>',
  projetos: '<svg viewBox="0 0 48 48"><rect x="4" y="6" width="40" height="28" rx="3" fill="#f3e9f0" stroke="#7a1450" stroke-width="2"/><rect x="8" y="10" width="32" height="20" fill="#e41486"/><path d="M20 14l10 6-10 6z" fill="#fff"/><path d="M18 34h12l3 8H15z" fill="#d9b3c9" stroke="#7a1450" stroke-width="2"/></svg>',
  cursos: '<svg viewBox="0 0 48 48"><path d="M13 36l-5 9M35 36l5 9" stroke="#8a4b14" stroke-width="3.5" stroke-linecap="round"/><rect x="3" y="5" width="42" height="31" rx="2.5" fill="#c98035" stroke="#7a3f0e" stroke-width="2"/><rect x="7.5" y="9.5" width="33" height="22" fill="#1f7a4a" stroke="#0f4d2c" stroke-width="1.5"/><path d="M12 26l5-11 5 11M14 22.5h6" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M27 15.5h9M27 20.5h9M27 25.5h5" stroke="#d9f5e4" stroke-width="2" stroke-linecap="round"/><rect x="10" y="33" width="28" height="4" rx="1" fill="#e6a45a" stroke="#7a3f0e" stroke-width="1.2"/><rect x="14" y="31" width="7" height="2.8" rx="1" fill="#fff" stroke="#999" stroke-width=".6"/><rect x="28" y="30.4" width="7" height="3.4" rx="1" fill="#e41486" stroke="#7a1450" stroke-width=".8"/></svg>',
  albuns: '<svg viewBox="0 0 48 48"><path d="M4 12q0-3 3-3h11l4 5h19q3 0 3 3v22q0 3-3 3H7q-3 0-3-3z" fill="#ffd96a" stroke="#a87408" stroke-width="2"/><rect x="13" y="19" width="22" height="17" fill="#fff" stroke="#7a1450" stroke-width="2"/><path d="M14 35l7-9 5 5 3-3 5 7z" fill="#e41486"/><circle cx="29" cy="24" r="2" fill="#ffb300"/></svg>',
  contato: '<img src="/assets/icones/email.svg" alt="">',
  messenger: '<img src="/assets/icones/messenger.svg" alt="">',
  player: '<img src="/assets/icones/mary-player.svg" alt="">',
  entrevista: '<svg viewBox="0 0 48 48"><rect x="5" y="8" width="38" height="35" rx="4" fill="#fff" stroke="#7a1450" stroke-width="2"/><path d="M5 18V12q0-4 4-4h30q4 0 4 4v6z" fill="#e41486" stroke="#7a1450" stroke-width="2"/><path d="M15 4v8M33 4v8" stroke="#7a1450" stroke-width="3"/><path d="M24 37l-8-8q-2-5 3-6 3 0 5 3 2-3 5-3 5 1 3 6z" fill="#e41486"/></svg>',
  jogos: '<svg viewBox="0 0 48 48"><path d="M14 14h20q11 0 11 15 0 10-6 10-4 0-8-7H17q-4 7-8 7-6 0-6-10 0-15 11-15z" fill="#e41486" stroke="#7a1450" stroke-width="2"/><path d="M14 19v10M9 24h10" stroke="#fff" stroke-width="3.5"/><circle cx="32" cy="27" r="2.6" fill="#ffd34d"/><circle cx="37" cy="21" r="2.6" fill="#8be05a"/></svg>',
  pdf: '<svg viewBox="0 0 48 48"><path d="M10 4h20l9 9v31H10z" fill="#fff" stroke="#7a1450" stroke-width="2"/><path d="M30 4v9h9" fill="#f6cfe3" stroke="#7a1450" stroke-width="2"/><rect x="6" y="22" width="30" height="13" rx="2" fill="#d9152b"/><text x="21" y="32" text-anchor="middle" font-family="Arial" font-weight="bold" font-size="10" fill="#fff">PDF</text></svg>',
};
const JANELAS = [['perfil', 'Meu perfil'], ['experiencia', 'Experiência'], ['projetos', 'Projetos e sistemas'], ['cursos', 'Cursos'], ['albuns', 'Meus álbuns'], ['contato', 'Meus contatos'], ['jogos', 'Joguinhos']];
const STATUS = { perfil: esc(CV.cargo), experiencia: CV.experiencia.length + ' experiências', projetos: `${CV.projetos.length} projetos e ${CV.sistemas.length} sistemas`, cursos: `${CV.cursos.length} cursos e ${CV.formacao.length} formação`, albuns: `${CV.albuns.length} álbuns, ${CV.albuns.reduce((n, a) => n + a.fotos.length, 0)} peças`, contato: CV.contatos.length + ' contatos', jogos: 'Joguinhos da Ma Ry' };
const EXTRAS = [['messenger', 'Messenger'], ['player', 'Mary Player'], ['entrevista', 'Agendar entrevista']]; // os mesmos do site: Nena e Mary Player

function corpo(id) {
  if (id === 'perfil') return `<div class="cv-perfil"><aside><img class="cv-foto" src="${IMG}foto.webp" width="700" height="875" alt="Foto de ${esc(CV.nome)}">${fas}<p class="cv-local">${esc(CV.local)}<br>${esc(CV.lema)}</p></aside><div><h1>${esc(CV.nome)}</h1><p class="cv-cargo">${esc(CV.cargo)}</p><ul class="cv-numeros"><li><b>${CV.sistemas.length}</b>sistemas e soluções digitais</li><li><b>${CV.cursos.length}</b>cursos complementares</li><li><b>${CV.albuns.reduce((n, a) => n + a.fotos.length, 0)}</b>peças nos álbuns</li></ul><dl class="cv-ficha"><dt>quem sou eu</dt><dd>${CV.perfil.map(p).join('')}</dd><dt>o que eu defendo</dt><dd><q>${esc(CV.frase)}</q></dd><dt>no meu perfil tem</dt><dd>${tags(CV.habilidades)}</dd></dl><p class="cv-acoes"><button type="button" data-abrir="albuns">Ver meus trabalhos</button><button type="button" data-extra="entrevista">Agendar entrevista</button></p></div></div>`;
  if (id === 'experiencia') return experiencia();
  if (id === 'projetos') return `<h3 class="cv-faixa">Em destaque</h3>${projetos()}<h3 class="cv-faixa">Sistemas que eu tenho</h3>${sistemas()}<h3 class="cv-faixa">Sites</h3>${tags(CV.sites)}`;
  if (id === 'cursos') return `<h3 class="cv-faixa">Minhas comunidades: cursos</h3>${cursos()}<h3 class="cv-faixa">Formação</h3>${formacao()}`;
  if (id === 'albuns') return CV.albuns.map(a => `<section class="cv-album" data-album="${a.id}"><h3 class="cv-faixa">${esc(a.nome)} <small>${esc(a.sub)} · ${a.fotos.length} peças</small></h3><div class="cv-grade">${a.fotos.map((f, i) => `<a href="${IMG}${a.id}-${i + 1}.webp" data-foto title="${esc(f)}"><img loading="lazy" src="${IMG}${a.id}-${i + 1}-mini.jpg" alt="${esc(f)}"></a>`).join('')}</div></section>`).join('');
  if (id === 'jogos') return '<p>Uma pausa entre um currículo e outro. Escolha um joguinho:</p><div class="cv-jogos" id="cv-jogos"></div>';
  return `<div class="cv-chamada"><img src="/assets/nena.png?v=2" alt="" width="96"><p><strong>Converse com a Nena, assistente de recrutamento</strong><br>Quer conhecer melhor minhas competências e meus projetos ou agendar uma entrevista? Minha assistente virtual pode ajudar.<br><button type="button" data-extra="messenger">Conversar com a Nena</button> <button type="button" data-extra="entrevista">Agendar entrevista</button></p></div><h3 class="cv-faixa">Contatos diretos</h3><div class="cv-contatos">${CV.contatos.map(([n, t, h]) => linkFora(h, `<small>${n}</small>${esc(t)}`)).join('')}</div>`;
}

const cabeca = (base, extra = '') => `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(CV.nome)} · Currículo</title><meta name="description" content="${esc(CV.cargo)}. Entre e conheça minha experiência, meus projetos e meus álbuns de trabalho."><meta name="robots" content="noindex"><link rel="icon" href="/assets/favicon-32.png"><meta property="og:type" content="profile"><meta property="og:title" content="${esc(CV.nome)} · ${esc(CV.cargo)}"><meta property="og:description" content="Entre no meu currículo: um computador dos anos 2000 com a minha experiência, meus projetos e meus trabalhos."><meta property="og:image" content="${esc(base)}${IMG}previa.jpg"><meta name="twitter:card" content="summary_large_image"><link rel="stylesheet" href="/assets/curriculo.css">${extra}</head>`;

/** player: a seção do Mary Player tirada de views/shell.html (uma cópia só para o site inteiro). */
export function paginaCurriculo(base, player = '') {
  return `${cabeca(base, `<script src="/config.js"></script>${['curriculo-barra', 'chat', 'flutuantes', 'player', 'barra-publica'].map(f => `<link rel="stylesheet" href="/assets/${f}.css">`).join('')}<link rel="stylesheet" href="/assets/pink-cursor.css"><script>document.documentElement.classList.add('os','login','cursor-pink-glitter')</script>`)}<body class="cv">
<div class="cv-login" id="cv-login"><div class="cv-login-meio"><div class="cv-login-marca"><img src="/assets/ma-ry-logo-transparente.png" alt="Ma Ry" width="2172" height="724"><p><strong>Conheça minha trajetória profissional</strong><br>Para entrar, clique em quem é você</p></div><div class="cv-usuarios"><button type="button" data-entrar="perfil,experiencia"><img src="${IMG}cara-sorriso.webp" alt=""><span><b>Quero contratar</b>perfil e experiência</span></button><button type="button" data-entrar="albuns"><img src="${IMG}cara-surpresa.webp" alt=""><span><b>Quero ver trabalhos</b>direto para os álbuns</span></button><button type="button" data-entrar="perfil"><img src="${IMG}cara-desconfiada.webp" alt=""><span><b>Vim só bisbilhotar</b>tudo bem, entra</span></button></div></div><p class="cv-login-pe"><a href="${PDF}" download>Prefiro o PDF</a></p></div>
<main id="cv-area"><img class="cv-papel" src="/assets/ma-ry-logo-transparente.png" alt="" width="2172" height="724"><nav class="cv-icones" aria-label="Área de trabalho">${JANELAS.map(([id, n]) => `<a href="#${id}" data-abrir="${id}">${ICONES[id]}<span>${n}</span></a>`).join('')}${EXTRAS.map(([id, n]) => `<button type="button" data-extra="${id}">${ICONES[id]}<span>${n}</span></button>`).join('')}<a href="${PDF}" download>${ICONES.pdf}<span>Baixar PDF</span></a></nav>
${JANELAS.map(([id, n]) => `<section class="cv-janela" id="j-${id}" aria-label="${n}" tabindex="-1"><header><span class="cv-jico">${ICONES[id]}</span><h2>${n}</h2><button type="button" data-min aria-label="Minimizar ${n}">_</button><button type="button" data-max aria-label="Maximizar ${n}">□</button><button type="button" data-fechar aria-label="Fechar ${n}">×</button></header><div class="cv-tira"><a href="${PDF}" download>Baixar PDF</a><button type="button" data-extra="messenger">Conversar</button><button type="button" data-abrir="contato">Contatos</button></div><div class="cv-corpo">${corpo(id)}</div><div class="cv-status"><span>${STATUS[id]}</span><span>${esc(CV.local)}</span></div></section>`).join('\n')}</main>
<div class="cv-menu" id="cv-menu" hidden><p><img src="${IMG}cara-sorriso.webp" alt=""><strong>${esc(CV.nome)}</strong></p>${JANELAS.map(([id, n]) => `<a href="#${id}" data-abrir="${id}">${ICONES[id]}${n}</a>`).join('')}${EXTRAS.map(([id, n]) => `<button type="button" data-extra="${id}">${ICONES[id]}${n}</button>`).join('')}<a href="${PDF}" download>${ICONES.pdf}Baixar PDF</a><button type="button" id="cv-sair">Trocar de usuário</button></div>
<footer class="cv-barra"><button type="button" id="cv-iniciar" aria-expanded="false" aria-controls="cv-menu"><svg viewBox="0 0 64 64" width="22" height="22" aria-hidden="true"><path d="M9 53V29a11.5 11.5 0 0 1 23 0v24M32 29a11.5 11.5 0 0 1 23 0v24" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/></svg> Iniciar</button><div id="cv-tarefas"></div><time id="cv-hora"></time></footer>
<dialog id="cv-visor"><img alt=""><p></p><button type="button" data-ir="-1" aria-label="Anterior">‹</button><button type="button" data-ir="1" aria-label="Próxima">›</button><button type="button" data-sair aria-label="Fechar">×</button></dialog>
${player}<script src="/assets/player.js"></script><script src="/assets/ares.js"></script><script src="/assets/winks.js"></script><script src="/assets/chat.js"></script><script src="/assets/barra-publica.js"></script><script src="/assets/curriculo.js" data-nena="/assets/flutuantes.js"></script><script src="/assets/os-apps.js" defer></script></body></html>`;
}

/** Texto que a Nena lê quando perguntam da experiência da MA RY (sem telefone: quem atende é ela). */
export function textoCurriculo() {
  const l = s => String(s).replace(/\*\*/g, '');
  return [`Currículo de ${CV.nome} (MA RY). ${CV.cargo}. ${CV.local}.`, ...CV.perfil.map(l), 'Defende: ' + CV.frase, 'Habilidades: ' + CV.habilidades.join('; '),
    ...CV.experiencia.map(e => `Experiência: ${e.onde} (${e.quando}), ${e.papel}. ${e.itens.map(i => Array.isArray(i) ? i[1] : i).join(' ')}`), ...CV.projetos.map(([n, t]) => `Projeto: ${n}. ${l(t)}`),
    'Cursos: ' + CV.cursos.map(x => `${x[1]}, ${x[2]} (${x[0]})`).join('; '), 'Formação: ' + CV.formacao.map(x => x.join(', ')).join('; '), 'Álbuns de trabalhos: ' + CV.albuns.map(a => `${a.nome} (${a.sub})`).join('; ')].join('\n');
}

const LINK = 'https://www.madosaas.com.br/curriculo';
export function impressaoCurriculo(base) {
  const bloco = (t, c, cls = '') => `<section class="pb ${cls}"><h2>${t}</h2><div>${c}</div></section>`;
  const folha = (c, n) => `<div class="folha"><header class="topo"><img src="/assets/ma-ry-logo-transparente.png" alt="Ma Ry"><span>${esc(CV.nome)} · ${esc(CV.cargo)}</span><small>${n} de 6</small></header>${c}</div>`;
  const album = a => bloco(`${esc(a.nome)} · ${esc(a.sub)}`, `<div class="pgrade">${a.fotos.slice(0, 8).map((f, i) => `<a href="${LINK}#albuns"><img src="${IMG}${a.id}-${i + 1}-mini.jpg" alt="${esc(f)}"></a>`).join('')}</div>`);
  const convite = `<a class="convite" href="${LINK}"><img src="${IMG}qr.svg" alt="QR code do currículo interativo"><span><b>Meu currículo não termina neste PDF.</b>Conheça meus projetos e converse com minha assistente de inteligência artificial:<br><u>www.madosaas.com.br/curriculo</u></span></a>`;
  return `${cabeca(base)}<body class="pdf">
${folha(`<div class="capa"><aside><img class="cv-foto" src="${IMG}foto-mini.jpg" alt=""><h1>${esc(CV.nome)}</h1><p class="cv-cargo">${esc(CV.cargo)}</p><p>${esc(CV.local)}<br>${esc(CV.lema)}</p><div class="cv-contatos">${CV.contatos.map(([n, t, h]) => linkFora(h, `<small>${n}</small>${esc(t)}`)).join('')}</div>${convite}</aside><div>${bloco('Quem sou eu', CV.perfil.map(p).join('') + `<blockquote>“${esc(CV.frase)}”</blockquote>`)}${bloco('No meu perfil tem', tags(CV.habilidades))}</div></div>`, 1)}
${folha(bloco('Experiência', experiencia()), 2)}
${folha(bloco('Minhas comunidades: cursos', cursos()) + bloco('Formação', formacao()) + bloco("Projetos em destaque", projetos()), 3)}
${folha(bloco('Sistemas que eu tenho', sistemas()) + bloco('Sites', tags(CV.sites)), 4)}
${folha(album(CV.albuns[0]) + album(CV.albuns[1]), 5)}
${folha(album(CV.albuns[2]) + album(CV.albuns[3]) + `<p class="fim">Me adiciona aí? ${linkFora(CV.contatos[0][2], CV.contatos[0][1])} · ${linkFora(CV.contatos[1][2], CV.contatos[1][1])}<br>Todas as peças: ${linkFora(LINK + '#albuns', 'www.madosaas.com.br/curriculo')}</p>`, 6)}
</body></html>`;
}
