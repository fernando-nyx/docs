// Prints do app (390x844 @2x) para os estáticos e o carrossel do Lote 5.
const { chromium } = require('playwright');
const OUT = '/tmp/claude-0/-home-user-docs/1b8e7bd0-ddc7-5df4-909a-a1352f42bf5a/scratchpad/ed/mock/';
const U = 'http://localhost:8787/';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const p = await c.newPage();
  await p.goto(U); await wait(800);
  await p.fill('input[name=email]', 'teste@example.com'); await p.fill('input[name=password]', '12345678');
  await p.click('#login button'); await wait(1500);
  if (await p.isVisible('#ok')) { await p.click('#ok'); await wait(400); }
  await p.evaluate(() => localStorage.setItem('vice100:lang', 'pt'));
  await p.goto(U); await wait(1800); await p.screenshot({ path: OUT + 'l5-home.png' });   // progresso salvo no servidor (100%)
  const mark = async (re) => p.evaluate((re) => { const r = new RegExp(re, 'i');
    const el = [...document.querySelectorAll('tr,.item')].find((e) => r.test(e.textContent) && e.offsetHeight < 400);
    el.scrollIntoView({ block: 'center' }); el.style.outline = '3px solid #ffd21a'; el.style.outlineOffset = '2px'; }, re);
  await p.goto(U + '#/m/inicio'); await wait(1200); await mark('Family Savings.*Mantido'); await wait(500); await p.screenshot({ path: OUT + 'l5-dica.png' });
  await p.goto(U + '#/m/cem'); await wait(1200); await mark('^\\s*Bank Jobs'); await wait(500); await p.screenshot({ path: OUT + 'l5-bancos.png' });
  await b.close();
})();
