// Retrata la escena para las imágenes fijas (primera pintura y equipos sin WebGL). Requiere `vite preview` corriendo.
const { chromium } = require('playwright');
const { execFileSync } = require('node:child_process');
const url = process.argv[2];
(async () => {
  const b = await chromium.launch();
  await Promise.all([['ancho', 1600, 900, 1], ['angosto', 412, 892, 2]].map(async ([n, width, height, deviceScaleFactor]) => {
    const p = await (await b.newContext({ viewport: { width, height }, deviceScaleFactor, reducedMotion: 'reduce' })).newPage();
    await p.goto(url + '?fija');
    await p.waitForSelector('.fondo[data-estado=lista]', { state: 'attached', timeout: 40000 });
    await p.addStyleTag({ content: 'header,main *,footer,.previa{visibility:hidden!important} .recado{background:none!important}' });
    for (const [k, i] of [['calle', 0], ['noche', 3]]) {
      await p.evaluate((x) => document.querySelector(`[data-parada="${x}"]`).scrollIntoView({ behavior: 'instant' }), i);
      await p.waitForTimeout(2500);
      const t = `/tmp/cartel-${k}-${n}.png`;
      await p.screenshot({ path: t });
      execFileSync('convert', [t, '-quality', '72', `src/ui/img/${k}-${n}.webp`]);
    }
  }));
  await b.close();
})();
