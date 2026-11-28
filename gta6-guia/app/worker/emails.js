/**
 * E-mails (Resend): acesso liberado, pedido cancelado (reembolso/chargeback) e recuperação de venda.
 * Dois idiomas: 'pt' (compras em real) e 'es' (compras em dólar). Mesmo visual; os textos ficam em L[lang].
 * HTML em tabelas com estilos inline, para funcionar em Gmail, Outlook e Apple Mail.
 */

const MODULES = {
  pt: {
    principal: ['🎮', 'Vice Detonado', '135 missões passo a passo + checklist do 100%'],
    dinheiro: ['💰', 'Rota do Dinheiro', 'Os métodos mais rápidos, cofres e códigos'],
    platina: ['🏆', 'Guia da Platina', 'Os 55 troféus, roteiro em 3 etapas e cheats'],
    garagem: ['🏎️', 'Garagem & Arsenal', 'Supercarros, garagens grátis e armas lendárias'],
  },
  es: {
    principal: ['🎮', 'Vice al 100%', '135 misiones paso a paso + checklist del 100%'],
    dinheiro: ['💰', 'Ruta del Dinero', 'Los métodos más rápidos, cajas fuertes y códigos'],
    platina: ['🏆', 'Guía del Platino', 'Los 55 trofeos, ruta en 3 etapas y trucos'],
    garagem: ['🏎️', 'Garaje y Arsenal', 'Superautos, garajes gratis y armas legendarias'],
  },
};
const ORDER = ['principal', 'dinheiro', 'platina', 'garagem'];
const lg = (lang) => (lang === 'es' ? 'es' : 'pt');

