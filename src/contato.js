// Esconde contatos (site, e-mail, @ de rede social, telefone/WhatsApp) em depoimentos e recados publicados.
// Só muda o que aparece para o público: o texto original continua guardado para a Mary ver na aprovação.
const OCULTO = '🔒 contato oculto';

const PADROES = [
  /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/gi,                                                        // e-mail
  /\b(?:https?:\/\/|www\.)[^\s<>"']+/gi,                                                   // link com http ou www
  /\b[\w-]+(?:\.[\w-]+)*\.(?:com|net|org|br|io|app|site|store|shop|online|me|co|info|art|blog|dev|link|bio|ly|gl|tv|xyz)(?:\.[a-z]{2})?(?![\w])(?:\/[^\s<>"']*)?/g, // site sem http (só minúsculo, para não pegar fim de frase colado)
  /(?:^|(?<=[\s(]))@[\w.]{2,30}/g,                                                          // @perfil
  /\(?(?:\+?\d[\s().-]*){8,}\d/g,                                                             // telefone / WhatsApp
];

function ocultarContato(texto) {
  let s = String(texto ?? '');
  for (const re of PADROES) s = s.replace(re, OCULTO);
  // vários contatos seguidos viram um só aviso
  return s.replace(new RegExp(`(${OCULTO})(?:[\\s,;/|·-]*${OCULTO})+`, 'g'), '$1');
}

const temContato = texto => ocultarContato(texto) !== String(texto ?? '');

export { ocultarContato, temContato, OCULTO };
