/** El rótulo pintado: lo que diría un rotulista sobre fondo de cal. Se dibuja en canvas 2D y se proyecta en la barda. */
export const PINTURA = { cal: '#ecebe4', anil: '#1c2f86', rojo: '#cf2a1e', amarillo: '#f6b71c' };

export interface DatosRotulo { nombres: string; tipo: string; dia: string; puesta: string }
export interface MedidaRotulo { x: number; y: number; ancho: number; alto: number }

/** En pantallas verticales la barda se rotula angosta para que se lea en el teléfono. */
export const MEDIDAS: Record<'ancho' | 'angosto', MedidaRotulo> = {
  ancho: { x: 1.45, y: 1.3, ancho: 9.7, alto: 3.02 },
  angosto: { x: 1.3, y: 1.3, ancho: 4.75, alto: 3.02 },
};

const fuente = (px: number, peso = 900) => `${peso} ${px}px "Londrina Solid", "Arial Narrow", sans-serif`;

function ajusta(g: CanvasRenderingContext2D, t: string, w: number, h: number, peso = 900) {
  g.font = fuente(100, peso);
  const px = Math.min((w / Math.max(1, g.measureText(t).width)) * 100, h / 0.74);
  g.font = fuente(px, peso);
  return px;
}
/** Escribe centrado en mayúsculas ópticas (la altura de versal ronda 0.72 em). */
function letra(g: CanvasRenderingContext2D, t: string, cx: number, cy: number, w: number, h: number, color: string, sombra?: string, peso = 900) {
  const px = ajusta(g, t, w, h, peso);
  const y = cy + px * 0.355;
  if (sombra) {
    g.fillStyle = sombra;
    const paso = px * 0.055;
    for (let i = 10; i > 0; i--) g.fillText(t, cx + (paso * i) / 10, y + (paso * i) / 10);
  }
  g.fillStyle = color;
  g.fillText(t, cx, y);
}

function lienzo(cv: HTMLCanvasElement, m: MedidaRotulo) {
  const W = 2048, H = Math.round((W * m.alto) / m.ancho);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const g = cv.getContext('2d')!;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = PINTURA.cal; g.fillRect(0, 0, W, H);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  return { g, W, H };
}

export function pintarMarca(cv: HTMLCanvasElement, m: MedidaRotulo) {
  const { g, W, H } = lienzo(cv, m);
  const angosto = m.ancho < 6;
  const franja = H * (angosto ? 0.15 : 0.2);
  // medio sol que se mete detrás de la franja
  const cx = angosto ? W * 0.5 : W * 0.845, cy = H - franja, r = H * (angosto ? 0.2 : 0.3);
  g.fillStyle = PINTURA.amarillo;
  g.beginPath(); g.arc(cx, cy, r, Math.PI, 0); g.fill();
  g.strokeStyle = PINTURA.amarillo; g.lineCap = 'round'; g.lineWidth = r * 0.12;
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI + (i / 10) * Math.PI, f = i % 2 ? 1.36 : 1.55;
    g.beginPath(); g.moveTo(cx + Math.cos(a) * r * 1.16, cy + Math.sin(a) * r * 1.16 - r * 0.06);
    g.lineTo(cx + Math.cos(a) * r * f, cy + Math.sin(a) * r * f - r * 0.06); g.stroke();
  }
  g.fillStyle = PINTURA.anil; g.fillRect(0, H - franja, W, franja);
  if (angosto) {
    letra(g, 'CAMPESTRE', W / 2, H * 0.2, W * 0.88, H * 0.25, PINTURA.anil, PINTURA.rojo);
    letra(g, 'DEL SOL', W / 2, H * 0.475, W * 0.6, H * 0.2, PINTURA.rojo);
    letra(g, 'SALÓN DE EVENTOS', W / 2, H - franja * 0.5, W * 0.8, franja * 0.56, PINTURA.cal, undefined, 400);
  } else {
    letra(g, 'CAMPESTRE', W * 0.365, H * 0.275, W * 0.64, H * 0.4, PINTURA.anil, PINTURA.rojo);
    letra(g, 'DEL SOL', W * 0.365, H * 0.635, W * 0.5, H * 0.21, PINTURA.rojo);
    letra(g, 'SALÓN DE EVENTOS EN XALISCO, NAYARIT', W / 2, H - franja * 0.5, W * 0.9, franja * 0.55, PINTURA.cal, undefined, 400);
  }
}

export function pintarEvento(cv: HTMLCanvasElement, m: MedidaRotulo, d: DatosRotulo) {
  const { g, W, H } = lienzo(cv, m);
  const M = (s: string) => s.toLocaleUpperCase('es-MX');
  const nombre = M(d.nombres.trim() || 'Tu nombre aquí');
  const angosto = m.ancho < 6;
  const f1 = H * (angosto ? 0.17 : 0.21), f2 = H * (angosto ? 0.27 : 0.23);
  g.fillStyle = PINTURA.amarillo; g.fillRect(0, 0, W, f1);
  letra(g, M(d.tipo), W / 2, f1 * 0.52, W * 0.9, f1 * 0.66, PINTURA.rojo);
  g.fillStyle = PINTURA.anil; g.fillRect(0, H - f2, W, f2);
  const cy = f1 + (H - f1 - f2) / 2, alto = H - f1 - f2;
  // En angosto (o con nombres largos) se parte en dos renglones por el espacio más centrado
  const corte = [...nombre].reduce((mejor, ch, i) =>
    ch === ' ' && (mejor < 0 || Math.abs(i - nombre.length / 2) < Math.abs(mejor - nombre.length / 2)) ? i : mejor, -1);
  if (corte > 0 && nombre.length > (angosto ? 9 : 22)) {
    letra(g, nombre.slice(0, corte), W / 2, cy - alto * 0.23, W * 0.9, alto * 0.36, PINTURA.anil, PINTURA.rojo);
    letra(g, nombre.slice(corte + 1), W / 2, cy + alto * 0.23, W * 0.9, alto * 0.36, PINTURA.anil, PINTURA.rojo);
  } else letra(g, nombre, W / 2, cy, W * 0.9, alto * 0.7, PINTURA.anil, PINTURA.rojo);
  if (angosto) {
    letra(g, M(d.dia), W / 2, H - f2 * 0.71, W * 0.88, f2 * 0.36, PINTURA.cal, undefined, 400);
    letra(g, M(`El sol se mete ${d.puesta}`), W / 2, H - f2 * 0.27, W * 0.88, f2 * 0.3, PINTURA.amarillo, undefined, 400);
  } else {
    letra(g, M(d.dia), W * 0.27, H - f2 * 0.5, W * 0.46, f2 * 0.52, PINTURA.cal, undefined, 400);
    letra(g, M(`El sol se mete ${d.puesta}`), W * 0.76, H - f2 * 0.5, W * 0.42, f2 * 0.52, PINTURA.amarillo, undefined, 400);
  }
}
