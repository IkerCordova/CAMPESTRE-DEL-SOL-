import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const NI = (g: THREE.BufferGeometry) => (g.index ? g.toNonIndexed() : g);
const junta = (gs: THREE.BufferGeometry[]) => mergeGeometries(gs.map(NI));
function tinte(g: THREE.BufferGeometry, hex: string) {
  const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}

/** Mantel redondo hasta el suelo, con pliegues que nacen en la orilla. */
function mantel() {
  const R = 0.9, H = 0.75, rad = 96;
  const perfil: [number, number, number][] = [[0, H, 0], [0.5, H, 0], [R - 0.03, H, 0], [R, H - 0.02, 0.05], [R + 0.02, H - 0.12, 0.35], [R + 0.06, H * 0.5, 0.75], [R + 0.1, 0.015, 1]];
  const p: number[] = [], uv: number[] = [], idx: number[] = [];
  perfil.forEach(([r, y, f]) => {
    for (let i = 0; i <= rad; i++) {
      const a = (i / rad) * Math.PI * 2;
      const o = f * (0.052 * Math.sin(a * 13) + 0.024 * Math.sin(a * 21 + 1.3) + 0.014 * Math.sin(a * 5));
      p.push(Math.cos(a) * (r + o), y, Math.sin(a) * (r + o)); uv.push(i / rad, y);
    }
  });
  for (let k = 0; k < perfil.length - 1; k++) for (let i = 0; i < rad; i++) {
    const a = k * (rad + 1) + i, b = a + rad + 1; idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

function silla() {
  const g: THREE.BufferGeometry[] = [];
  const palo = (x: number, y: number, z: number, l: number, r = 0.013) => g.push(new THREE.CylinderGeometry(r, r, l, 8).translate(x, y, z));
  const barra = (y: number, z: number, l: number, r = 0.011) => g.push(new THREE.CylinderGeometry(r, r, l, 8).rotateZ(Math.PI / 2).translate(0, y, z));
  for (const x of [-0.18, 0.18]) { palo(x, 0.22, -0.17, 0.44); palo(x, 0.46, 0.19, 0.92, 0.014); }
  barra(0.9, 0.19, 0.4, 0.015); barra(0.78, 0.19, 0.36); barra(0.56, 0.19, 0.36); barra(0.16, -0.17, 0.36); barra(0.16, 0.19, 0.36);
  for (let i = -2; i <= 2; i++) palo(i * 0.06, 0.67, 0.19, 0.22, 0.008);
  const madera = tinte(junta(g), '#7a4a2a');
  const asiento = tinte(NI(new THREE.CylinderGeometry(0.2, 0.2, 0.045, 24).scale(1, 1, 0.98).translate(0, 0.455, 0.01)), '#ece6d8');
  return mergeGeometries([madera, asiento]);
}

function servicio() {
  // plato, servilleta, cubiertos y copa por lugar
  const g: THREE.BufferGeometry[] = [];
  g.push(tinte(NI(new THREE.LatheGeometry([[0, 0.004], [0.085, 0.004], [0.13, 0.017], [0.134, 0.015]].map(([x, y]) => new THREE.Vector2(x, y)), 32)), '#f6f3ec'));
  g.push(tinte(NI(new THREE.BoxGeometry(0.07, 0.012, 0.17).translate(0, 0.014, 0)), '#cf2a1e'));
  g.push(tinte(NI(new THREE.BoxGeometry(0.014, 0.004, 0.19).translate(0.165, 0.003, 0)), '#b9b6ae'));
  g.push(tinte(NI(new THREE.BoxGeometry(0.014, 0.004, 0.19).translate(-0.165, 0.003, 0)), '#b9b6ae'));
  return mergeGeometries(g);
}

function centro() {
  // velas en vaso y bugambilia suelta
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const g: THREE.BufferGeometry[] = [];
  const tonos = ['#c81e63', '#d9367a', '#a3154f', '#e0508c', '#3f5a2a', '#55703a'];
  for (let i = 0; i < 150; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * 0.2, y = 0.03 + (1 - d / 0.22) * 0.12 * r() + 0.02;
    const p = new THREE.CircleGeometry(0.02 + r() * 0.016, 5);
    p.rotateX(-1.2 + r() * 1.6).rotateY(r() * 6).translate(Math.cos(a) * d, y, Math.sin(a) * d);
    g.push(tinte(NI(p), tonos[Math.floor(r() * r() * 6)]));
  }
  return mergeGeometries(g);
}

const manchaRadial = (paradas: [number, string][]) => {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d')!, d = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  paradas.forEach(([o, k]) => d.addColorStop(o, k));
  g.fillStyle = d; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
};

export const MAX_MESAS = 30;
/** Orden en que se ocupan las mesas: del centro hacia afuera. */
const SITIOS = (() => {
  const s: { x: number; z: number; g: number }[] = [];
  for (let f = 0; f < 5; f++) for (let k = 0; k < 6; k++) s.push({ x: 3.2 + k * 3.7 + (f % 2) * 0.9, z: -4.4 - f * 3.5, g: (f * 7 + k * 3) % 6 });
  return s.sort((a, b) => Math.hypot(a.x - 9, (a.z + 9.5) * 1.15) - Math.hypot(b.x - 9, (b.z + 9.5) * 1.15));
})();

export function crearJardin(pasto: THREE.Texture, completo: boolean) {
  const grupo = new THREE.Group();
  const y0 = 0.12;

  pasto.wrapS = pasto.wrapT = THREE.RepeatWrapping; pasto.colorSpace = THREE.SRGBColorSpace; pasto.anisotropy = 8;
  const matPasto = new THREE.MeshStandardMaterial({ map: pasto, roughness: 1 });
  matPasto.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `
      vec3 pa = texture2D(map,vMapUv).rgb; vec3 pb = texture2D(map,vMapUv*.237+.41).rgb; float pm = texture2D(map,vMapUv*.043).g;
      vec3 pc = mix(pa,pb,.35)*(.75+pm*1.5); diffuseColor.rgb *= mix(vec3(dot(pc,vec3(.3,.6,.1))),pc,.72)*vec3(.92,1.,.86);`);
  };
  const suelo = new THREE.Mesh(new THREE.PlaneGeometry(90, 60).rotateX(-Math.PI / 2).translate(6, y0, -30.26), matPasto);
  const uv = suelo.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 52, uv.getY(i) * 35);
  suelo.receiveShadow = true; grupo.add(suelo);

  const tela = new THREE.MeshStandardMaterial({ color: '#f3ebdc', emissive: '#ff9d52', emissiveIntensity: 0, roughness: 0.88, side: THREE.DoubleSide });
  const varios = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide });
  const vidrio = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.08, metalness: 0, transparent: true, opacity: 0.28, depthWrite: false, envMapIntensity: 2 });
  const llama = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb45a').multiplyScalar(2.2), toneMapped: false });
  const inst = (g: THREE.BufferGeometry, m: THREE.Material, n: number, sombra = true) => {
    const k = new THREE.InstancedMesh(g, m, n); k.frustumCulled = false; k.castShadow = sombra; k.receiveShadow = sombra; grupo.add(k); return k;
  };
  const T = inst(mantel(), tela, MAX_MESAS);
  const S = inst(silla(), varios, MAX_MESAS * 10);
  const P = inst(servicio(), varios, MAX_MESAS * 10, false);
  const F = inst(centro(), varios, MAX_MESAS, false);
  const copa = new THREE.LatheGeometry([[0, 0], [0.034, 0.002], [0.006, 0.01], [0.005, 0.09], [0.03, 0.12], [0.04, 0.16], [0.034, 0.21]].map(([a, b]) => new THREE.Vector2(a, b)), 14);
  const V = inst(copa, vidrio, MAX_MESAS * 10, false);
  const L = inst(new THREE.SphereGeometry(0.014, 8, 8).scale(1, 2, 1), llama, MAX_MESAS * 3, false);
  const vaso = inst(new THREE.CylinderGeometry(0.04, 0.035, 0.11, 16, 1, true), vidrio, MAX_MESAS * 3, false);
  const contacto = new THREE.MeshBasicMaterial({ map: manchaRadial([[0, 'rgba(0,0,0,.75)'], [0.55, 'rgba(0,0,0,.6)'], [1, 'rgba(0,0,0,0)']]), transparent: true, depthWrite: false, fog: false });
  const K = inst(new THREE.PlaneGeometry(4.2, 4.2).rotateX(-Math.PI / 2), contacto, MAX_MESAS, false); K.renderOrder = 1;
  const brillo = new THREE.MeshBasicMaterial({ map: manchaRadial([[0, 'rgba(255,170,80,.55)'], [0.35, 'rgba(255,140,60,.2)'], [1, 'rgba(255,120,40,0)']]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const B = inst(new THREE.PlaneGeometry(1.75, 1.75).rotateX(-Math.PI / 2), brillo, MAX_MESAS, false);

  const escala = new Float32Array(MAX_MESAS);
  let meta = 12;
  const m = new THREE.Matrix4(), base = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), e = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  const pon = (k: THREE.InstancedMesh, i: number, x: number, y: number, z: number, giro: number) =>
    k.setMatrixAt(i, m.multiplyMatrices(base, new THREE.Matrix4().compose(v.set(x, y, z), q.setFromAxisAngle(Y, giro), e.set(1, 1, 1))));
  function colocar(i: number) {
    const s = SITIOS[i], k = escala[i];
    base.compose(new THREE.Vector3(s.x, y0, s.z), new THREE.Quaternion().setFromAxisAngle(Y, s.g), new THREE.Vector3(k, k, k));
    pon(T, i, 0, 0, 0, 0); pon(F, i, 0, 0.75, 0, 0); pon(K, i, 0, 0.012, 0, 0); pon(B, i, 0, 0.757, 0, 0);
    for (let j = 0; j < 10; j++) {
      const a = (j / 10) * Math.PI * 2, c = Math.cos(a), z = Math.sin(a), g = Math.PI / 2 - a, n = i * 10 + j;
      const ruido = Math.sin(n * 12.9) * 0.05;
      pon(S, n, c * (1.17 + ruido), 0, z * (1.17 + ruido), g + ruido * 2);
      pon(P, n, c * 0.68, 0.752, z * 0.68, g);
      pon(V, n, Math.cos(a - 0.2) * 0.5, 0.752, Math.sin(a - 0.2) * 0.5, 0);
    }
    for (let j = 0; j < 3; j++) {
      const a = j * 2.09 + 0.4; pon(L, i * 3 + j, Math.cos(a) * 0.27, 0.83, Math.sin(a) * 0.27, 0); pon(vaso, i * 3 + j, Math.cos(a) * 0.27, 0.807, Math.sin(a) * 0.27, 0);
    }
  }
  const todos = [T, S, P, F, V, L, vaso, K, B];
  const subir = () => todos.forEach((k) => (k.instanceMatrix.needsUpdate = true));
  for (let i = 0; i < MAX_MESAS; i++) { escala[i] = i < meta ? 1 : 0; colocar(i); }

  // Series de focos: de la barda a los postes del fondo
  const focos: THREE.Vector3[] = [], cable: THREE.BufferGeometry[] = [], postes: THREE.BufferGeometry[] = [];
  const serie = (a: THREE.Vector3, b: THREE.Vector3, colgado: number) => {
    const pts: THREE.Vector3[] = [], n = 40;
    for (let i = 0; i <= n; i++) { const t = i / n; const p = a.clone().lerp(b, t); p.y -= colgado * 4 * t * (1 - t); pts.push(p); }
    const curva = new THREE.CatmullRomCurve3(pts);
    cable.push(new THREE.TubeGeometry(curva, 40, 0.007, 4));
    const total = Math.floor(curva.getLength() / (completo ? 0.72 : 0.95));
    for (let i = 1; i < total; i++) { const p = curva.getPointAt(i / total); p.y -= 0.085; focos.push(p); }
  };
  const xs = [-1.5, 2.6, 6.7, 10.8, 14.9, 19, 23.1];
  xs.forEach((x, i) => {
    serie(new THREE.Vector3(x, 4.5 - (x < 0 ? 1.4 : 0), -0.36), new THREE.Vector3(x + 0.6, 4.5, -21.6), 0.85 + (i % 3) * 0.14);
    postes.push(new THREE.CylinderGeometry(0.045, 0.055, 4.6, 12).translate(x + 0.6, 2.3 + y0, -21.6));
  });
  for (let i = 0; i < xs.length - 1; i++) serie(new THREE.Vector3(xs[i] + 0.6, 4.5, -21.6), new THREE.Vector3(xs[i + 1] + 0.6, 4.5, -21.6), 0.4);
  // Entrada: una guía de focos de pilar a pilar, lo primero que se ve al abrir el portón
  [-1.6, -4.2, -6.8, -9.4, -12, -14.6].forEach((z, i) => {
    serie(new THREE.Vector3(-11.4, 3.5, z), new THREE.Vector3(-6.2, 3.5, z), 0.2 + (i % 2) * 0.06);
    for (const x of [-11.4, -6.2]) postes.push(new THREE.CylinderGeometry(0.035, 0.045, 3.5, 10).translate(x, 1.75, z));
  });
  const negro = new THREE.MeshStandardMaterial({ color: '#1a1815', roughness: 0.8 });
  grupo.add(new THREE.Mesh(junta(cable), negro));
  const mp = new THREE.Mesh(junta(postes), new THREE.MeshStandardMaterial({ color: '#54402e', roughness: 0.9 })); mp.castShadow = true; grupo.add(mp);
  const matFoco = new THREE.MeshBasicMaterial({ color: '#ffcf87', toneMapped: false });
  const bulbos = inst(new THREE.SphereGeometry(0.034, 10, 8).scale(1, 1.25, 1), matFoco, focos.length, false);
  focos.forEach((p, i) => bulbos.setMatrixAt(i, m.makeTranslation(p)));
  const halo = new THREE.Points(new THREE.BufferGeometry().setFromPoints(focos), new THREE.PointsMaterial({
    size: 0.62, map: manchaRadial([[0, 'rgba(255,214,150,.95)'], [0.12, 'rgba(255,180,95,.42)'], [0.4, 'rgba(255,140,60,.1)'], [1, 'rgba(255,120,40,0)']]),
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  halo.frustumCulled = false; grupo.add(halo);

  // Luz cálida que la serie deja caer sobre las mesas
  const luces = (completo ? [[4, -6], [11.5, -6], [19, -7], [4, -14], [11.5, -14], [19, -15], [-6, -7]] : [[5, -8], [12, -8], [19, -10], [-5, -7]]).map(([x, z]) => {
    const l = new THREE.PointLight('#ffd0a0', 0, 16, 1.7); l.position.set(x, 4.1, z); grupo.add(l); return l;
  });

  const zaguan = new THREE.PointLight('#ffc78e', 0, 15, 1.6); zaguan.position.set(-8.8, 2.9, -3.4);
  const fondo = new THREE.PointLight('#ffc78e', 0, 26, 1.4); fondo.position.set(-8.8, 3.1, -13); grupo.add(zaguan, fondo);

  return {
    grupo,
    fijarMesas(n: number) { meta = Math.min(MAX_MESAS, Math.max(1, n)); },
    /** Crece o recoge mesas; devuelve true mientras haya movimiento. */
    avanzar(dt: number, inmediato: boolean) {
      let vivo = false;
      for (let i = 0; i < MAX_MESAS; i++) {
        const d = i < meta ? 1 : 0; if (escala[i] === d) continue;
        const paso = dt * 4.2, antes = i === 0 || i >= meta || escala[i - 1] > 0.25;
        if (inmediato) escala[i] = d;
        else if (antes) { escala[i] += (d - escala[i]) * Math.min(1, paso * 1.8); if (Math.abs(d - escala[i]) < 0.004) escala[i] = d; }
        colocar(i); vivo = true;
      }
      if (vivo) subir();
      return vivo;
    },
    encender(k: number) {
      luces.forEach((l) => (l.intensity = k * (completo ? 21 : 30)));
      zaguan.intensity = k * 30; fondo.intensity = k * 34; tela.emissiveIntensity = k * 0.085;
      matFoco.color.set('#ffcf87').multiplyScalar(0.35 + k * 1.5);
      halo.material.opacity = k; halo.visible = k > 0.01;
      brillo.opacity = k; llama.color.set('#ffb45a').multiplyScalar(0.6 + k * 1.8);
    },
  };
}