/** Textos fixos por idioma. */
const L = {
  pt: {
    htmlLang: 'pt-BR',
    brand: 'Vice Detonado',
    legal: 'Vice Detonado · guia não oficial, sem vínculo com a Rockstar Games ou a Take-Two.',
    footerBuy: 'Você recebeu este e-mail por causa de uma compra feita com este endereço.',
    footerRec: 'Você recebeu este e-mail porque começou uma compra do Vice Detonado com este endereço.',
    unsub: 'Não quero mais receber estes e-mails',
    site: 'Site', login: 'Login', password: 'Senha', passwordKept: 'a que você já usa no app',
    steps: (a) => [
      `Abra ${a} no celular ou no computador.`,
      'Entre com o e-mail e a senha acima.',
      'Para abrir como app: no iPhone, <b>Compartilhar → Adicionar à Tela de Início</b>; no Android, <b>menu ⋮ → Adicionar à tela inicial</b>.',
    ],
    stepsText: 'Para abrir como app: no iPhone, Compartilhar > Adicionar à Tela de Início; no Android, menu > Adicionar à tela inicial.',
    access: {
      subject: 'Seu acesso ao Vice Detonado está liberado 🎮',
      preheader: 'Seu login e senha para abrir o detonado completo do GTA VI.',
      bannerAlt: 'Vice Detonado: acesso liberado',
      title: (fn) => `${fn ? fn + ', seu' : 'Seu'} acesso está liberado 🎮`,
      intro: 'Vice City é toda sua: missão por missão, cada item do 100% e tudo marcado no checklist para você não perder nada.',
      creds: 'Seus dados de acesso', button: 'ACESSAR O DETONADO →', modules: 'O que você liberou', first: 'Primeiro acesso em 3 passos',
      help: 'Dúvida ou problema para entrar? É só responder este e-mail.',
      text: (fn) => `${fn ? fn + ', seu' : 'Seu'} acesso está liberado!`, textMods: 'O que você liberou:',
    },
    cancel: {
      subjectCb: 'Contestação da sua compra do Vice Detonado', subject: 'Seu pedido do Vice Detonado foi cancelado',
      preCb: 'O acesso foi suspenso por causa de uma contestação no cartão.', pre: 'Reembolso confirmado e acesso encerrado.',
      bannerAlt: 'Vice Detonado: pedido cancelado',
      titleCb: 'Recebemos uma contestação da sua compra', title: (fn) => `${fn ? fn + ', seu' : 'Seu'} pedido foi cancelado`,
      introCb: 'O banco ou a operadora do cartão nos avisou de uma contestação (chargeback) da sua compra. Por isso, o acesso ao conteúdo abaixo foi suspenso:',
      intro: 'Seu reembolso foi confirmado. O valor volta pelo mesmo meio de pagamento, no prazo da sua operadora. O acesso ao conteúdo abaixo foi encerrado:',
      still: 'O restante das suas compras continua liberado normalmente no app.',
      gone: 'Seu login no app continua existindo, mas sem conteúdo liberado. Se quiser voltar, é só comprar de novo com este mesmo e-mail: o seu progresso continua salvo.',
      wrongCb: (reply) => `Se você não reconhece essa contestação ou foi engano, ${reply ? 'responda este e-mail' : 'fale com a gente'} que a gente resolve.`,
      open: 'ABRIR O APP →', byeCb: 'Este é um aviso automático sobre a contestação.', bye: 'Valeu por ter testado o Vice Detonado. Boa jogatina em Leonida! 🌴',
      textCb: 'Recebemos uma contestação (chargeback) da sua compra. O acesso foi suspenso:', textRef: 'Seu reembolso foi confirmado. O acesso foi encerrado:',
      textStill: 'O restante das suas compras continua liberado.', textGone: 'Para voltar, é só comprar de novo com este e-mail: seu progresso continua salvo.',
    },
    rec: {
      bannerAlt: 'Vice Detonado: seu acesso está esperando',
      benefits: ['As 135 missões passo a passo, com imagem', 'Checklist dos 100% e todos os colecionáveis', 'O que você perde em cada capítulo, antes de avançar', 'Busca instantânea: digitou, achou', 'Em português e funcionando até sem internet'],
      pixLabel: 'Pix copia e cola', pixHow: 'Copie o código e cole no app do seu banco, em Pix → Copia e cola.',
      pix: { subject: 'Seu Pix do Vice Detonado está esperando', pre: 'Assim que pagar, o acesso chega na hora.', title: (hi) => `${hi}seu Pix foi gerado 👀`,
        body: 'Mas o pagamento ainda não caiu por aqui. Assim que pagar, o acesso chega neste e-mail na hora e você já entra jogando.', button: 'PAGAR AGORA →', note: 'Se o código expirou, o botão acima gera um novo.',
        text: (fn, code, link) => `${fn ? fn + ', seu' : 'Seu'} Pix do Vice Detonado foi gerado, mas ainda não caiu.\nAssim que pagar, o acesso chega na hora.\n\n${code ? 'Pix copia e cola: ' + code + '\n\n' : ''}Pagar ou gerar um novo código: ${link}` },
      s1: { subject: (fn) => `${fn ? fn + ', você' : 'Você'} esqueceu isso aqui 🎮`, pre: 'Seu detonado do GTA VI ficou no carrinho.', title: (hi) => `${hi}seu acesso ficou no carrinho`,
        body: 'Você começou a garantir o Vice Detonado e não finalizou. Se deu algum problema no pagamento, é só tentar de novo pelo botão abaixo.', button: 'FINALIZAR MINHA COMPRA →', help: 'Travou em alguma coisa? Responda este e-mail que a gente ajuda.',
        text: (fn, link) => `${fn ? fn + ', você' : 'Você'} começou a garantir o Vice Detonado e não finalizou.\n\nFinalizar: ${link}` },
      s2: { subject: 'Quanto tempo você perdeu no YouTube ontem?', pre: 'Vídeo de 40 minutos pra achar uma missão não dá.', title: (hi) => `${hi}seja sincero 😅`,
        q: 'Quantas vezes você pausou o GTA VI ontem pra procurar alguma coisa?', pain: 'Vídeo de 38 minutos. Pula a intro. Pula o "deixa o like". Pula o patrocinador. Não é esse. Abre outro… em inglês.',
        sol: 'O Vice Detonado resolve isso num lugar só, no seu celular:', button: 'QUERO PARAR DE PERDER TEMPO →',
        text: (link) => `Quantas vezes você pausou o GTA VI ontem pra procurar alguma coisa?\n\nNo Vice Detonado está tudo num lugar só: as 135 missões passo a passo, o checklist dos 100% e todos os colecionáveis.\n\nGarantir: ${link}` },
      s3: { subject: '⚠️ Tem missão no GTA VI que some pra sempre', pre: 'E o jogo zera seu dinheiro no fim do Capítulo 1.', title: (hi) => `${hi}um aviso antes de você avançar`,
        warn: ['Algumas missões somem pra sempre quando você muda de capítulo.', 'No fim do Capítulo 1, o jogo zera o dinheiro que você tem no bolso.'],
        body: 'Quem descobre isso depois, perde. O Vice Detonado mostra, capítulo por capítulo, o que fazer ANTES de avançar, e você marca tudo pra ver na hora o que falta pros 100%.',
        guarantee: 'E tem <b>garantia de 7 dias</b>: se não curtir, devolvemos 100% do valor.', button: 'GARANTIR MEU ACESSO →', last: 'Este é o último e-mail sobre isso. Bom jogo! 🌴',
        text: (link) => `Algumas missões do GTA VI somem pra sempre quando você muda de capítulo, e no fim do Capítulo 1 o jogo zera seu dinheiro.\nO Vice Detonado te avisa antes. Garantia de 7 dias.\n\nGarantir: ${link}` },
      textUnsub: 'Não quer mais receber estes e-mails?',
    },
  },
  es: {
    htmlLang: 'es',
    brand: 'Vice al 100%',
    legal: 'Vice al 100% · guía no oficial, sin vínculo con Rockstar Games ni con Take-Two.',
    footerBuy: 'Recibiste este correo por una compra hecha con esta dirección.',
    footerRec: 'Recibiste este correo porque empezaste una compra de Vice al 100% con esta dirección.',
    unsub: 'No quiero recibir más estos correos',
    site: 'Sitio', login: 'Usuario', password: 'Contraseña', passwordKept: 'la que ya usas en la app',
    steps: (a) => [
      `Abre ${a} en tu teléfono o en tu PC.`,
      'Entra con el correo y la contraseña de arriba.',
      'Para abrirla como app: en iPhone, <b>Compartir → Agregar a pantalla de inicio</b>; en Android, <b>menú ⋮ → Agregar a la pantalla principal</b>.',
    ],
    stepsText: 'Para abrirla como app: en iPhone, Compartir > Agregar a pantalla de inicio; en Android, menú > Agregar a la pantalla principal.',
    access: {
      subject: 'Tu acceso a Vice al 100% está listo 🎮',
      preheader: 'Tu usuario y contraseña para abrir la guía completa de GTA VI.',
      bannerAlt: 'Vice al 100%: acceso listo',
      title: (fn) => `${fn ? fn + ', tu' : 'Tu'} acceso está listo 🎮`,
      intro: 'Vice City es toda tuya: misión por misión, cada ítem del 100% y todo marcado en el checklist para que no te pierdas nada.',
      creds: 'Tus datos de acceso', button: 'ABRIR LA GUÍA →', modules: 'Lo que desbloqueaste', first: 'Primer acceso en 3 pasos',
      help: '¿Dudas o problemas para entrar? Solo responde este correo.',
      text: (fn) => `${fn ? fn + ', tu' : 'Tu'} acceso está listo!`, textMods: 'Lo que desbloqueaste:',
    },
    cancel: {
      subjectCb: 'Disputa de tu compra de Vice al 100%', subject: 'Tu pedido de Vice al 100% fue cancelado',
      preCb: 'El acceso se suspendió por una disputa en la tarjeta.', pre: 'Reembolso confirmado y acceso cerrado.',
      bannerAlt: 'Vice al 100%: pedido cancelado',
      titleCb: 'Recibimos una disputa de tu compra', title: (fn) => `${fn ? fn + ', tu' : 'Tu'} pedido fue cancelado`,
      introCb: 'El banco o la emisora de tu tarjeta nos avisó de una disputa (chargeback) de tu compra. Por eso, el acceso al contenido de abajo se suspendió:',
      intro: 'Tu reembolso fue confirmado. El dinero vuelve por el mismo medio de pago, en el plazo de tu banco. El acceso al contenido de abajo se cerró:',
      still: 'El resto de tus compras sigue disponible normalmente en la app.',
      gone: 'Tu usuario en la app sigue existiendo, pero sin contenido desbloqueado. Si quieres volver, solo compra de nuevo con este mismo correo: tu progreso sigue guardado.',
      wrongCb: (reply) => `Si no reconoces esta disputa o fue un error, ${reply ? 'responde este correo' : 'escríbenos'} y lo resolvemos.`,
      open: 'ABRIR LA APP →', byeCb: 'Este es un aviso automático sobre la disputa.', bye: 'Gracias por probar Vice al 100%. ¡Buena partida en Leonida! 🌴',
      textCb: 'Recibimos una disputa (chargeback) de tu compra. El acceso se suspendió:', textRef: 'Tu reembolso fue confirmado. El acceso se cerró:',
      textStill: 'El resto de tus compras sigue disponible.', textGone: 'Para volver, solo compra de nuevo con este correo: tu progreso sigue guardado.',
    },
    rec: {
      bannerAlt: 'Vice al 100%: tu acceso te está esperando',
      benefits: ['Las 135 misiones paso a paso, con imagen', 'El checklist del 100% y todos los coleccionables', 'Lo que pierdes en cada capítulo, antes de avanzar', 'Búsqueda instantánea: escribes y aparece', 'En español y funciona incluso sin internet'],
      pixLabel: 'Código de pago', pixHow: 'Copia el código y pégalo en la app de tu banco.',
      pix: { subject: 'Tu pago de Vice al 100% está pendiente', pre: 'Apenas pagues, el acceso llega al instante.', title: (hi) => `${hi}tu pago quedó pendiente 👀`,
        body: 'Todavía no recibimos la confirmación del pago. Apenas pagues, el acceso llega a este correo al instante y ya entras a jugar.', button: 'PAGAR AHORA →', note: 'Si el código venció, el botón de arriba genera uno nuevo.',
        text: (fn, code, link) => `${fn ? fn + ', tu' : 'Tu'} pago de Vice al 100% quedó pendiente.\nApenas pagues, el acceso llega al instante.\n\n${code ? 'Código: ' + code + '\n\n' : ''}Pagar o generar un código nuevo: ${link}` },
      s1: { subject: (fn) => `${fn ? fn + ', olvidaste' : 'Olvidaste'} algo aquí 🎮`, pre: 'Tu guía de GTA VI se quedó en el carrito.', title: (hi) => `${hi}tu acceso se quedó en el carrito`,
        body: 'Empezaste a comprar Vice al 100% y no terminaste. Si hubo algún problema con el pago, solo inténtalo de nuevo con el botón de abajo.', button: 'TERMINAR MI COMPRA →', help: '¿Te trabaste en algo? Responde este correo y te ayudamos.',
        text: (fn, link) => `${fn ? fn + ', empezaste' : 'Empezaste'} a comprar Vice al 100% y no terminaste.\n\nTerminar: ${link}` },
      s2: { subject: '¿Cuánto tiempo perdiste ayer en YouTube?', pre: 'Un video de 40 minutos para encontrar una misión no sirve.', title: (hi) => `${hi}sé sincero 😅`,
        q: '¿Cuántas veces pausaste GTA VI ayer para buscar algo?', pain: 'Video de 38 minutos. Saltas la intro. Saltas el "dale like". Saltas el patrocinador. No es ese. Abres otro… en inglés.',
        sol: 'Vice al 100% resuelve todo en un solo lugar, en tu teléfono:', button: 'QUIERO DEJAR DE PERDER TIEMPO →',
        text: (link) => `¿Cuántas veces pausaste GTA VI ayer para buscar algo?\n\nEn Vice al 100% está todo en un solo lugar: las 135 misiones paso a paso, el checklist del 100% y todos los coleccionables.\n\nConseguirla: ${link}` },
      s3: { subject: '⚠️ Hay misiones en GTA VI que desaparecen para siempre', pre: 'Y el juego te deja sin dinero al final del Capítulo 1.', title: (hi) => `${hi}un aviso antes de que avances`,
        warn: ['Algunas misiones desaparecen para siempre cuando cambias de capítulo.', 'Al final del Capítulo 1, el juego te deja en cero el dinero que llevas encima.'],
        body: 'Quien lo descubre después, pierde. Vice al 100% te muestra, capítulo por capítulo, qué hacer ANTES de avanzar, y marcas todo para ver al instante lo que te falta para el 100%.',
        guarantee: 'Y tiene <b>garantía de 7 días</b>: si no te gusta, te devolvemos el 100%.', button: 'CONSEGUIR MI ACCESO →', last: 'Este es el último correo sobre esto. ¡Buena partida! 🌴',
        text: (link) => `Algunas misiones de GTA VI desaparecen para siempre cuando cambias de capítulo, y al final del Capítulo 1 el juego te deja sin dinero.\nVice al 100% te avisa antes. Garantía de 7 días.\n\nConseguirla: ${link}` },
      textUnsub: '¿No quieres recibir más estos correos?',
    },
  },
};

