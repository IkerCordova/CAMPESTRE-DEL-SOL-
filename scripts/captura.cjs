// Uso: node scripts/captura.cjs <url> <carpeta> [ancho alto] — una captura por parada del recorrido
const { chromium } = require('playwright');
const [url, dir, w = 1280, h = 720] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: +w, height: +h }, reducedMotion: 'reduce', locale: 'es-MX' })).newPage();
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.type(), m.text().slice(0, 600)));
  p.on('pageerror', (e) => console.log('pageerror', e.message.slice(0, 600)));
  await p.goto(url + '?fija');
  await p.waitForSelector('.fondo[data-estado=lista], .fondo[data-estado=sin3d]', { state: 'attached', timeout: 40000 }).catch(() => console.log('la escena no terminó de cargar'));
  console.log('estado', await p.getAttribute('.fondo', 'data-estado'));
  for (let i = 0; i < 5; i++) {
    await p.evaluate((n) => document.querySelector(`[data-parada="${n}"]`).scrollIntoView({ behavior: 'instant' }), i);
    await p.waitForTimeout(2500);
    await p.screenshot({ path: `${dir}/${w}-parada${i}.png`, timeout: 20000 }).catch((e) => console.log(i, e.message.slice(0, 120)));
  }
  await b.close();
})();
