# Dónde quedó el proyecto (en pausa, sin terminar)

**Concepto:** en México las fiestas se anuncian pintadas en una barda; aquí rotulas la tuya en la barda del
salón, con la hora real de la puesta del sol de tu fecha. El scroll es un solo recorrido: calle, barda, portón, jardín, mesas.

## Funciona
- Escena 3D completa de cinco paradas, comprobada en una captura de 1280×720 con movimiento reducido (`docs/avance/primera-vuelta.jpg`).
- Hora del sol, fechas y mensaje de WhatsApp: 32 pruebas pasan (`npm test`); TypeScript sin errores.
- `npm run dev` y `npx vite build`.

## Falta para poder entregarlo
1. `scripts/prerender.mjs` y `scripts/un-archivo.mjs` no existen: `npm run build` falla en ese paso.
2. Las 4 imágenes de `src/ui/img/` son cuadros grises: hay que retratarlas desde la escena.
3. Nada se ha revisado en teléfono, ni las secciones «Recado», «Cómo llegar» y pie.
4. Sin probar: animación con movimiento normal, arrastre del sol, «Guardar mi barda», envío del recado, teclado, contraste, rendimiento.
5. SEO: datos estructurados, Open Graph, sitemap.

## Defectos vistos en la primera captura
- Naranja demasiado saturado; bajar la barda hacia el teja real. Noche con rosa y morado excesivos.
- El desgaste de la pintura se come los nombres; línea negra en la unión de las pilastras.
- Banqueta con vetas estiradas; las sombras detrás del texto muestran su borde.
- En «mesas» se ve suelo morado más allá de la barda.
