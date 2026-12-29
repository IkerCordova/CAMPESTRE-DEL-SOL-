import * as THREE from 'three';
import enjarreUrl from './tex/enjarre.webp';
import asfaltoUrl from './tex/asfalto.webp';
import pastoUrl from './tex/pasto.webp';
import ramaUrl from './tex/rama.webp';
import nubesUrl from './tex/nubes.webp';
import { crearCielo, luzPara, type Luz } from './cielo';
import { cajaDe, crearBarda, crearPorton, type UniformesBarda } from './barda';
import { crearVegetacion } from './vegetacion';
import { crearJardin } from './jardin';
import { MEDIDAS, pintarEvento, pintarMarca, type DatosRotulo } from './rotulo';
import { TOMAS, tomaEn } from './camara';

export interface Opciones {
  /** Sin animación: cada cambio produce un solo cuadro en su estado final. */
  quieto: boolean;
  /** Bloquea la calidad máxima (capturas). */
  fija: boolean;
}

const { clamp, lerp, damp, smoothstep, degToRad } = THREE.MathUtils;

export class Escena {
  private r: THREE.WebGLRenderer;
  private escena = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera(40, 1, 0.1, 260);
  private cielo!: ReturnType<typeof crearCielo>;
  private jardin!: ReturnType<typeof crearJardin>;
  private porton = crearPorton();
  private solar = new THREE.DirectionalLight('#fff', 3);
  private pmrem: THREE.PMREMGenerator;
  private entorno: THREE.WebGLRenderTarget | null = null;
  private escenaCielo = new THREE.Scene();
  private luz: Luz = { cenit: new THREE.Color(), horizonte: new THREE.Color(), opuesto: new THREE.Color(), luz: new THREE.Color(), intensidad: 1, exposicion: 1 };
  private uT = { value: 0 };
  private uBarda: UniformesBarda = { uA: { value: null }, uB: { value: null }, uCaja: { value: new THREE.Vector4() }, uMano: { value: 0 } };
  private lienzos = [document.createElement('canvas'), document.createElement('canvas')];
  private rotulos: THREE.CanvasTexture[] = [];
  private compacto: boolean;
  private modo: 'ancho' | 'angosto' = 'ancho';

  // Estado: metas que fija la interfaz y valores amortiguados
  private meta = { p: 0, elev: 14, mano: 0, px: 0, py: 0 };
  private val = { p: 0, elev: 14, mano: 0, px: 0, py: 0 };
  private elevHorneada = 999;
  private datos: DatosRotulo = { nombres: '', tipo: 'Boda', dia: '', puesta: '' };
  private toma: number[] = [];
  private activa = false;
  private visible = true;
  private cuadro = 0;
  private antes = 0;
  private pendiente = true;
  private dpr = 1;
  private lentos = 0;
  private cuentas = 0;
  private viento = true;
  private muerto = false;

  constructor(private lienzo: HTMLCanvasElement, private op: Opciones) {
    this.r = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
    this.r.toneMapping = THREE.NeutralToneMapping;
    this.r.shadowMap.enabled = true;
    this.r.shadowMap.type = THREE.PCFShadowMap;
    this.r.shadowMap.autoUpdate = false;
    this.pmrem = new THREE.PMREMGenerator(this.r);
    this.compacto = Math.min(innerWidth, innerHeight) < 700 || (navigator.hardwareConcurrency ?? 8) <= 4 && !op.fija;
    lienzo.addEventListener('webglcontextlost', this.perdido);
  }

  private perdido = (e: Event) => { e.preventDefault(); this.pausar(true); this.lienzo.dispatchEvent(new CustomEvent('escena:caida', { bubbles: true })); };

