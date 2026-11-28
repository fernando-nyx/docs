// Gera os topos dos e-mails em app/public/email/. Uso: node render-topo.js (precisa do playwright).
const { chromium } = require('playwright');
const path = require('path');
const OUT = path.join(__dirname, '../../app/public/email/');
(async () => {
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const p = await b.newPage({ viewport: { width: 1200, height: 480 } });
  for (const lang of ['pt', 'es']) for (const v of ['acesso', 'cancelado', 'carrinho']) {
    await p.goto('file://' + path.join(__dirname, 'topo.html') + '?v=' + v + '&lang=' + lang);
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(600);
    const name = 'topo-' + v + (lang === 'es' ? '-es' : '') + '.png';
    await p.screenshot({ path: OUT + name });
    console.log('ok', name);
  }
  await b.close();
})();
