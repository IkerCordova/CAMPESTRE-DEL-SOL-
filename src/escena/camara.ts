import * as THREE from 'three';

/** Un solo recorrido continuo. `p` son las paradas del scroll: 0 calle, 1 barda, 2 portón, 3 jardín, 4 mesas. */
export interface Toma { p: number; ojo: [number, number, number]; mira: [number, number, number]; fov: number; dx: number; dy: number }

/** dx/dy descentran el encuadre como un objetivo de arquitectura: la barda no se deforma y queda lugar para el texto. */
export const TOMAS: Record<'ancho' | 'angosto', Toma[]> = {
  ancho: [
    { p: 0, ojo: [12.6, 1.65, 11.2], mira: [3.6, 2.3, 0], fov: 40, dx: 0.02, dy: 0.13 },
    { p: 1, ojo: [6.3, 1.9, 12.4], mira: [6.3, 1.9, 0], fov: 38, dx: 0, dy: 0.1 },
    { p: 2, ojo: [-7.0, 1.7, 9.2], mira: [-7.7, 1.75, 0], fov: 42, dx: -0.12, dy: 0.02 },
    { p: 2.45, ojo: [-8.8, 1.66, 0.9], mira: [-8.6, 1.7, -8], fov: 48, dx: 0, dy: 0 },
    { p: 2.72, ojo: [-8.2, 1.75, -8.5], mira: [0, 1.7, -14], fov: 48, dx: 0, dy: 0 },
    { p: 3, ojo: [-5.2, 1.95, -17.2], mira: [7.5, 2.0, -5.5], fov: 46, dx: -0.23, dy: 0.02 },
    { p: 4, ojo: [-3.5, 9.6, -29], mira: [9.4, 0.6, -9.2], fov: 41, dx: -0.2, dy: 0.02 },
  ],
  angosto: [
    { p: 0, ojo: [7.2, 1.6, 13.4], mira: [2.7, 2.1, 0], fov: 58, dx: 0.05, dy: 0.17 },
    { p: 1, ojo: [3.68, 1.75, 10.4], mira: [3.68, 1.75, 0], fov: 60, dx: 0, dy: 0.21 },
    { p: 2, ojo: [-8.3, 1.65, 9.5], mira: [-8.6, 1.7, 0], fov: 58, dx: 0, dy: 0.14 },
    { p: 2.45, ojo: [-8.8, 1.62, 0.9], mira: [-8.6, 1.7, -8], fov: 62, dx: 0, dy: 0 },
    { p: 2.72, ojo: [-8.2, 1.7, -8.5], mira: [0, 1.7, -14], fov: 62, dx: 0, dy: 0 },
    { p: 3, ojo: [-3.2, 1.95, -18], mira: [6.5, 1.9, -6], fov: 60, dx: 0, dy: 0.13 },
    { p: 4, ojo: [-2, 13, -31], mira: [8.8, 0.4, -9.6], fov: 56, dx: 0, dy: 0.16 },
  ],
};

const campos = (t: Toma) => [...t.ojo, ...t.mira, t.fov, t.dx, t.dy];

/** Hermite: se detiene en cada parada entera y fluye por los puntos intermedios. */
export function tomaEn(tomas: Toma[], p: number, out: number[]): number[] {
  const n = tomas.length;
  let i = 0;
  while (i < n - 2 && p > tomas[i + 1].p) i++;
  const A = tomas[i], B = tomas[i + 1], h = B.p - A.p;
  const t = THREE.MathUtils.clamp((p - A.p) / h, 0, 1);
  const pend = (k: number, c: number) => {
    if (Number.isInteger(tomas[k].p) || k === 0 || k === n - 1) return 0;
    return (campos(tomas[k + 1])[c] - campos(tomas[k - 1])[c]) / (tomas[k + 1].p - tomas[k - 1].p);
  };
  const a = campos(A), b = campos(B), t2 = t * t, t3 = t2 * t;
  for (let c = 0; c < a.length; c++)
    out[c] = (2 * t3 - 3 * t2 + 1) * a[c] + (t3 - 2 * t2 + t) * h * pend(i, c) + (-2 * t3 + 3 * t2) * b[c] + (t3 - t2) * h * pend(i + 1, c);
  return out;
}
