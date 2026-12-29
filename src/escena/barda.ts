import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { MedidaRotulo } from './rotulo';

export const GROSOR = 0.26;
/** Vano del portón, a la izquierda de la barda ondulada. */
export const VANO = { x0: -10.6, x1: -7 };

/** Remate mixtilíneo tomado de la fachada: columpios cóncavos, un escalón y el tramo alto. */
function remate(): THREE.Vector2[] {
  const p = new THREE.Path();
  p.moveTo(VANO.x1, 3.3); p.lineTo(-6.55, 3.3);
  p.bezierCurveTo(-6.45, 2.86, -6.1, 2.8, -5.75, 2.8); p.bezierCurveTo(-5.4, 2.8, -5.0, 2.86, -4.9, 3.3);
  p.lineTo(-4.35, 3.3); p.lineTo(-4.35, 3.58); p.lineTo(-3.95, 3.58); p.lineTo(-3.95, 3.86);
  p.lineTo(-3.1, 3.86); p.lineTo(-3.1, 3.58);
  p.bezierCurveTo(-2.95, 3.0, -2.5, 2.88, -1.9, 2.88); p.lineTo(-0.95, 2.88);
  p.bezierCurveTo(0.0, 2.88, 0.62, 3.35, 0.68, 4.42);
  p.lineTo(0.68, 4.72); p.lineTo(34, 5.35);
  return p.getPoints(14);
}

/** Barre una sección rectangular siguiendo el remate, con ingletes. */
function cornisa(pts: THREE.Vector2[], alto: number, vuelo: number) {
  const fuera: THREE.Vector2[] = [], dentro: THREE.Vector2[] = [];
  const limpio = pts.filter((p, i) => i === 0 || p.distanceTo(pts[i - 1]) > 1e-3);
  limpio.forEach((p, i) => {
    const a = limpio[Math.max(0, i - 1)], b = limpio[Math.min(limpio.length - 1, i + 1)];
    const n1 = i > 0 ? new THREE.Vector2(-(p.y - a.y), p.x - a.x).normalize() : null;
    const n2 = i < limpio.length - 1 ? new THREE.Vector2(-(b.y - p.y), b.x - p.x).normalize() : null;
    const n = (n1 ?? n2!).clone().add(n2 ?? n1!).normalize();
    const k = 1 / Math.max(0.5, n.dot(n1 ?? n2!));
    fuera.push(p.clone().addScaledVector(n, alto * k)); dentro.push(p.clone().addScaledVector(n, -0.035 * k));
  });
  const s = new THREE.Shape([...fuera, ...dentro.reverse()]);
  const g = new THREE.ExtrudeGeometry(s, { depth: GROSOR + vuelo * 2, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 });
  return g.translate(0, 0, -GROSOR - vuelo);
}

export interface UniformesBarda {
  uA: { value: THREE.Texture | null }; uB: { value: THREE.Texture | null };
  uCaja: { value: THREE.Vector4 }; uMano: { value: number };
}

