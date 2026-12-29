import { useEffect, useRef, useState, type RefObject } from 'react';
import type { Escena } from '../escena';

export type EstadoEscena = 'poster' | 'lista' | 'sin3d';

const quiereQuieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Carga la escena cuando la página ya se puede leer. Si WebGL falla, queda la imagen fija. */
export function useEscena(lienzo: RefObject<HTMLCanvasElement | null>) {
  const ref = useRef<Escena | null>(null);
  const [estado, setEstado] = useState<EstadoEscena>('poster');
  const [quieto, setQuieto] = useState(false);

  useEffect(() => {
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    const f = () => setQuieto(mq.matches); f();
    mq.addEventListener('change', f);
    return () => mq.removeEventListener('change', f);
  }, []);

  useEffect(() => {
    let vivo = true, e: Escena | null = null;
    const c = lienzo.current!;
    const caida = () => setEstado('sin3d');
    const arrancar = async () => {
      try {
        const ahorro = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
        if (ahorro) throw new Error('ahorro de datos');
        const { Escena } = await import('../escena');
        if (!vivo) return;
        e = new Escena(c, { quieto: quiereQuieto(), fija: new URLSearchParams(location.search).has('fija') });
        await e.cargar();
        if (!vivo) return;
        ref.current = e; setEstado('lista'); e.iniciar();
      } catch { if (vivo) setEstado('sin3d'); }
    };
    c.addEventListener('escena:caida', caida);
    const espera = window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 200));
    const listo = () => espera(arrancar, { timeout: 1200 });
    if (document.readyState === 'complete') listo(); else addEventListener('load', listo, { once: true });

    const medir = () => ref.current?.medir();
    const mover = (ev: PointerEvent) => ev.pointerType === 'mouse' && ref.current?.puntero((ev.clientX / innerWidth) * 2 - 1, (ev.clientY / innerHeight) * 2 - 1);
    const oculta = () => ref.current?.pausar(document.hidden);
    addEventListener('resize', medir); addEventListener('pointermove', mover, { passive: true });
    document.addEventListener('visibilitychange', oculta);
    return () => {
      vivo = false; ref.current = null; e?.destruir();
      removeEventListener('load', listo); removeEventListener('resize', medir); removeEventListener('pointermove', mover);
      document.removeEventListener('visibilitychange', oculta); c.removeEventListener('escena:caida', caida);
    };
  }, [lienzo, quieto]);

  return { ref, estado, quieto };
}

/**
 * Convierte el scroll en paradas del recorrido. Mientras una sección está fija, p es entero;
 * entre una y otra, p avanza: la cámara solo viaja cuando la persona viaja.
 */
export function useRecorrido(quieto: boolean, cada: (p: number, cubierta: boolean) => void) {
  const f = useRef(cada); f.current = cada;
  useEffect(() => {
    const secciones = [...document.querySelectorAll<HTMLElement>('[data-parada]')];
    const solido = document.getElementById('recado')!;
    let pedido = 0;
    const leer = () => {
      pedido = 0;
      const vh = innerHeight;
      let p = 0;
      for (let i = 0; i < secciones.length; i++) {
        const r = secciones[i].getBoundingClientRect();
        if (r.top <= 0) {
          p = i;
          const salida = -(r.bottom - vh);
          const sig = secciones[i + 1]?.getBoundingClientRect();
          if (salida > 0 && sig) p = i + Math.min(1, salida / (salida + sig.top));
        }
      }
      f.current(quieto ? Math.round(p) : p, solido.getBoundingClientRect().top <= 0);
    };
    const pide = () => { pedido ||= requestAnimationFrame(leer); };
    leer();
    addEventListener('scroll', pide, { passive: true }); addEventListener('resize', pide);
    return () => { cancelAnimationFrame(pedido); removeEventListener('scroll', pide); removeEventListener('resize', pide); };
  }, [quieto]);
}
