// Recorrido real con movimiento normal: controles, imagen para guardar, recado y errores de consola.
const { chromium } = require('playwright');
const [url, dir] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: 'es-MX' })).newPage();
  const errores = [];
  p.on('console', (m) => m.type() === 'error' && errores.push(m.text().slice(0, 300)));
  p.on('pageerror', (e) => errores.push(e.message.slice(0, 300)));
  await p.goto(url); await p.waitForSelector('.fondo[data-estado=lista]', { state: 'attached', timeout: 30000 });
  await p.evaluate(() => document.querySelector('#barda').scrollIntoView({ behavior: 'instant' }));
  await p.fill('#nombres', 'María Fernanda'); await p.selectOption('#tipo', 'XV años'); await p.fill('#fecha', '2027-06-19');
  await p.locator('#hora').fill('-10'); await p.waitForTimeout(500);
  console.log('nota:', await p.textContent('.campo-hora .nota'), '| hora:', await p.textContent('.campo-hora output'));
  await p.click('text=Guardar mi barda', { timeout: 15000 });
  await p.waitForSelector('dialog img', { timeout: 20000 });
  const src = await p.getAttribute('dialog img', 'src');
  const datos = await p.evaluate(async (s) => { const r = new FileReader(); const bl = await (await fetch(s)).blob(); return new Promise((ok) => { r.onload = () => ok(r.result); r.readAsDataURL(bl); }); }, src);
  require('fs').writeFileSync(`${dir}/retrato.jpg`, Buffer.from(datos.split(',')[1], 'base64'));
  await p.click('dialog >> text=Cerrar');
  await p.evaluate(() => document.querySelector('#recado').scrollIntoView({ behavior: 'instant' }));
  await p.check('text=Si llueve');
  console.log(decodeURIComponent((await p.getAttribute('text=Enviar por WhatsApp', 'href')).replace('?text=', '\n')));
  await p.fill('#r-fecha', '2020-01-01'); console.log('error fecha:', await p.textContent('.recado .error'));
  console.log('errores:', errores.length ? errores : 'ninguno');
  await b.close();
})();
