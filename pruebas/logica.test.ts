import { describe, expect, it } from 'vitest';
import referencia from './referencia-sol.json';
import { elevacion, puestaDelSol } from '../src/lib/sol';
import { hora, larga, leer, sabadoSugerido } from '../src/lib/fechas';
import { enlaceWhatsapp, mensaje, mesas, type Evento } from '../src/lib/evento';
import { negocio as n } from '../src/lib/negocio';

const base: Evento = { nombres: 'Ana y Luis', tipo: 'Boda', fecha: '2027-04-10', invitados: 120, preguntas: ['costo'] };

describe('sol en Xalisco', () => {
  it.each(referencia)('coincide con la librería astral: $iso', (r) => {
    const f = leer(r.iso)!;
    expect(Math.abs(puestaDelSol(f, n.lat, n.lon, n.utc) - r.puesta)).toBeLessThan(1);
    expect(Math.abs(elevacion(f, 17 * 60, n.lat, n.lon, n.utc) - r.elev17)).toBeLessThan(0.1);
  });
});

describe('fechas', () => {
  it('rechaza fechas imposibles', () => {
    expect(leer('2027-02-30')).toBeNull();
    expect(leer('')).toBeNull();
  });
  it('escribe el día correcto', () => expect(larga(leer('2027-04-10')!)).toBe('sábado 10 de abril de 2027'));
  it('sugiere un sábado futuro', () => {
    for (let i = 0; i < 40; i++) {
      const s = leer(sabadoSugerido(new Date(2026, 11, 1 + i)))!;
      expect(new Date(s.a, s.m - 1, s.d).getDay()).toBe(6);
    }
  });
  it('formatea horas', () => {
    expect(hora(1119.6)).toBe('6:40 p. m.');
    expect(hora(0)).toBe('12:00 a. m.');
  });
});

describe('mensaje de WhatsApp', () => {
  it('lleva todos los datos', () => {
    const m = mensaje(base);
    expect(m).toContain('Boda (Ana y Luis)');
    expect(m).toContain('sábado 10 de abril de 2027');
    expect(m).toContain('¿Cuánto cuesta');
    expect(m).not.toContain('¿Qué pasa si llueve?');
  });
  it('funciona sin nombre ni fecha', () => {
    const m = mensaje({ ...base, nombres: '  ', fecha: '' });
    expect(m).toContain('Quiero hacer: Boda\n');
    expect(m).toContain('por definir');
  });
  it('codifica caracteres especiales', () => {
    const u = new URL(enlaceWhatsapp({ ...base, nombres: 'Ñoño & Zoë #1 🎉' }));
    expect(u.searchParams.get('text')).toContain('Ñoño & Zoë #1 🎉');
  });
  it('cuenta mesas de diez', () => expect([20, 121].map(mesas)).toEqual([2, 13]));
});