  async cargar() {
    const L = new THREE.TextureLoader();
    const [enj, asf, pas, ram, nub] = await Promise.all([enjarreUrl, asfaltoUrl, pastoUrl, ramaUrl, nubesUrl].map((u) => L.loadAsync(u)));
    await Promise.all([document.fonts.load('900 100px "Londrina Solid"', 'ÑÁ09a'), document.fonts.load('400 100px "Londrina Solid"', 'ÑÁ09a')]);
    if (this.muerto) return;
    const aniso = Math.min(8, this.r.capabilities.getMaxAnisotropy());
    for (const t of [enj, asf, nub]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; }
    ram.colorSpace = THREE.SRGBColorSpace; ram.anisotropy = 4;

    this.cielo = crearCielo(nub);
    this.escena.add(this.cielo.malla);
    const copia = new THREE.Mesh(this.cielo.malla.geometry, this.cielo.malla.material); copia.frustumCulled = false;
    this.escenaCielo.add(copia);
    this.escena.fog = new THREE.Fog('#ccc', 45, 150);

    this.rotulos = this.lienzos.map((c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; });
    this.uBarda.uA.value = this.rotulos[0]; this.uBarda.uB.value = this.rotulos[1];

    this.escena.add(crearBarda(enj, this.uBarda), this.porton.izq, this.porton.der);
    this.calle(asf, enj);
    this.escena.add(crearVegetacion(ram, this.uT,
      [
        { x: -4.0, z: -2.6, alto: 11, semilla: 11 }, { x: -0.2, z: -5.2, alto: 8.8, semilla: 23 },
        { x: 25.5, z: -14, alto: 9.5, semilla: 5 }, { x: -13, z: -25, alto: 10, semilla: 8 },
        // Al otro lado de la calle, fuera de cuadro: solo pone su sombra en la barda
        { x: 15.2, z: 19.5, alto: 9.2, semilla: 31 },
      ],
      [{ x: 8.6, z: -1.9, alto: 5.0, semilla: 3 }, { x: 11.2, z: -2.0, alto: 5.7, semilla: 9 }, { x: 24.8, z: -2.6, alto: 5.2, semilla: 14 }, { x: -11.5, z: -9, alto: 4.6, semilla: 17 }]));
    this.jardin = crearJardin(pas, !this.compacto);
    this.escena.add(this.jardin.grupo);

    const s = this.solar;
    s.castShadow = true; s.shadow.mapSize.setScalar(this.compacto ? 1536 : 3072);
    Object.assign(s.shadow.camera, { left: -22, right: 22, top: 15, bottom: -15, near: 1, far: 90 });
    s.shadow.bias = -0.0004; s.shadow.normalBias = 0.035; s.shadow.radius = 2.5;
    s.target.position.set(4, 1.5, -3);
    this.escena.add(s, s.target);

    this.medir();
    this.val = { ...this.meta };
    this.pintar(0); this.pintar(1);
  }