/** Nome amigável de um produto pelos módulos que ele libera ("dinheiro" → "Rota do Dinheiro"); senão, o nome da Sellyo. */
export function productTitle(grants, fallback, lang = 'pt') {
  const M = MODULES[lg(lang)];
  const keys = String(grants || '').split(',').map((s) => s.trim()).filter((k) => M[k]);
  return keys.length ? keys.map((k) => M[k][1]).join(' + ') : String(fallback || '').trim();
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const firstName = (name) => String(name || '').trim().split(/\s+/)[0] || '';
const appUrl = (env) => String(env.APP_URL || 'https://app.vicedetonado.com').replace(/\/+$/, '');
const host = (env) => appUrl(env).replace(/^https?:\/\//, '');
// Topo do e-mail: a versão em espanhol tem o nome e a faixa em espanhol ("topo-acesso-es.png").
const banner = (name, lang) => `topo-${name}${lg(lang) === 'es' ? '-es' : ''}.png`;

const C = { bg: '#0d0618', card: '#1c1033', card2: '#25153f', line: '#3a2560', text: '#f6eeff', muted: '#b3a3d1', pink: '#ff2e88', cyan: '#19e3ff', gold: '#ffd24a', ok: '#3df5a6' };
const FONT = "font-family:Inter,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;";

function layout(env, lang, { preheader, banner: img, bannerAlt, body, footer }) {
  const url = appUrl(env);
  const t = L[lg(lang)];
  return `<!doctype html>
<html lang="${t.htmlLang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark">
<title>${t.brand}</title></head>
<body style="margin:0;padding:0;background:${C.bg};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preheader)}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.bg}" style="background:${C.bg};">
<tr><td align="center" style="padding:24px 12px;">
  <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;">
    <tr><td style="border-radius:18px 18px 0 0;overflow:hidden;line-height:0;">
      <a href="${url}" style="text-decoration:none;"><img src="${url}/email/${img}" width="600" alt="${esc(bannerAlt)}" style="display:block;width:100%;max-width:600px;height:auto;border:0;border-radius:18px 18px 0 0;color:${C.text};${FONT}font-size:22px;font-weight:900;"></a>
    </td></tr>
    <tr><td bgcolor="${C.card}" style="background:${C.card};border-radius:0 0 18px 18px;padding:32px 28px 30px;${FONT}color:${C.text};font-size:16px;line-height:1.55;">
      ${body}
    </td></tr>
    <tr><td align="center" style="padding:22px 16px 8px;${FONT}font-size:12px;line-height:1.6;color:${C.muted};">
      ${t.legal}<br>
      ${footer || t.footerBuy}
    </td></tr>
  </table>
</td></tr></table>
</body></html>`;
}

const h1 = (t) => `<h1 style="margin:0 0 12px;${FONT}font-size:26px;line-height:1.2;font-weight:900;color:${C.text};">${t}</h1>`;
const p = (t, extra = '') => `<p style="margin:0 0 16px;${FONT}font-size:16px;line-height:1.55;color:${C.text};${extra}">${t}</p>`;
const small = (t) => `<p style="margin:0 0 10px;${FONT}font-size:14px;line-height:1.55;color:${C.muted};">${t}</p>`;
const label = (t) => `<p style="margin:26px 0 10px;${FONT}font-size:12px;font-weight:800;letter-spacing:1.5px;text-transform:uppercase;color:${C.cyan};">${t}</p>`;
const divider = () => `<div style="height:1px;background:${C.line};margin:24px 0 18px;line-height:1px;font-size:0;">&nbsp;</div>`;

function button(href, text, { bg = C.pink, color = '#12051f' } = {}) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:22px 0 6px;"><tr>
<td align="center" bgcolor="${bg}" style="border-radius:14px;background:${bg};background-image:linear-gradient(90deg,${C.pink},${C.cyan});">
<a href="${href}" style="display:block;padding:17px 20px;${FONT}font-size:17px;font-weight:900;letter-spacing:.5px;color:${color};text-decoration:none;border-radius:14px;">${text}</a>
</td></tr></table>`;
}

function credentials(env, t, email, password) {
  const row = (k, v, last) => `<tr>
<td style="padding:12px 16px;${last ? '' : `border-bottom:1px solid ${C.line};`}${FONT}font-size:14px;color:${C.muted};width:84px;">${k}</td>
<td style="padding:12px 16px;${last ? '' : `border-bottom:1px solid ${C.line};`}${FONT}font-size:16px;font-weight:800;color:${C.text};">${v}</td></tr>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.card2}" style="background:${C.card2};border:1px solid ${C.line};border-radius:14px;margin:6px 0 0;">
${row(t.site, `<a href="${appUrl(env)}" style="color:${C.cyan};text-decoration:none;">${esc(host(env))}</a>`)}
${row(t.login, `<span style="color:${C.text};text-decoration:none;word-break:break-all;">${esc(email)}</span>`)}
${row(t.password, password, true)}
</table>`;
}

function moduleList(keys, lang) {
  const M = MODULES[lg(lang)];
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${keys
    .map((k) => {
      const [icon, title, d] = M[k];
      return `<tr><td width="44" valign="top" style="padding:8px 0;font-size:24px;line-height:1;">${icon}</td>
<td style="padding:8px 0;${FONT}"><span style="font-size:16px;font-weight:800;color:${C.text};">${esc(title)}</span><br>
<span style="font-size:14px;color:${C.muted};">${esc(d)}</span></td>
<td width="28" align="right" valign="middle" style="padding:8px 0;${FONT}font-size:18px;font-weight:900;color:${C.ok};">✓</td></tr>`;
    })
    .join('')}</table>`;
}

