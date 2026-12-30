/**
 * Datos del negocio. Única fuente de verdad del sitio.
 * Solo contiene lo que coincide en directorios públicos (ver docs/INVESTIGACION.md).
 */
export const negocio = {
  nombre: 'Campestre del Sol',
  nombreCompleto: 'Salón de Eventos Campestre del Sol',
  calle: 'Avenida del Sol 95',
  colonia: 'Las Águilas',
  cp: '63780',
  ciudad: 'Xalisco',
  estado: 'Nayarit',
  telefono: '+523111208753',
  telefonoVisible: '311 120 8753',
  whatsapp: '523111208753',
  /** Ubicación exacta de la ficha de Google Maps del salón. */
  lat: 21.4608908,
  lon: -104.9005632,
  mapa: 'https://www.google.com/maps?cid=4651574202979383092',
  /** Google Maps, leído a través de dos directorios (dic 2026). Actualizar con la ficha antes de publicar. */
  calificacion: { valor: 4.4, resenas: 30 },
  /** Nayarit, salvo Bahía de Banderas, usa UTC-7 todo el año. */
  utc: -7,
  /** Dominio final. Vacío = no se emiten canonical ni imagen absoluta. */
  dominio: '',
  /** Fotos reales. Cuando haya al menos una, la sección «El lugar» aparece sola. */
  fotos: [] as { src: string; alt: string; ancho: number; alto: number }[],
} as const;

export const urlMapa = negocio.mapa;
