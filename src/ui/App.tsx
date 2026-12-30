import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { negocio, urlMapa } from '../lib/negocio';
import { elevacion, puestaDelSol } from '../lib/sol';
import { aIso, hora, larga, leer, sabadoSugerido } from '../lib/fechas';
import { enlaceWhatsapp, mensaje, mesas, PREGUNTAS, TIPOS, type Evento, type Pregunta, type Tipo } from '../lib/evento';
import { useEscena, useRecorrido } from './useEscena';
import { Fachada, PerfilBarda } from './Fachada';
import calleAncho from './img/calle-ancho.webp';
import calleAngosto from './img/calle-angosto.webp';
import nocheAncho from './img/noche-ancho.webp';
import nocheAngosto from './img/noche-angosto.webp';

/** Minutos respecto a la puesta del sol en cada parada. La parada 1 la manda el control de hora. */
const RELOJ = [-62, 0, 9, 27, 36];
/** Compilación de muestra con enlace: vive en un marco que no permite descargas. */
const PREVIA = import.meta.env.MODE === 'previa';
type Hot = { snapshot(f: () => unknown): void; ready(f: (d: unknown) => void): void };
const RANGO = { min: -150, max: 40 };

export function App() {
  const lienzo = useRef<HTMLCanvasElement>(null);
  const { ref: escena, estado, quieto } = useEscena(lienzo);
  const [ev, setEv] = useState<Evento>({ nombres: '', tipo: 'Boda', fecha: '', invitados: 120, preguntas: ['costo', 'aforo'] });
  const [minuto, setMinuto] = useState(-34);
  const [minimo, setMinimo] = useState('');
  const [aviso, setAviso] = useState('');
  const [parada, setParada] = useState(0);
  const p = useRef(0);
  const cambia = <K extends keyof Evento>(k: K, v: Evento[K]) => setEv((e) => ({ ...e, [k]: v }));

  useEffect(() => {
    const hoy = new Date();
    setMinimo(aIso(hoy));
    setEv((e) => (e.fecha ? e : { ...e, fecha: sabadoSugerido(hoy) }));
  }, []);

  // En la muestra, conserva lo escrito cuando se publica una versión nueva
  const guardado = useRef({ ev, minuto }); guardado.current = { ev, minuto };
  useEffect(() => {
    const hot = PREVIA ? (window as unknown as { claude?: { hot?: Hot } }).claude?.hot : undefined;
    hot?.snapshot(() => guardado.current);
    hot?.ready((d) => { const g = d as Partial<typeof guardado.current> | null; if (g?.ev?.nombres !== undefined) { setEv(g.ev); setMinuto(g.minuto ?? -34); } });
  }, []);
  const dialogo = useRef<HTMLDialogElement>(null);
  const [imagen, setImagen] = useState('');

  const fecha = leer(ev.fecha);
  const pasada = !!fecha && !!minimo && ev.fecha < minimo;
  const puesta = useMemo(() => (fecha ? puestaDelSol(fecha, negocio.lat, negocio.lon, negocio.utc) : null), [ev.fecha]);

  const ponerSol = useCallback(() => {
    const e = escena.current;
    if (!e) return;
    const f = fecha ?? { a: 2027, m: 4, d: 10 };
    const base = puesta ?? puestaDelSol(f, negocio.lat, negocio.lon, negocio.utc);
    const reloj = RELOJ.map((r, i) => (i === 1 ? minuto : r));
    const i = Math.min(3, Math.floor(p.current)), t = Math.min(1, p.current - i);
    e.sol(elevacion(f, base + reloj[i] + (reloj[i + 1] - reloj[i]) * t, negocio.lat, negocio.lon, negocio.utc));
    e.mostrarEvento(p.current > 0.42 && p.current < 2.5);
    e.recorrido(p.current);
  }, [ev.fecha, minuto, puesta, estado]);

  useRecorrido(quieto, (np, cubierta) => {
    p.current = np;
    setParada(Math.round(np));
    escena.current?.pausar(cubierta || document.hidden);
    ponerSol();
  });
  useEffect(ponerSol, [ponerSol]);
  useEffect(() => { escena.current?.mesas(mesas(ev.invitados)); }, [ev.invitados, estado]);
  useEffect(() => {
    const t = setTimeout(() => escena.current?.evento({
      nombres: ev.nombres, tipo: ev.tipo, dia: fecha ? larga(fecha, false) : 'Fecha por definir', puesta: puesta === null ? '' : hora(puesta),
    }), 90);
    return () => clearTimeout(t);
  }, [ev.nombres, ev.tipo, ev.fecha, estado]);

  // Arrastrar la barda mueve el sol. En táctil, el gesto vertical sigue siendo scroll.
  const arrastre = useRef<{ x: number; m: number } | null>(null);
  const baja = (e: PointerEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    arrastre.current = { x: e.clientX, m: minuto }; e.currentTarget.setPointerCapture(e.pointerId);
  };
  const mueve = (e: PointerEvent<HTMLDivElement>) => {
    const a = arrastre.current; if (!a) return;
    setMinuto(Math.round(Math.min(RANGO.max, Math.max(RANGO.min, a.m + ((e.clientX - a.x) / innerWidth) * 190))));
  };

  const di = (t: string) => { setAviso(''); requestAnimationFrame(() => setAviso(t)); };
  const guardarBarda = async () => {
    const blob = await escena.current?.retrato();
    if (!blob) return di('No se pudo crear la imagen en este equipo. Toma una captura de pantalla.');
    if (PREVIA) {
      setImagen((v) => { if (v) URL.revokeObjectURL(v); return URL.createObjectURL(blob); });
      dialogo.current?.showModal(); return;
    }
    const archivo = new File([blob], 'mi-barda-campestre-del-sol.jpg', { type: 'image/jpeg' });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [archivo] })) {
      try { await navigator.share({ files: [archivo] }); return; } catch (x) { if ((x as Error).name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = archivo.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    di('Imagen guardada en tus descargas.');
  };
  const copiar = async () => {
    try { await navigator.clipboard.writeText(mensaje(ev)); di('Recado copiado.'); }
    catch { di('Tu navegador no dejó copiar. Selecciona el texto del recado y cópialo.'); }
  };
  const pregunta = (id: Pregunta) => cambia('preguntas', ev.preguntas.includes(id) ? ev.preguntas.filter((x) => x !== id) : [...ev.preguntas, id]);

  const campoTipo = (id: string) => (
    <div className="campo"><label htmlFor={id}>Fiesta</label>
      <select id={id} value={ev.tipo} onChange={(e) => cambia('tipo', e.target.value as Tipo)}>{TIPOS.map((t) => <option key={t}>{t}</option>)}</select></div>
  );
  const campoNombres = (id: string) => (
    <div className="campo campo-nombres"><label htmlFor={id}>¿De quién es la fiesta?</label>
      <input id={id} type="text" maxLength={28} autoComplete="off" placeholder="Ana y Luis" value={ev.nombres} onChange={(e) => cambia('nombres', e.target.value)} /></div>
  );
  const campoFecha = (id: string) => (
    <div className="campo"><label htmlFor={id}>Fecha</label>
      <input id={id} type="date" min={minimo || undefined} value={ev.fecha} aria-invalid={pasada} aria-describedby={pasada ? `${id}-e` : undefined} onChange={(e) => cambia('fecha', e.target.value)} />
      {pasada && <p className="error" id={`${id}-e`}>Esa fecha ya pasó. Elige una de hoy en adelante.</p>}</div>
  );

  return (
    <>
      <a className="salto" href="#recado">Ir directo a escribirle al salón</a>
      <div className="fondo" aria-hidden="true" data-estado={estado} data-noche={parada >= 3}>
        <picture><source media="(max-aspect-ratio: 95/100)" srcSet={calleAngosto} /><img src={calleAncho} alt="" fetchPriority="high" decoding="async" /></picture>
        {estado === 'sin3d' && <picture className="noche"><source media="(max-aspect-ratio: 95/100)" srcSet={nocheAngosto} /><img src={nocheAncho} alt="" /></picture>}
        <canvas ref={lienzo} />
      </div>

      <header className="cinta">
        <a className="marca" href="#inicio">Campestre <span>del Sol</span></a>
        <nav aria-label="Principal"><a className="enlace" href="#llegar">Cómo llegar</a><a className="boton" href="#recado">¿Está libre mi fecha?</a></nav>
      </header>

      <main>
        <section id="inicio" data-parada="0" className="tramo tramo-inicio">
          <div className="fijo abajo">
            <div className="texto">
              <h1>Anuncia tu fiesta en la barda</h1>
              <p>Campestre del Sol es un salón de eventos en Xalisco, Nayarit. Escribe los nombres, elige la fecha y mira a qué hora se mete el sol ese día.</p>
              <p className="acciones"><a className="boton" href="#barda">Rotular mi fiesta</a></p>
            </div>
          </div>
        </section>

        <section id="barda" data-parada="1" className="tramo largo" aria-labelledby="t-barda">
          <div className="fijo abajo arrastrable" onPointerDown={baja} onPointerMove={mueve} onPointerUp={() => (arrastre.current = null)} onPointerCancel={() => (arrastre.current = null)}>
            <div className="tablero">
              <h2 id="t-barda" className="oculto">Rotula tu fiesta</h2>
              {campoNombres('nombres')}{campoTipo('tipo')}{campoFecha('fecha')}
              <div className="campo campo-hora">
                <label htmlFor="hora">Mueve el sol <output htmlFor="hora fecha">{puesta === null ? '' : hora(puesta + minuto)}</output></label>
                <input id="hora" type="range" min={RANGO.min} max={RANGO.max} step={1} value={minuto} aria-valuetext={puesta === null ? undefined : hora(puesta + minuto)} onChange={(e) => setMinuto(+e.target.value)} />
                <p className="nota" aria-live="polite">{puesta === null ? 'Elige una fecha para calcular la puesta del sol.' : `Ese día el sol se mete a las ${hora(puesta)} Los cerros pueden taparlo antes.`}</p>
              </div>
              <div className="acciones">
                <a className="boton" href="#recado">Preguntar si está libre</a>
                {estado === 'lista' && <button type="button" className="boton plano" onClick={guardarBarda}>Guardar mi barda</button>}
              </div>
            </div>
          </div>
        </section>

        <section data-parada="2" className="tramo" aria-labelledby="t-porton">
          <div className="fijo lado"><div className="texto"><h2 id="t-porton">De la calle solo se ve la barda</h2><p>Se mete el sol, se abre el portón. Pásale.</p></div></div>
        </section>
        <div className="viaje" aria-hidden="true" />

        <section data-parada="3" className="tramo" aria-labelledby="t-jardin">
          <div className="fijo lado"><div className="texto"><h2 id="t-jardin">Adentro ya prendieron los focos</h2>
            <p>Imagina aquí tu {ev.tipo === 'Otra fiesta' ? 'fiesta' : ev.tipo === 'XV años' ? 'fiesta de XV años' : ev.tipo.toLowerCase()}.</p>
            <p className="nota">Recreación en 3D. Árboles, mesas y decoración son de muestra: pide al salón fotos de cómo es por dentro.</p></div></div>
        </section>

        <section data-parada="4" className="tramo" aria-labelledby="t-mesas">
          <div className="fijo lado"><div className="texto"><h2 id="t-mesas">¿Cuántos van a ser?</h2>
            <div className="campo invitados"><label htmlFor="inv">Invitados <output htmlFor="inv">{ev.invitados}</output></label>
              <input id="inv" type="range" min={20} max={300} step={10} value={ev.invitados} onChange={(e) => cambia('invitados', +e.target.value)} /></div>
            <p aria-live="polite">Son {mesas(ev.invitados)} mesas de diez.</p>
            <p className="nota">El cupo real te lo confirma el salón.</p></div></div>
        </section>

        <section id="recado" className="recado" aria-labelledby="t-recado">
          <PerfilBarda />
          <div className="ancho">
            <h2 id="t-recado">Tu recado para el salón</h2>
            <div className="recado-rejilla">
              <form onSubmit={(e) => e.preventDefault()}>
                <div className="datos">
                  {campoNombres('r-nombres')}{campoTipo('r-tipo')}{campoFecha('r-fecha')}
                  <div className="campo"><label htmlFor="r-inv">Invitados</label>
                    <input id="r-inv" type="number" inputMode="numeric" min={1} max={2000} value={ev.invitados || ''} onChange={(e) => cambia('invitados', Math.min(2000, Math.max(0, Math.floor(+e.target.value) || 0)))} onBlur={() => ev.invitados < 1 && cambia('invitados', 20)} /></div>
                </div>
                <fieldset><legend>¿Qué más quieres saber?</legend>
                  <div className="preguntas">{PREGUNTAS.map((q) => (
                    <label key={q.id}><input type="checkbox" checked={ev.preguntas.includes(q.id)} onChange={() => pregunta(q.id)} /><span>{q.corto}</span></label>))}</div>
                </fieldset>
              </form>
              <div className="papel">
                <pre tabIndex={0} aria-label="Vista previa del recado">{mensaje(ev)}</pre>
                <div className="acciones">
                  <a className="boton fuerte" href={enlaceWhatsapp(ev)} target="_blank" rel="noopener">Enviar por WhatsApp</a>
                  <button type="button" className="boton plano" onClick={copiar}>Copiar recado</button>
                </div>
                <p>¿Prefieres hablar? <a href={`tel:${negocio.telefono}`}>Llama al {negocio.telefonoVisible}</a></p>
              </div>
            </div>
          </div>
        </section>

        {negocio.fotos.length > 0 && (
          <section className="lugar" aria-labelledby="t-lugar"><div className="ancho"><h2 id="t-lugar">El lugar, en fotos</h2>
            <div className="fotos">{negocio.fotos.map((f) => <img key={f.src} src={f.src} alt={f.alt} width={f.ancho} height={f.alto} loading="lazy" />)}</div></div></section>)}

        <section id="llegar" className="llegar" aria-labelledby="t-llegar">
          <div className="ancho">
            <h2 id="t-llegar">Busca la barda color teja</h2>
            <div className="llegar-rejilla">
              <p>Remate ondulado, esferas de cantera y dos araucarias altas que asoman desde la calle.</p>
              <div><address>{negocio.calle}, {negocio.colonia}<br />{negocio.cp} {negocio.ciudad}, {negocio.estado}</address>
                <p className="nota">{negocio.calificacion.valor} de 5 en Google Maps, con {negocio.calificacion.resenas} reseñas.</p></div>
              <p className="acciones"><a className="boton fuerte" href={urlMapa} target="_blank" rel="noopener">Abrir en Google Maps</a></p>
            </div>
          </div>
          <Fachada />
        </section>
      </main>

      <footer className="pie"><div className="ancho">
        <p className="pie-marca">Campestre del Sol</p>
        <p>{negocio.calle}, {negocio.colonia}, {negocio.ciudad}, {negocio.estado}<br /><a href={`tel:${negocio.telefono}`}>{negocio.telefonoVisible}</a></p>
        <p>La hora de la puesta del sol se calcula para Xalisco con las ecuaciones de la NOAA. Lo que escribes aquí se queda en tu equipo hasta que tú envías el recado.</p>
      </div>{PREVIA && <p className="previa">Propuesta de diseño. No es el sitio oficial del salón.</p>}</footer>
      {PREVIA && <dialog ref={dialogo} aria-label="Tu barda">
        {imagen && <img src={imagen} alt="Tu barda rotulada" />}
        <p>Para guardarla, deja presionada la imagen. En computadora, haz clic derecho.</p>
        <button type="button" className="boton" onClick={() => dialogo.current?.close()}>Cerrar</button></dialog>}
      <div className="aviso" role="status" data-ver={!!aviso}>{aviso}</div>
    </>
  );
}