function steps(env, t) {
  const link = `<a href="${appUrl(env)}" style="color:${C.cyan};text-decoration:none;font-weight:800;">${esc(host(env))}</a>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${t.steps(link)
    .map((s, i) => `<tr><td width="40" valign="top" style="padding:7px 0;">
<div style="width:28px;height:28px;line-height:28px;border-radius:14px;background:${C.pink};text-align:center;${FONT}font-size:14px;font-weight:900;color:#12051f;">${i + 1}</div></td>
<td style="padding:10px 0 7px;${FONT}font-size:15px;line-height:1.5;color:${C.text};">${s}</td></tr>`)
    .join('')}</table>`;
}

/** Acesso liberado. grants: Set de módulos liberados; isDefaultPassword: a pessoa ainda não trocou a senha inicial. */
export function accessEmail(env, { name, email, grants, isDefaultPassword, lang = 'pt' }) {
  const t = L[lg(lang)];
  const a = t.access;
  const M = MODULES[lg(lang)];
  const keys = ORDER.filter((k) => grants.has(k) || grants.has('tudo'));
  const fn = firstName(name);
  const password = isDefaultPassword
    ? `<span style="font-family:Menlo,Consolas,monospace;color:${C.gold};letter-spacing:1px;">${esc(env.DEFAULT_PASSWORD || '12345678')}</span>`
    : `<span style="font-weight:600;color:${C.muted};">${t.passwordKept}</span>`;
  const body = [
    h1(a.title(fn ? esc(fn) : '')),
    p(a.intro),
    label(a.creds),
    credentials(env, t, email, password),
    button(appUrl(env), a.button),
    label(a.modules),
    moduleList(keys, lang),
    label(a.first),
    steps(env, t),
    env.EMAIL_REPLY_TO ? divider() + small(a.help) : '',
  ].join('\n');
  const text = [
    a.text(fn), '',
    `${t.site}: ${appUrl(env)}`, `${t.login}: ${email}`,
    `${t.password}: ${isDefaultPassword ? env.DEFAULT_PASSWORD || '12345678' : t.passwordKept}`, '',
    a.textMods, ...keys.map((k) => `- ${M[k][1]}: ${M[k][2]}`), '', t.stepsText,
  ].join('\n');
  return {
    subject: a.subject,
    html: layout(env, lang, { preheader: a.preheader, banner: banner('acesso', lang), bannerAlt: a.bannerAlt, body }),
    text,
  };
}

