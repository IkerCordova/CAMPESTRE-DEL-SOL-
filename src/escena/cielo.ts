import * as THREE from 'three';

/** Paleta del cielo según la elevación del sol (grados). Se interpola entre renglones. */
const CLAVES: [number, string, string, string, string, number, number][] = [
  // elev, cenit, horizonte (lado del sol), horizonte opuesto, luz del sol, intensidad, exposición
  [30, '#4678ad', '#c3d0d6', '#afc3d1', '#fff1e0', 3.7, 0.95],
  [12, '#4672a6', '#e2d0b2', '#b3bfcc', '#ffe6c8', 3.7, 0.97],
  [5, '#42669a', '#ecbd8c', '#bfb4bd', '#ffd2a4', 3.3, 1.02],
  [1, '#3b5987', '#e79f6c', '#a99aa9', '#ffb27e', 1.9, 1.1],
  [-1, '#324a75', '#dc8a5c', '#83809a', '#ff8a50', 0, 1.55],
  [-5, '#1f3154', '#a9674f', '#46527a', '#ff8a50', 0, 2.0],
  [-10, '#101b35', '#4f4350', '#1f2b4a', '#ff8a50', 0, 2.2],
  [-18, '#070d1c', '#1c2236', '#0d142a', '#ff8a50', 0, 2.3],
];

export interface Luz {
  cenit: THREE.Color; horizonte: THREE.Color; opuesto: THREE.Color; luz: THREE.Color;
  intensidad: number; exposicion: number;
}
const c = (h: string) => new THREE.Color(h);
const TABLA = CLAVES.map(([e, a, b, d, l, i, x]) => ({ e, cenit: c(a), horizonte: c(b), opuesto: c(d), luz: c(l), i, x }));

export function luzPara(elev: number, out: Luz): Luz {
  let k = 0;
  while (k < TABLA.length - 2 && elev < TABLA[k + 1].e) k++;
  const A = TABLA[k], B = TABLA[k + 1];
  const t = THREE.MathUtils.clamp((A.e - elev) / (A.e - B.e), 0, 1);
  out.cenit.lerpColors(A.cenit, B.cenit, t);
  out.horizonte.lerpColors(A.horizonte, B.horizonte, t);
  out.opuesto.lerpColors(A.opuesto, B.opuesto, t);
  out.luz.lerpColors(A.luz, B.luz, t);
  out.intensidad = THREE.MathUtils.lerp(A.i, B.i, t);
  out.exposicion = THREE.MathUtils.lerp(A.x, B.x, t);
  return out;
}

export function crearCielo(nubes: THREE.Texture) {
  const uniforms = {
    uCenit: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uAnti: { value: new THREE.Color() },
    uLuz: { value: new THREE.Color() }, uSuelo: { value: new THREE.Color() },
    uSol: { value: new THREE.Vector3(0, 0.2, 1) }, uFuerza: { value: 1 }, uEstrellas: { value: 0 },
    uT: { value: 0 }, uNubes: { value: nubes },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main(){ vDir = (modelMatrix * vec4(position,0.)).xyz; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(vDir,1.); gl_Position = p.xyww; }`,
    fragmentShader: /* glsl */ `
      varying vec3 vDir;
      uniform vec3 uCenit,uHor,uAnti,uLuz,uSuelo,uSol; uniform float uFuerza,uEstrellas,uT; uniform sampler2D uNubes;
      float h31(vec3 p){ p = fract(p*.1031); p += dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
      void main(){
        vec3 d = normalize(vDir);
        float lado = dot(normalize(d.xz+1e-5), normalize(uSol.xz))*.5+.5;
        vec3 hor = mix(uAnti,uHor,pow(lado,1.7));
        float alto = max(d.y,0.);
        vec3 col = mix(hor,uCenit,1.-exp(-alto*2.9));
        float cs = max(dot(d,normalize(uSol)),0.);
        col += uLuz*uFuerza*(pow(cs,900.)*30. + pow(cs,40.)*.5 + pow(cs,6.)*.16);
        // estrellas
        vec3 g = floor(d*210.); float r = h31(g);
        col += step(.9972,r)*smoothstep(.06,.3,d.y)*uEstrellas*(.35+.65*h31(g+7.))*smoothstep(.75,.1,length(fract(d*210.)-.5));
        // nubes altas, iluminadas por el lado del sol
        vec2 q = d.xz/(alto+.16)*.085 + vec2(uT*.00045,.13);
        float n = texture2D(uNubes,q).r*.62 + texture2D(uNubes,q*2.6+.3).g*.38;
        float cub = smoothstep(.47,.70,n)*smoothstep(.015,.22,d.y);
        vec3 nube = mix(hor*.86+uCenit*.10, hor*1.05+uLuz*(.10+.22*lado)*uFuerza, smoothstep(.5,.78,n));
        col = mix(col,nube,cub*.78);
        // cerros en el horizonte
        float a = atan(d.x,d.z);
        float cerro = .045+.022*sin(a*3.+1.)+.014*sin(a*7.+.4)+.006*sin(a*17.)+.003*sin(a*41.);
        col = mix(col, mix(hor*.62,uCenit*.42,.55), smoothstep(cerro+.0025,cerro-.0025,d.y));
        col = mix(col,uSuelo,smoothstep(.004,-.03,d.y));
        gl_FragColor = vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const malla = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), mat);
  malla.frustumCulled = false;
  malla.renderOrder = -10;
  return { malla, uniforms };
}
