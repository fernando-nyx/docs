// Grava cenas de tela em 720x1280 (viewport de celular 360x640 @2x).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const ED = '/tmp/claude-0/-home-user-docs/1b8e7bd0-ddc7-5df4-909a-a1352f42bf5a/scratchpad/ed';
const OUT = ED + '/rec';
const U = 'http://localhost:8787/';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const only = process.argv.slice(2);

async function rec(browser, name, fn, opts = {}) {
  if (only.length && !only.includes(name)) return;
  const ctx = await browser.newContext({
    viewport: { width: 432, height: 768 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true,
    recordVideo: { dir: OUT + '/tmp', size: { width: 432, height: 768 } }, storageState: opts.state,
  });
  const p = await ctx.newPage();
  await fn(p, ctx);
  const v = p.video();
  await ctx.close();
  fs.renameSync(await v.path(), path.join(OUT, name + '.webm'));
  console.log('ok', name);
}
async function smoothScroll(p, dy, ms) {
  const steps = Math.round(ms / 30);
  for (let i = 0; i < steps; i++) { await p.mouse.wheel(0, dy / steps); await wait(30); }
}

(async () => {
  fs.mkdirSync(OUT + '/tmp', { recursive: true });
  const b = await chromium.launch();
  // login uma vez e reaproveita a sessão
  const lc = await b.newContext({ viewport: { width: 360, height: 640 } });
  const lp = await lc.newPage();
  await lp.goto(U); await wait(800);
  await lp.fill('input[name=email]', 'teste@example.com'); await lp.fill('input[name=password]', '12345678');
  await lp.click('#login button'); await wait(1500);
  if (await lp.isVisible('#ok')) { await lp.click('#ok'); await wait(500); }
  const setProgress = (n) => lp.evaluate(async (n) => {
    const ids = [];
    for (const mod of ['cem', 'inicio', 'dinheiro', 'platina', 'garagem']) { const m = await fetch('/api/content/pt/' + mod).then((r) => r.json());
      for (const s of m.sections) for (const bl of s.blocks) { if (bl.type === 'table' && bl.check) bl.items.forEach((x) => ids.push(x.id)); if (bl.type === 'list') bl.items.forEach((x) => x.check && ids.push(x.id)); } }
    const idx = await fetch('/api/missions/pt').then((r) => r.json());
    idx.forEach((x) => ids.push(x.id));
    const data = {}; ids.slice(0, n).forEach((id) => (data[id] = 1));
    await fetch('/api/progress', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ data }) });
  }, n);
  await lp.evaluate(() => fetch('/api/locale', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ lang: 'pt' }) }));
  await setProgress(0);
  const state = await lc.storageState();
  // o progresso local também precisa estar zerado
  state.origins = [];

  const showText = async (p, re) => { await p.evaluate((re) => { const r = new RegExp(re, 'i');
      const el = [...document.querySelectorAll('tr,td,li,p,h2,h3,.item')].find((e) => r.test(e.textContent) && e.offsetHeight < 400);
      el.scrollIntoView({ block: 'center' }); el.style.outline = '3px solid #ffd21a'; el.style.outlineOffset = '2px'; }, re); };
  // Lote 5: dica real (dinheiro que sobrevive ao fim do Cap. 1)
  await rec(b, 'app-dica', async (p) => { await p.goto(U + '#/m/inicio'); await wait(1200); await smoothScroll(p, 300, 900); await showText(p, 'Family Savings.*Mantido'); await wait(3200); }, { state });
  // Lote 5: Bank Jobs na checklist do 100%
  await rec(b, 'app-bancos', async (p) => { await p.goto(U + '#/m/cem'); await wait(1200); await showText(p, '^\\s*Bank Jobs'); await wait(2500); }, { state });
  // Lote 5: resposta em 10s (busca uma missão e abre)
  await rec(b, 'app-busca-missao', async (p) => {
    await p.goto(U); await wait(900); await p.click('input[name=q]');
    for (const ch of 'gone fishing') { await p.keyboard.type(ch); await wait(110); }
    await p.keyboard.press('Enter'); await wait(1300);
    await p.click('a[href="#/missao/gone-fishing"]'); await wait(1500); await smoothScroll(p, 900, 2500); await wait(600);
  }, { state });
  for (const [n, tag] of [[850, 'd'], [99999, 'e']]) {
    await setProgress(n);
    await rec(b, 'app-pct-' + tag, async (p) => { await p.goto(U); await wait(1800); }, { state });
  }
  await setProgress(0);
  await b.close();
})();
