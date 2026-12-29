// node tools/shot.mjs out.png "view=1963&spp=64" [out2 query2 ...]
import { chromium } from 'playwright-core';
const a = process.argv.slice(2); const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-webgpu'] });
for (let i = 0; i < a.length; i += 2) {
  const p = await b.newPage({ viewport: { width: 1700, height: 2300 } }); p.on('console', m => { if (['error'].includes(m.type())) console.log('[c]', m.text().slice(0, 600)); }); const t = Date.now(); p.on('pageerror', e => { console.log('PAGEERR', e.message); process.exit(1); }); p.on('crash', () => { console.log('CRASH'); process.exit(1); });
  await p.goto('http://localhost:5199/' + (a[i + 1].includes('.html') ? a[i + 1] : 'render.html?' + a[i + 1])); 
  try { await p.waitForFunction(() => window.DONE || window.ERR, null, { timeout: +(process.env.T||50)*1000, polling: 250 }); } catch { console.log('TIMEOUT', await p.evaluate(() => window.PROG)); }
  const e = await p.evaluate(() => window.ERR); if (e) console.log('ERR', e.slice(0, 1500)); await p.locator('canvas').first().screenshot({ path: a[i] }); console.log(a[i], ((Date.now() - t) / 1000).toFixed(1) + 's'); await p.close();
}
await b.close();
