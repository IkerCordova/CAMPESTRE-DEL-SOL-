import type { FechaCivil } from './sol';

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

export function leer(iso: string): FechaCivil | null {
  const r = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!r) return null;
  const f = { a: +r[1], m: +r[2], d: +r[3] };
  const x = new Date(Date.UTC(f.a, f.m - 1, f.d));
  return x.getUTCMonth() === f.m - 1 && x.getUTCDate() === f.d ? f : null;
}

export const aIso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Un sábado a unos tres meses: punto de partida razonable, no una promesa de disponibilidad. */
export function sabadoSugerido(hoy: Date): string {
  const d = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + 90);
  d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7));
  return aIso(d);
}

export function larga(f: FechaCivil, conAnio = true): string {
  const dia = DIAS[new Date(Date.UTC(f.a, f.m - 1, f.d)).getUTCDay()];
  return `${dia} ${f.d} de ${MESES[f.m - 1]}${conAnio ? ` de ${f.a}` : ''}`;
}

export function hora(minuto: number): string {
  const m = Math.round(minuto);
  const h = Math.floor(m / 60) % 24;
  return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'a. m.' : 'p. m.'}`;
}
