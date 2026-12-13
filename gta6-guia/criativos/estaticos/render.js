// Renderiza os estáticos e o carrossel do Lote 5 a partir de modelo.html.
const { chromium } = require('playwright');
const M = '/tmp/claude-0/-home-user-docs/1b8e7bd0-ddc7-5df4-909a-a1352f42bf5a/scratchpad/ed/mock/';
const OUT = __dirname + '/';
const S = (f) => 'file://' + M + f;
const P45 = (src, x, y, w, r, z) => ({ src: S(src), x, y, w, r, z });
const J = [
  ['CTV-9G-estatico-4x5', { w: 1080, h: 1350, tag: 'VICE DETONADO', size: 70, topY: 50, title: 'PARE DE PAUSAR O <b>GTA&nbsp;VI</b> PRA IR NO YOUTUBE',
    sub: '135 missões passo a passo + checklist do 100%', phones: [P45('check-a.png', 560, 470, 360, 7, 1), P45('missao-a.png', 170, 440, 380, -5, 2)],
    foot: 'NO SEU CELULAR · EM PORTUGUÊS' }],
  ['CTV-9H-estatico-9x16', { w: 1080, h: 1920, topY: 150, tag: 'VICE DETONADO', size: 96, title: 'NUNCA MAIS TRAVE NUMA MISSÃO DO <b>GTA&nbsp;VI</b>',
    sub: 'Cada missão passo a passo, com imagem', phones: [P45('missao-a.png', 250, 690, 580, 0, 2)], foot: 'ACESSO NA HORA NO SEU E-MAIL' }],
  ['CTV-9I-carrossel-1', { w: 1080, h: 1350, num: '1/5', tag: 'VICE DETONADO', size: 92, title: 'O QUE TEM <b>DENTRO</b> DO GUIA DE GTA&nbsp;VI', sub: 'Arrasta pro lado →',
    phones: [P45('prog-a.png', 300, 540, 480, 0, 1)] }],
  ['CTV-9I-carrossel-2', { w: 1080, h: 1350, num: '2/5', size: 84, title: '<b>135 MISSÕES</b> PASSO A PASSO', sub: 'Com objetivos e imagens de cada parte',
    phones: [P45('missao-a.png', 300, 450, 480, 0, 1)] }],
  ['CTV-9I-carrossel-3', { w: 1080, h: 1350, num: '3/5', size: 84, title: 'CHECKLIST DO <b>100%</b>', sub: 'Mais de 700 itens pra marcar e ver o que falta',
    phones: [P45('check-a.png', 300, 450, 480, 0, 1)] }],
  ['CTV-9I-carrossel-4', { w: 1080, h: 1350, num: '4/5', size: 80, title: 'O QUE VOCÊ <b>PERDE</b> EM CADA CAPÍTULO', sub: 'Saiba antes de avançar',
    phones: [P45('l5-dica.png', 300, 500, 480, 0, 1)] }],
  ['CTV-9I-carrossel-5', { w: 1080, h: 1350, num: '5/5', size: 80, title: 'DIGITOU, <b>ACHOU</b>', sub: 'Busca no celular, em português',
    phones: [P45('busca-a.png', 300, 410, 480, 0, 1)], foot: 'TOCA EM "SAIBA MAIS" ↓' }],
];
(async () => {
  const b = await chromium.launch();
  for (const [name, c] of J) {
    const p = await b.newPage({ viewport: { width: c.w, height: c.h } });
    await p.goto('file://' + __dirname + '/modelo.html?c=' + encodeURIComponent(JSON.stringify(c)));
    await p.waitForTimeout(700);
    await p.screenshot({ path: OUT + name + '.png' });
    await p.close(); console.log('ok', name);
  }
  await b.close();
})();
