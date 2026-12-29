// Uso: node scripts/captura.cjs <url> <carpeta> [ancho alto] [paradas] — una captura por parada del recorrido
const { chromium } = require('playwright');
const [url, dir, w = 1280, h = 720, cuales = '01234'] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: +w, height: +h }, hasTouch: +w < 900, isMobile: +w < 900, reducedMotion: 'reduce', locale: 'es-MX' })).newPage();
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall/.test(m.text()) && console.log(m.type(), m.text().slice(0, 600)));
  p.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 600)));
  await p.goto(url + '?fija');
  await p.waitForSelector('.fondo[data-estado=lista], .fondo[data-estado=sin3d]', { state: 'attached', timeout: 40000 }).catch(() => console.log('la escena no terminó de cargar'));
  await p.fill('#nombres', 'Ana y Luis');
  for (const i of cuales) {
    if (i === 'f') { await p.screenshot({ path: `${dir}/${w}-completa.png`, fullPage: false }); continue; }
    const sel = { r: '#recado', l: '#llegar', p: '.pie' }[i] ?? `[data-parada="${i}"]`;
    await p.evaluate((s) => document.querySelector(s).scrollIntoView({ behavior: 'instant' }), sel);
    await p.waitForTimeout(1500);
    await p.screenshot({ path: `${dir}/${w}-${i}.png`, timeout: 20000 }).catch((e) => console.log(i, e.message.slice(0, 120)));
  }
  console.log(w, 'desborde horizontal:', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth));
  await b.close();
})();