export function materialBarda(enjarre: THREE.Texture, u: UniformesBarda, base = '#b9704c') {
  const m = new THREE.MeshStandardMaterial({ color: base, roughness: 0.93, metalness: 0 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, { uEnj: { value: enjarre } });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMundo; varying vec3 vNm;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMundo=(modelMatrix*vec4(position,1.)).xyz; vNm=mat3(modelMatrix)*normal;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', /* glsl */ `#include <common>
        varying vec3 vMundo; varying vec3 vNm; uniform sampler2D uEnj,uA,uB; uniform vec4 uCaja; uniform float uMano;
        vec3 gEnj; float gPint;`)
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
        vec2 w = abs(vNm.x)>.7 ? vMundo.zy : (abs(vNm.y)>.7 ? vMundo.xz : vMundo.xy);
        gEnj = texture2D(uEnj, w*.46).rgb;
        float macro = texture2D(uEnj, w*.071+.37).b, medio = texture2D(uEnj, w*.19+.11).b;
        float chorro = texture2D(uEnj, vec2(w.x*.43, w.y*.028)).b;
        // enjarre pintado hace años: manchas, chorreaduras y poros
        diffuseColor.rgb *= .80 + .62*(macro-.32)*.9 + .30*(medio-.5);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(.60,.52,.50), smoothstep(.55,.80,chorro)*.55*smoothstep(1.2,4.6,vMundo.y));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62,.48,.38), smoothstep(.62,.80,medio)*.20);
        diffuseColor.rgb *= .74+.52*gEnj.b;
        // zócalo más oscuro y raya de cal que baja a escalones con la calle
        float esc = floor(w.x/3.1); float yz = 1.02 + .035*sin(esc*2.7) - .022*esc*.35;
        float filo = (gEnj.b-.5)*.10 + (medio-.5)*.06;
        float zoc = 1.-smoothstep(-.012,.012, vMundo.y-yz+filo*.4);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(.74,.60,.56), zoc);
        float raya = smoothstep(.055,.04,abs(vMundo.y-yz-.05+filo*.5))*smoothstep(.30,.46,medio+gEnj.b*.35-.12);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62,.60,.55), raya*.85);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.20,.15,.12), smoothstep(.55,.0,vMundo.y+(medio-.5)*.6)*.45);
        // rótulo
        gPint = 0.;
        vec2 q = (vMundo.xy-uCaja.xy)/uCaja.zw;
        if(vNm.z>.6){
          vec2 b = (min(q,1.-q))*uCaja.zw; float orilla = min(b.x,b.y);
          float brocha = texture2D(uEnj, vec2(w.x*.05,w.y*.9)).b;
          float dentro = smoothstep(.0,.028, orilla+(brocha-.5)*.16+(gEnj.b-.5)*.05-.012);
          float frente = uMano*1.24-.12;
          float paso = smoothstep(.0,.035, frente - q.x - (brocha-.5)*.22 - .035*sin(q.y*19.));
          vec3 tinta = mix(texture2D(uA,q).rgb, texture2D(uB,q).rgb, paso);
          float gasto = smoothstep(.60,.76,medio*.55+gEnj.b*.45);
          gPint = dentro*(1.-gasto*mix(.6,.13,smoothstep(.05,.35,orilla)));
          tinta *= .84+.30*(brocha-.32)+.22*(macro-.45);
          diffuseColor.rgb = mix(diffuseColor.rgb, tinta*(.80+.38*gEnj.b), gPint);
        }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(.95,.74,gPint);')
      .replace('#include <normal_fragment_maps>', /* glsl */ `#include <normal_fragment_maps>
        vec2 e = (gEnj.rg*2.-1.)*mix(1.,.72,gPint);
        vec3 tx = normalize((viewMatrix*vec4(abs(vNm.x)>.7?vec3(0.,0.,1.):vec3(1.,0.,0.),0.)).xyz);
        vec3 ty = normalize((viewMatrix*vec4(abs(vNm.y)>.7?vec3(0.,0.,1.):vec3(0.,1.,0.),0.)).xyz);
        normal = normalize(normal + tx*e.x + ty*e.y);`);
  };
  return m;
}

export function crearBarda(enjarre: THREE.Texture, u: UniformesBarda) {
  const grupo = new THREE.Group();
  const top = remate();
  const forma = new THREE.Shape([new THREE.Vector2(VANO.x1, -0.3), ...top.slice(), new THREE.Vector2(34, -0.3)]);
  const muro = new THREE.ExtrudeGeometry(forma, { depth: GROSOR, bevelEnabled: false }).translate(0, 0, -GROSOR);

  const alturaEn = (x: number) => {
    for (let i = 1; i < top.length; i++) if (top[i].x >= x && top[i - 1].x < x) {
      const t = (x - top[i - 1].x) / (top[i].x - top[i - 1].x || 1);
      return top[i - 1].y + (top[i].y - top[i - 1].y) * t;
    }
    return top[0].y;
  };
  const partes: THREE.BufferGeometry[] = [muro.toNonIndexed()];
  const pilastra = (x: number, ancho = 0.34, saliente = 0.03) => {
    const h = alturaEn(x) + 0.3;
    partes.push(new THREE.BoxGeometry(ancho, h - 0.02, GROSOR + saliente * 2).translate(x, h / 2 - 0.3, -GROSOR / 2).toNonIndexed());
  };
  [-6.78, -4.62, -3.52, 0.9, 5.55, 10.2, 14.85, 19.5, 24.2].forEach((x) => pilastra(x));
  // pilar y barda baja al otro lado del portón
  partes.push(new THREE.BoxGeometry(0.5, 3.4, 0.5).translate(VANO.x0 - 0.25, 1.4, -GROSOR / 2).toNonIndexed());
  const matBarda = materialBarda(enjarre, u);
  const cuerpo = new THREE.Mesh(mergeGeometries(partes), matBarda);
  cuerpo.castShadow = cuerpo.receiveShadow = true;
  const baja = new THREE.Mesh(new THREE.BoxGeometry(30, 2.75, 0.24).translate(VANO.x0 - 15.5, 1.07, -GROSOR / 2), materialBarda(enjarre, u, '#94503c'));
  baja.castShadow = baja.receiveShadow = true;

  const oscuro = new THREE.MeshStandardMaterial({ color: '#4a2a20', roughness: 0.82 });
  const tapas = [
    cornisa(top, 0.085, 0.07),
    new THREE.BoxGeometry(0.62, 0.1, 0.62).translate(VANO.x0 - 0.25, 3.15, -GROSOR / 2).toNonIndexed(),
    new THREE.BoxGeometry(30, 0.08, 0.38).translate(VANO.x0 - 15.5, 2.48, -GROSOR / 2).toNonIndexed(),
  ].map((g) => (g.index ? g.toNonIndexed() : g));
  const cor = new THREE.Mesh(mergeGeometries(tapas), oscuro);
  cor.castShadow = cor.receiveShadow = true;

  // esferas de cantera
  const cantera = new THREE.MeshStandardMaterial({ color: '#b59a86', roughness: 0.95 });
  const bola: THREE.BufferGeometry[] = [];
  const pos = (x: number, r: number) => {
    const y = alturaEn(x) + 0.08;
    bola.push(new THREE.CylinderGeometry(r * 0.55, r * 0.8, r * 0.5, 20).translate(x, y + r * 0.22, -GROSOR / 2));
    bola.push(new THREE.SphereGeometry(r, 28, 20).translate(x, y + r * 1.32, -GROSOR / 2));
  };
  pos(-6.78, 0.15); pos(-3.52, 0.15); [5.55, 14.85, 24.2].forEach((x) => pos(x, 0.19));
  const esferas = new THREE.Mesh(mergeGeometries(bola), cantera);
  esferas.castShadow = esferas.receiveShadow = true;

  grupo.add(cuerpo, baja, cor, esferas);
  return grupo;
}

/** Portón metálico de dos hojas; devuelve los pivotes para abrirlo. */
export function crearPorton() {
  const metal = new THREE.MeshStandardMaterial({ color: '#6b6a5f', roughness: 0.55, metalness: 0.55 });
  const w = (VANO.x1 - VANO.x0) / 2 - 0.02, h = 2.95;
  const hoja = (lado: 1 | -1) => {
    const g: THREE.BufferGeometry[] = [new THREE.BoxGeometry(w, h, 0.025)];
    const marco = (x: number, y: number, a: number, b: number) => g.push(new THREE.BoxGeometry(a, b, 0.07).translate(x, y, 0));
    marco(0, h / 2 - 0.04, w, 0.08); marco(0, -h / 2 + 0.04, w, 0.08); marco(0, -0.35, w, 0.07);
    marco(-w / 2 + 0.04, 0, 0.08, h); marco(w / 2 - 0.04, 0, 0.08, h);
    for (let i = 1; i < 9; i++) g.push(new THREE.BoxGeometry(0.022, h - 0.1, 0.045).translate(-w / 2 + (w * i) / 9, 0, 0));
    g.push(new THREE.CylinderGeometry(0.016, 0.016, 0.42, 12).translate(lado * (w / 2 - 0.12), -0.1, 0.09));
    const m = new THREE.Mesh(mergeGeometries(g.map((k) => k.toNonIndexed())), metal);
    m.position.set((lado * w) / 2, h / 2 + 0.12, 0);
    m.castShadow = m.receiveShadow = true;
    const pivote = new THREE.Group();
    pivote.position.set(lado === 1 ? VANO.x0 : VANO.x1, 0, -GROSOR / 2);
    pivote.add(m);
    return pivote;
  };
  return { izq: hoja(1), der: hoja(-1) };
}

export const cajaDe = (m: MedidaRotulo) => new THREE.Vector4(m.x, m.y, m.ancho, m.alto);
