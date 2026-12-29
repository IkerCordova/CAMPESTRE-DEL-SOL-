import * as THREE from 'three';

function azar(semilla: number) {
  let s = semilla >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Cinta con sección en V: base de ramas y hojas de palma. Largo 1 en +X. */
function cinta(seg: number, ancho: number, caida: (t: number) => number, v: number) {
  const g = new THREE.BufferGeometry();
  const p: number[] = [], n: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, y = caida(t), dy = (caida(Math.min(1, t + 0.02)) - caida(Math.max(0, t - 0.02))) / 0.04;
    for (let j = 0; j < 3; j++) {
      const l = j - 1;
      p.push(t, y + Math.abs(l) * v, l * ancho);
      const nn = new THREE.Vector3(-dy, 1, l * 0.35).normalize(); n.push(nn.x, nn.y, nn.z);
      uv.push(t, 0.5 + l * 0.5);
    }
    if (i < seg) for (let j = 0; j < 2; j++) { const a = i * 3 + j; idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

export interface Arbol { x: number; z: number; alto: number; semilla: number }

export function crearVegetacion(rama: THREE.Texture, uT: { value: number }, arboles: Arbol[], palmas: Arbol[]) {
  const grupo = new THREE.Group();
  const follaje = (color: string, fuerza: number) => {
    const m = new THREE.MeshStandardMaterial({ map: rama, color, alphaTest: 0.32, side: THREE.DoubleSide, roughness: 0.85, alphaToCoverage: true });
    m.onBeforeCompile = (s) => {
      s.uniforms.uT = uT;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float fase = instanceMatrix[3].y*1.3+instanceMatrix[0].x*2.+instanceMatrix[0].z*3.;
          transformed.y += sin(uT*1.1+fase)*${fuerza.toFixed(3)}*position.x*position.x;
          transformed.z += sin(uT*.8+fase*1.7)*${(fuerza * 0.7).toFixed(3)}*position.x*position.x;`);
    };
    m.customProgramCacheKey = () => `follaje${fuerza}`;
    return m;
  };
  const corteza = new THREE.MeshStandardMaterial({ color: '#6b5746', roughness: 0.95 });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), C = new THREE.Color();

  // Araucaria: pisos de 5 a 7 ramas casi horizontales con la punta levantada
  const mats: { m: THREE.Matrix4; c: number }[] = [];
  for (const a of arboles) {
    const r = azar(a.semilla);
    const tronco = new THREE.Mesh(new THREE.CylinderGeometry(0.02, a.alto * 0.017, a.alto, 10).translate(a.x, a.alto / 2, a.z), corteza);
    tronco.castShadow = tronco.receiveShadow = true; grupo.add(tronco);
    let y = a.alto * 0.12, giro = r() * 6;
    while (y < a.alto * 0.985) {
      const t = y / a.alto;
      const largo = a.alto * 0.265 * Math.pow(1 - t, 0.82) * (t < 0.2 ? 0.8 + t : 1) + 0.12;
      const k = 5 + Math.floor(r() * 2.4);
      for (let i = 0; i < k; i++) {
        const L = largo * (0.82 + r() * 0.3);
        E.set((r() - 0.5) * 0.35, giro + (i / k) * Math.PI * 2 + (r() - 0.5) * 0.25, 0.02 + t * 0.42 + (r() - 0.5) * 0.13, 'YXZ');
        const w = Math.min(L, 0.34 + L * 0.30);
        M.compose(new THREE.Vector3(a.x, y + (r() - 0.5) * 0.07, a.z), Q.setFromEuler(E), new THREE.Vector3(L, L, w));
        mats.push({ m: M.clone(), c: 0.75 + r() * 0.4 });
      }
      giro += 0.7; y += a.alto * (0.050 - 0.024 * t) * (0.85 + r() * 0.3);
    }
  }
  const ramas = new THREE.InstancedMesh(cinta(6, 0.5, (t) => -0.12 * Math.sin(t * Math.PI * 0.9) + 0.13 * t * t, 0.045), follaje('#a9bd8c', 0.018), mats.length);
  mats.forEach((k, i) => { ramas.setMatrixAt(i, k.m); ramas.setColorAt(i, C.setScalar(k.c)); });
  ramas.castShadow = ramas.receiveShadow = true; ramas.frustumCulled = false; grupo.add(ramas);

  // Palmas: corona de hojas pinnadas
  const hojas: { m: THREE.Matrix4; c: number }[] = [];
  for (const p of palmas) {
    const r = azar(p.semilla);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, p.alto, 12).translate(p.x, p.alto / 2, p.z), corteza);
    t.castShadow = true; grupo.add(t);
    for (let i = 0; i < 24; i++) {
      const alza = 1.15 - (i / 24) * 1.6, L = 1.9 + r() * 0.5;
      E.set((r() - 0.5) * 0.5, i * 2.4, alza, 'YXZ');
      M.compose(new THREE.Vector3(p.x, p.alto, p.z), Q.setFromEuler(E), new THREE.Vector3(L, L, L * 0.62));
      hojas.push({ m: M.clone(), c: 0.8 + r() * 0.4 });
    }
  }
  const palma = new THREE.InstancedMesh(cinta(9, 0.42, (t) => -0.42 * t * t, -0.09), follaje('#a8c070', 0.035), hojas.length);
  hojas.forEach((k, i) => { palma.setMatrixAt(i, k.m); palma.setColorAt(i, C.setScalar(k.c)); });
  palma.castShadow = true; palma.frustumCulled = false; grupo.add(palma);
  return grupo;
}