/**
 * Pedido cancelado. kind: 'refunded' | 'chargeback'. items: nomes dos produtos cancelados.
 * stillHasAccess: a pessoa ainda tem outra compra válida (ex.: só um bump foi reembolsado).
 */
export function cancelEmail(env, { name, kind, items, stillHasAccess, lang = 'pt' }) {
  const c = L[lg(lang)].cancel;
  const fn = firstName(name);
  const cb = kind === 'chargeback';
  const list = items.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.card2}" style="background:${C.card2};border:1px solid ${C.line};border-radius:14px;margin:4px 0 18px;">${items
        .map((x, i) => `<tr><td style="padding:12px 16px;${i < items.length - 1 ? `border-bottom:1px solid ${C.line};` : ''}${FONT}font-size:15px;color:${C.text};"><span style="color:${C.muted};">✕</span>&nbsp; ${esc(x)}</td></tr>`)
        .join('')}</table>`
    : '';
  const body = [
    h1(cb ? c.titleCb : c.title(fn ? esc(fn) : '')),
    p(cb ? c.introCb : c.intro),
    list,
    p(stillHasAccess ? c.still : c.gone),
    cb ? p(c.wrongCb(!!env.EMAIL_REPLY_TO)) : '',
    stillHasAccess ? button(appUrl(env), c.open) : '',
    divider(),
    small(cb ? c.byeCb : c.bye),
  ].join('\n');
  const text = [cb ? c.textCb : c.textRef, ...items.map((x) => `- ${x}`), '', stillHasAccess ? c.textStill : c.textGone].join('\n');
  return {
    subject: cb ? c.subjectCb : c.subject,
    html: layout(env, lang, { preheader: cb ? c.preCb : c.pre, banner: banner('cancelado', lang), bannerAlt: c.bannerAlt, body }),
    text,
  };
}

/**
 * Recuperação de venda. kind: 'cart' (carrinho abandonado) | 'pix' (Pix gerado e não pago).
 * step: 1, 2 ou 3 (o 1º e-mail muda conforme o tipo; o 2º e o 3º são iguais para os dois).
 */
export function recoveryEmail(env, { kind, step, name, link, pixCode, unsubUrl, lang = 'pt' }) {
  const t = L[lg(lang)];
  const r = t.rec;
  const fn = firstName(name);
  const hi = fn ? `${esc(fn)}, ` : '';
  const benefits = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.card2}" style="background:${C.card2};border:1px solid ${C.line};border-radius:14px;margin:6px 0 4px;">${r.benefits
    .map((x, i, a) => `<tr><td style="padding:11px 16px;${i < a.length - 1 ? `border-bottom:1px solid ${C.line};` : ''}${FONT}font-size:15px;color:${C.text};"><span style="color:${C.ok};font-weight:900;">✓</span>&nbsp; ${x}</td></tr>`)
    .join('')}</table>`;
  const pixBox = pixCode
    ? label(r.pixLabel) + `<div style="background:${C.card2};border:1px solid ${C.line};border-radius:12px;padding:12px 14px;font-family:Menlo,Consolas,monospace;font-size:12px;line-height:1.5;color:${C.gold};word-break:break-all;">${esc(pixCode)}</div>` + small(r.pixHow)
    : '';
  let subject, preheader, body, text;
  if (step === 1 && kind === 'pix') {
    const s = r.pix;
    subject = s.subject; preheader = s.pre;
    body = [h1(s.title(hi)), p(s.body), pixBox, button(link, s.button), small(s.note)].join('\n');
    text = s.text(fn, pixCode, link);
  } else if (step === 1) {
    const s = r.s1;
    subject = s.subject(fn); preheader = s.pre;
    body = [h1(s.title(hi)), p(s.body), button(link, s.button), env.EMAIL_REPLY_TO ? small(s.help) : ''].join('\n');
    text = s.text(fn, link);
  } else if (step === 2) {
    const s = r.s2;
    subject = s.subject; preheader = s.pre;
    body = [h1(s.title(hi)), p(s.q), p(s.pain, `color:${C.muted};`), p(s.sol), benefits, button(link, s.button)].join('\n');
    text = s.text(link);
  } else {
    const s = r.s3;
    subject = s.subject; preheader = s.pre;
    body = [h1(s.title(hi)), p(s.warn.map((w) => `<b style="color:${C.gold};">→</b> ${w}`).join('<br>')), p(s.body), p(s.guarantee), button(link, s.button), small(s.last)].join('\n');
    text = s.text(link);
  }
  const footer = `${t.footerRec}<br><a href="${unsubUrl}" style="color:${C.muted};text-decoration:underline;">${t.unsub}</a>`;
  return {
    subject,
    html: layout(env, lang, { preheader, banner: banner('carrinho', lang), bannerAlt: r.bannerAlt, body, footer }),
    text: `${text}\n\n${r.textUnsub} ${unsubUrl}`,
  };
}

