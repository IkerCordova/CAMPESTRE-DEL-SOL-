// Escribe el contenido completo en index.html: se lee y se indexa aunque JavaScript no cargue.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const dir = process.argv[2] ?? 'dist';
const { html, negocio: n } = await import('../.ssr/servidor.js');
const previa = dir === '.previa';
const f = `${dir}/index.html`;
const activos = readdirSync(`${dir}/assets`);
// El SSR nombra los archivos con su propio hash: se cambian por los del cliente
const app = html().replace(/(?:\.?\/)?assets\/([\w-]+?)-[\w-]{8}\.webp/g, (_, base) => './assets/' + activos.find((a) => a.startsWith(base + '-') && a.endsWith('.webp')));
const ld = {
  '@context': 'https://schema.org', '@type': 'EventVenue', name: n.nombreCompleto, telephone: n.telefono, hasMap: n.mapa,
  address: { '@type': 'PostalAddress', streetAddress: `${n.calle}, ${n.colonia}`, addressLocality: n.ciudad, addressRegion: n.estado, postalCode: n.cp, addressCountry: 'MX' },
  geo: { '@type': 'GeoCoordinates', latitude: n.lat, longitude: n.lon }, ...(n.dominio && { url: n.dominio }),
};
const titulo = 'Campestre del Sol, salón de eventos en Xalisco, Nayarit';
const cabeza = [
  previa && '<meta name="claude:search" content="Propuesta de diseño de un sitio para un salón de eventos en Xalisco, Nayarit. La persona rotula su fiesta en una barda en 3D, mueve el sol según la fecha, cruza el portón hacia un jardín de noche y arma un mensaje de WhatsApp. Página inmersiva con scroll, colores teja, añil y amarillo.">',
  previa && '<meta name="robots" content="noindex">',
  `<link rel="preload" as="font" type="font/woff2" crossorigin href="./assets/${activos.find((a) => /londrina.*900.*woff2$/.test(a))}">`,
  `<meta property="og:type" content="website"><meta property="og:locale" content="es_MX"><meta property="og:title" content="${titulo}"><meta property="og:description" content="Rotula tu fiesta en la barda y mira a qué hora se mete el sol en tu fecha.">`,
  n.dominio && `<link rel="canonical" href="${n.dominio}"><meta property="og:url" content="${n.dominio}"><meta property="og:image" content="${n.dominio}compartir.jpg"><meta name="twitter:card" content="summary_large_image">`,
  !previa && `<script type="application/ld+json">${JSON.stringify(ld)}</script>`,
].filter(Boolean).join('\n    ');
writeFileSync(f, readFileSync(f, 'utf8').replace('<!--cabeza-->', () => cabeza).replace('<!--app-->', () => app));
console.log('prerender', dir, (app.length / 1024).toFixed(1) + ' KB de HTML');
