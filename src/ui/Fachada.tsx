/** Perfil de la barda, el mismo de la escena 3D, en metros. */
const PERFIL = 'M-7 0V3.3H-6.55C-6.45 2.86-6.1 2.8-5.75 2.8S-5 2.86-4.9 3.3H-4.35V3.58H-3.95V3.86H-3.1V3.58C-2.95 3-2.5 2.88-1.9 2.88H-.95C0 2.88.62 3.35.68 4.42V4.72L34 5.35V0Z';

/** Orilla superior de la sección del recado: la barda tapa la escena al subir. */
export function PerfilBarda() {
  return (
    <svg className="perfil" viewBox="-10.6 0 40 5.6" preserveAspectRatio="xMinYMax slice" aria-hidden="true">
      <g transform="matrix(1 0 0 -1 0 5.6)">
        <path d="M-40 0V2.75H-11.1V3.2H-10.6V0Z" fill="var(--teja)" /><path d={PERFIL} fill="var(--teja)" stroke="#4a2a20" strokeWidth=".17" />
        <path d="M-12 -1H40V.1H-12Z" fill="var(--teja)" />
        {[-6.78, -3.52, 5.55, 14.85, 24.2].map((x, i) => <circle key={x} cx={x} cy={[3.5, 4.06, 5.04, 5.22, 5.4][i]} r=".19" fill="#c9ab93" />)}
      </g>
    </svg>
  );
}

function Araucaria({ x, h }: { x: number; h: number }) {
  const pisos = Array.from({ length: 17 }, (_, i) => {
    const y = 0.14 + (i / 17) * 0.84, w = 0.26 * Math.pow(1 - y, 0.82) + 0.01;
    return `M${-w} ${y + 0.022}Q${-w * 0.5} ${y - 0.022} 0 ${y}Q${w * 0.5} ${y - 0.022} ${w} ${y + 0.022}`;
  });
  return <g transform={`translate(${x} 0) scale(${h})`}><path d={`M0 0V1${pisos.join('')}`} fill="none" stroke="var(--pino)" strokeWidth=".0125" strokeLinecap="round" /></g>;
}

/** Alzado de la fachada para reconocerla al llegar. */
export function Fachada() {
  return (
    <svg className="fachada" viewBox="-16 -.75 36 12.4" role="img" aria-label="Dibujo de la fachada: barda color teja de remate ondulado, portón gris a la izquierda y dos araucarias detrás">
      <g transform="matrix(1 0 0 -1 0 10.9)">
        <Araucaria x={-4} h={11} /><Araucaria x={-0.2} h={8.8} />
        <path d="M-60 0V2.55H-10.85V0Z" fill="#a8432c" />
        <path d="M-10.6 0V2.95H-7V0Z" fill="#6b6a5f" /><path d="M-8.8 0V2.95M-10.2 0V2.95M-9.75 0V2.95M-9.3 0V2.95M-8.35 0V2.95M-7.9 0V2.95M-7.45 0V2.95" stroke="#4d4c44" strokeWidth=".04" />
        <path d="M-11.1 0V3.2H-10.6V0Z" fill="var(--teja)" />
        <path d={PERFIL} fill="var(--teja)" stroke="#4a2a20" strokeWidth=".13" />
        <path d="M-7 0H60V1H-7Z" fill="#9c4a2b" /><path d="M-7 1.05H-2M-2 .99H4M4 1.05H11M11 .99H60" stroke="#ecebe4" strokeWidth=".09" />
        {[-6.78, -3.52, 5.55, 14.85].map((x, i) => <circle key={x} cx={x} cy={[3.5, 4.06, 5.04, 5.22][i]} r=".2" fill="#c9ab93" />)}
        <path d="M-60 -.75H60V0H-60Z" fill="#8d8b86" />
      </g>
    </svg>
  );
}