/** Envia pelo Resend. Retorna { ok, id?, error? }. Sem RESEND_API_KEY (dev), só registra no console. */
export async function sendEmail(env, { to, subject, html, text, idempotencyKey, headers, lang = 'pt' }) {
  if (!env.RESEND_API_KEY) {
    console.log('email (sem RESEND_API_KEY, não enviado):', to, subject);
    return { ok: false, error: 'sem RESEND_API_KEY' };
  }
  // Mesmo endereço; o nome do remetente acompanha a marca do idioma.
  const from = lg(lang) === 'es'
    ? env.EMAIL_FROM_ES || String(env.EMAIL_FROM || 'Vice Detonado <acesso@vicedetonado.com>').replace(/^[^<]*</, 'Vice al 100% <')
    : env.EMAIL_FROM || 'Vice Detonado <acesso@vicedetonado.com>';
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      authorization: `Bearer ${env.RESEND_API_KEY}`,
      'content-type': 'application/json',
      ...(idempotencyKey ? { 'idempotency-key': idempotencyKey.slice(0, 256) } : {}),
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject,
      html,
      text,
      ...(env.EMAIL_REPLY_TO ? { reply_to: env.EMAIL_REPLY_TO } : {}),
      ...(headers ? { headers } : {}),
    }),
  });
  const body = await r.json().catch(() => ({}));
  return r.ok ? { ok: true, id: body.id } : { ok: false, error: `${r.status} ${body.message || body.name || ''}`.trim() };
}
