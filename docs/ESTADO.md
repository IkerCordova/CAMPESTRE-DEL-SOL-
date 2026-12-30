# Dónde quedó el proyecto (sin terminar)

**Concepto:** en México las fiestas se anuncian pintadas en una barda; aquí rotulas la tuya en la barda del
salón, con la hora real de la puesta del sol de tu fecha. El scroll es un solo recorrido: calle, barda, portón, jardín, mesas.

**Muestra privada:** https://claude.ai/artifact/MscnF6Ex1pS7dXct2EGVax (se genera con `npm run build:previa`; lleva aviso de propuesta).

## Hecho y comprobado en Chromium
- Las cinco escenas en 1280×720 y 390×844, con movimiento reducido. Sin desborde horizontal.
- En teléfono emulado con movimiento normal: nombres, tipo, fecha, hora, «Guardar mi barda», preguntas y enlace de WhatsApp. Sin errores de consola.
- Tamaños 320, 390, 820 y 1920 de ancho y teléfono acostado. Orden de teclado. axe: sin faltas graves.
- Contraste del texto sobre la escena: mínimo 6.9:1 (paradas 0, 2, 3 y 4). Sin WebGL queda la imagen fija y todo funciona.
- 32 pruebas de lógica, TypeScript sin errores, contenido legible sin JavaScript, datos estructurados.

## Falta
1. Probar en teléfonos reales: fluidez, batería, Safari de iPhone.
2. Revisar cuadro por cuadro los viajes entre escenas, sobre todo el cruce del portón.
3. Lector de pantalla real y rendimiento medido.
4. Imagen para compartir y sitemap, cuando haya dominio (`negocio.dominio`).
5. Fotos reales, logotipo y datos del salón (ver `INVESTIGACION.md`).

## Detalles por pulir
- En «jardín» de escritorio, el texto pequeño pasa sobre los manteles (se lee bien, 8.1:1).
- Al cambiar una escena o una imagen fija, volver a correr `npm run carteles` con `vite preview` abierto.
