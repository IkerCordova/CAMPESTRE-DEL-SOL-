import { negocio } from './negocio';
import { larga, leer } from './fechas';

export const TIPOS = ['Boda', 'XV años', 'Cumpleaños', 'Bautizo', 'Graduación', 'Otra fiesta'] as const;
export type Tipo = (typeof TIPOS)[number];

/** Lo que cualquiera necesita saber antes de rentar. El salón aún no lo publica. */
export const PREGUNTAS = [
  { id: 'costo', corto: 'Precio y anticipo', texto: '¿Cuánto cuesta y con cuánto se aparta?' },
  { id: 'aforo', corto: 'Capacidad máxima', texto: '¿Para cuántas personas es el lugar?' },
  { id: 'horario', corto: 'Horario límite', texto: '¿Hasta qué hora puede durar la fiesta?' },
  { id: 'incluye', corto: 'Mesas, sillas y mantelería', texto: '¿Incluye mesas, sillas y mantelería?' },
  { id: 'comida', corto: 'Banquete propio', texto: '¿Puedo llevar mi propio banquete?' },
  { id: 'musica', corto: 'Banda o DJ', texto: '¿Puedo llevar banda o DJ?' },
  { id: 'lluvia', corto: 'Si llueve', texto: '¿Qué pasa si llueve?' },
  { id: 'autos', corto: 'Estacionamiento', texto: '¿Hay estacionamiento?' },
] as const;
export type Pregunta = (typeof PREGUNTAS)[number]['id'];

export interface Evento {
  nombres: string;
  tipo: Tipo;
  fecha: string;
  invitados: number;
  preguntas: Pregunta[];
}

export function mensaje(e: Evento): string {
  const f = leer(e.fecha);
  const n = e.nombres.trim();
  const lineas = [
    `Hola, vi la página de ${negocio.nombre}.`,
    '',
    `Quiero hacer: ${e.tipo}${n ? ` (${n})` : ''}`,
    f ? `Fecha: ${larga(f)}` : 'Fecha: por definir',
    `Invitados: unos ${e.invitados}`,
    '',
    '¿Tienen libre ese día?',
    ...PREGUNTAS.filter((p) => e.preguntas.includes(p.id)).map((p) => p.texto),
  ];
  return lineas.join('\n');
}

export const enlaceWhatsapp = (e: Evento) =>
  `https://wa.me/${negocio.whatsapp}?text=${encodeURIComponent(mensaje(e))}`;

/** Mesas redondas de diez, el acomodo que usa la escena 3D. */
export const mesas = (invitados: number) => Math.ceil(invitados / 10);