  private calle(asf: THREE.Texture, enj: THREE.Texture) {
    const mundo = (color: string, tex: THREE.Texture, esc: number, rugosidad: number, extra = '') => {
      const m = new THREE.MeshStandardMaterial({ color, roughness: rugosidad });
      m.onBeforeCompile = (s) => {
        s.uniforms.uTex = { value: tex }; s.uniforms.uMan = { value: enj };
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMundo;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMundo=(modelMatrix*vec4(position,1.)).xyz;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMundo; uniform sampler2D uTex,uMan; vec3 gT;')
          .replace('#include <color_fragment>', `#include <color_fragment>
            vec3 nn = abs(normalize(cross(dFdx(vMundo),dFdy(vMundo)))); vec2 wq = nn.y>.6 ? vMundo.xz : (nn.z>.6 ? vMundo.xy : vMundo.zy);
            gT = texture2D(uTex,wq*${esc.toFixed(2)}).rgb; float mm = texture2D(uMan,wq*.09).b, mg = texture2D(uMan,wq*.021+.3).b;
            diffuseColor.rgb *= (.45+gT.b*1.15)*(.62+mm*.76)*(.7+mg*.6); ${extra}`)
          .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
            normal = normalize(normal + (viewMatrix*vec4((gT.r*2.-1.)*.8,0.,-(gT.g*2.-1.)*.8,0.)).xyz);`);
      };
      m.customProgramCacheKey = () => color + esc;
      return m;
    };
    const via = new THREE.Mesh(new THREE.PlaneGeometry(160, 60).rotateX(-Math.PI / 2).translate(0, -0.1, 31.2), mundo('#8f8d8a', asf, 0.62, 0.93));
    const cemento = mundo('#a9a59c', enj, 0.5, 0.9, 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.60,.59,.56), smoothstep(1.02,1.1,vMundo.z)*smoothstep(.40,.56,mm+gT.b*.25-.1)*.8);');
    const banqueta = new THREE.Mesh(new THREE.BoxGeometry(160, 0.32, 1.25).translate(0, -0.05, 0.625), cemento);
    const entrada = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.06, 6).translate(-8.8, 0.095, -3), cemento);
    for (const m of [via, banqueta, entrada]) { m.receiveShadow = true; this.escena.add(m); }
    // cables de luz
    const cable = new THREE.MeshBasicMaterial({ color: '#1d1d1f' });
    for (const [y0, y1, z] of [[8.6, 7.2, 1.6], [8.2, 6.9, 1.9]]) {
      const pts = Array.from({ length: 24 }, (_, i) => { const t = i / 23; return new THREE.Vector3(-45 + t * 90, lerp(y1, y0, t) - 1.4 * 4 * t * (1 - t), z); });
      this.escena.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.012, 4), cable));
    }
  }

  // ── Entradas desde la interfaz ─────────────────────────────────────────────
  recorrido(p: number) { this.meta.p = p; this.pide(); }
  sol(elev: number) { this.meta.elev = elev; this.pide(); }
  puntero(x: number, y: number) { this.meta.px = x; this.meta.py = y; }
  mesas(n: number) { this.jardin?.fijarMesas(n); this.pide(); }
  mostrarEvento(si: boolean) { this.meta.mano = si ? 1 : 0; this.pide(); }
  evento(d: DatosRotulo) { this.datos = d; if (this.rotulos.length) { this.pintar(1); this.pide(); } }
  pausar(si: boolean) { this.visible = !si; if (!si) this.pide(); }

  private pintar(i: 0 | 1) {
    const m = MEDIDAS[this.modo];
    if (i === 0) pintarMarca(this.lienzos[0], m); else pintarEvento(this.lienzos[1], m, this.datos);
    const t = this.rotulos[i];
    const [w, h] = (t.userData.tam as number[]) ?? [];
    if (w !== this.lienzos[i].width || h !== this.lienzos[i].height) { t.dispose(); t.userData.tam = [this.lienzos[i].width, this.lienzos[i].height]; }
    t.needsUpdate = true;
  }

  medir = () => {
    const w = this.lienzo.clientWidth || innerWidth, h = this.lienzo.clientHeight || innerHeight;
    const modo = w / h < 0.95 ? 'angosto' : 'ancho';
    this.dpr = Math.min(devicePixelRatio || 1, this.compacto ? 1.5 : 2);
    this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false);
    this.cam.aspect = w / h;
    if (modo !== this.modo || this.uBarda.uCaja.value.z === 0) {
      this.modo = modo; this.uBarda.uCaja.value.copy(cajaDe(MEDIDAS[modo]));
      if (this.rotulos.length) { this.pintar(0); this.pintar(1); }
    }
    this.pide();
  };

  // ── Cuadro ─────────────────────────────────────────────────────────────────
  iniciar() { this.activa = true; this.pide(); }
  private pide() {
    this.pendiente = true;
    if (this.activa && this.visible && !this.cuadro) { this.antes = performance.now(); this.cuadro = requestAnimationFrame(this.paso); }
  }

  private paso = (ahora: number) => {
    this.cuadro = 0;
    if (!this.activa || !this.visible || this.muerto) return;
    const dt = Math.min(0.05, Math.max(0.001, (ahora - this.antes) / 1000));
    if (!this.op.fija && !this.op.quieto) this.vigilar(ahora - this.antes);
    this.antes = ahora;
    const v = this.val, m = this.meta;
    let vivo = false;
    if (this.op.quieto) Object.assign(v, m);
    else for (const [k, l] of [['p', 5.5], ['elev', 5], ['mano', 2.6], ['px', 3], ['py', 3]] as const) {
      v[k] = damp(v[k], m[k], l, dt);
      if (Math.abs(v[k] - m[k]) < 0.0004) v[k] = m[k]; else vivo = true;
    }
    if (this.jardin.avanzar(dt, this.op.quieto)) { vivo = true; this.r.shadowMap.needsUpdate = true; }
    if (!this.op.quieto) this.uT.value += dt;
    this.cielo.uniforms.uT.value = this.uT.value;
    this.dibujar();
    this.pendiente = false;
    const seguir = vivo || (this.viento && !this.op.quieto) || this.pendiente;
    if (seguir) this.cuadro = requestAnimationFrame(this.paso);
  };

  /** Si el equipo no llega, baja resolución; si aún no llega, detiene el viento y solo dibuja al interactuar. */
  private vigilar(ms: number) {
    if (ms > 400) return;
    this.cuentas++; if (ms > 26) this.lentos++;
    if (this.cuentas < 50) return;
    if (this.lentos > 28) {
      if (this.dpr > 0.85) { this.dpr = Math.max(0.8, this.dpr * 0.78); this.r.setPixelRatio(this.dpr); }
      else this.viento = false;
    }
    this.cuentas = this.lentos = 0;
  }

  private iluminar(elev: number) {
    const l = luzPara(elev, this.luz), u = this.cielo.uniforms;
    u.uCenit.value.copy(l.cenit); u.uHor.value.copy(l.horizonte); u.uAnti.value.copy(l.opuesto); u.uLuz.value.copy(l.luz);
    // El sol cae frente a la barda y a la derecha: luz rasante que marca el enjarre
    const az = degToRad(50 - elev * 0.35), e = degToRad(elev);
    const dir = new THREE.Vector3(Math.sin(az) * Math.cos(e), Math.sin(e), Math.cos(az) * Math.cos(e));
    u.uSol.value.copy(dir); u.uFuerza.value = smoothstep(elev, -7, 3) * 0.9 + 0.1; u.uEstrellas.value = smoothstep(-elev, 5, 12);
    u.uSuelo.value.copy(l.opuesto).multiplyScalar(0.35);
    this.solar.color.copy(l.luz); this.solar.intensity = l.intensidad;
    const sd = dir.clone(); sd.y = Math.max(sd.y, 0.03); this.solar.position.copy(this.solar.target.position).addScaledVector(sd.normalize(), 45);
    this.r.toneMappingExposure = l.exposicion;
    (this.escena.fog as THREE.Fog).color.copy(l.opuesto).lerp(l.horizonte, 0.4);
    this.escena.environmentIntensity = 0.95;
    const nuevo = this.pmrem.fromScene(this.escenaCielo, 0, 0.1, 10, { size: 64 });
    this.escena.environment = nuevo.texture; this.entorno?.dispose(); this.entorno = nuevo;
    this.r.shadowMap.needsUpdate = true;
    this.elevHorneada = elev;
  }

  private encuadrar(w: number, h: number) {
    const v = this.val;
    const [x, y, z, a, b, c, fov, dx, dy] = tomaEn(TOMAS[this.modo], v.p, this.toma);
    const s = v.p > 2.2 && v.p < 2.9 ? 0.15 : 0.45;
    this.cam.position.set(x + v.px * s, y - v.py * s * 0.35, z);
    this.cam.fov = fov; this.cam.aspect = w / h;
    this.cam.setViewOffset(w, h, dx * w, dy * h, w, h);
    this.cam.lookAt(a, b, c);
  }

  private dibujar() {
    const v = this.val;
    if (Math.abs(v.elev - this.elevHorneada) > (v.elev === this.meta.elev ? 0.0001 : 0.12)) this.iluminar(v.elev);
    this.uBarda.uMano.value = v.mano;
    const abre = smoothstep(v.p, 1.72, 2.3) * 1.72;
    if (this.porton.izq.rotation.y !== abre) { this.porton.izq.rotation.y = abre; this.porton.der.rotation.y = -abre * 0.96; this.r.shadowMap.needsUpdate = true; }
    this.jardin.encender(clamp(smoothstep(-v.elev, -1.5, 4), 0, 1));
    this.jardin.grupo.visible = v.p > 1.02;
    this.encuadrar(this.lienzo.clientWidth || innerWidth, this.lienzo.clientHeight || innerHeight);
    this.r.render(this.escena, this.cam);
  }

  /** Retrata la barda rotulada en formato vertical para compartir. */
  async retrato(w = 1080, h = 1350): Promise<Blob | null> {
    const g = { modo: this.modo, v: { ...this.val } };
    this.modo = 'angosto'; this.uBarda.uCaja.value.copy(cajaDe(MEDIDAS.angosto)); this.pintar(1);
    this.val = { ...this.val, p: 1, mano: 1.1, px: 0, py: 0, elev: Math.max(this.val.elev, 3) };
    this.r.setPixelRatio(1); this.r.setSize(w, h, false);
    this.iluminar(this.val.elev); this.jardin.grupo.visible = false; this.uBarda.uMano.value = 1.1;
    this.cam.aspect = w / h; this.cam.fov = 38; this.cam.position.set(4.4, 1.9, 11.2); this.cam.setViewOffset(w, h, 0, -0.02 * h, w, h); this.cam.lookAt(3.7, 2.5, 0);
    this.r.render(this.escena, this.cam);
    const blob = await new Promise<Blob | null>((ok) => this.lienzo.toBlob(ok, 'image/jpeg', 0.92));
    this.modo = g.modo; this.val = g.v; this.uBarda.uCaja.value.copy(cajaDe(MEDIDAS[g.modo])); this.elevHorneada = 999;
    this.medir(); this.pintar(0); this.pintar(1); this.pide();
    return blob;
  }

  destruir() {
    this.muerto = true; this.activa = false; cancelAnimationFrame(this.cuadro);
    this.lienzo.removeEventListener('webglcontextlost', this.perdido);
    this.escena.traverse((o) => {
      const m = o as THREE.Mesh; m.geometry?.dispose();
      for (const k of Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) {
        for (const x of Object.values(k)) if (x instanceof THREE.Texture) x.dispose();
        k.dispose();
      }
    });
    this.rotulos.forEach((t) => t.dispose()); this.entorno?.dispose(); this.pmrem.dispose(); this.r.dispose();
  }
}
