/* THE WORLD OF RISK & CONTROL
   A foggy valley the visitor travels through as they scroll. It starts in black and white
   (an organization before effective controls) and regains its colour section by section.
   Five monuments in a clearing stand for the five pillars of Khalid's expertise. */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { fbm, rng, simplex } from "./noise";
import { CosoCube } from "./Coso";

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/* the trail winds through the valley */
export const pathX = (z: number) => 7 * Math.sin(z * 0.035) + 3.5 * Math.sin(z * 0.011 + 1.3);
const Z0 = 40, Z1 = -255;

/* camera stops for each section, as positions along the trail (0..1) */
export const KEYS = { intro: 0, about: 0.1, journey: 0.2, expertise: 0.455, cases: 0.47, method: 0.62, frameworks: 0.8, contact: 0.9, end: 1 };
const T_PILLARS = 0.462; // camera stop in front of the clearing

export type PillarInfo = { hue: string };

export class World {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(42, 1, 0.1, 600);
  private rt: THREE.WebGLRenderTarget;
  private post: { scene: THREE.Scene; cam: THREE.OrthographicCamera; mat: THREE.ShaderMaterial };
  private curve: THREE.CatmullRomCurve3;
  private clock = new THREE.Timer();
  private grassMat!: THREE.MeshLambertMaterial;
  private grassUniforms = { uTime: { value: 0 } };
  private sky!: THREE.ShaderMaterial;
  private skyMesh!: THREE.Mesh;
  private fog: THREE.FogExp2;
  private hemi: THREE.HemisphereLight;
  private sun: THREE.DirectionalLight;
  private flies!: THREE.ShaderMaterial;
  private mist!: THREE.ShaderMaterial;
  private pillars: { root: THREE.Group; mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial; edge: THREE.LineSegments; hue: THREE.Color; base: THREE.Vector3; glow: number; lift: number }[] = [];
  private pillarLight = new THREE.PointLight(0xffffff, 0, 26, 1.6);
  coso!: CosoCube;
  private cosoVis = 0;
  private cosoPos = new THREE.Vector3();
  private cosoInit = false;
  private clearing = new THREE.Vector3();
  private ray = new THREE.Raycaster();
  private ndc = new THREE.Vector2(9, 9);

  // driven from the page
  t = 0; private tc = 0;
  sat = 0; private satc = 0;
  mx = 0; my = 0; private mxc = 0; private myc = 0;
  interactive = false;
  selected = -1; hovered = -1;
  onHover?: (i: number) => void;
  onSelect?: (i: number) => void;
  private reduce: boolean;
  private mobile: boolean;
  private raf = 0;
  private lowFps = 0;

  constructor(private canvas: HTMLCanvasElement, opts: { reduce: boolean; pillars: PillarInfo[] }) {
    this.reduce = opts.reduce;
    this.mobile = Math.min(innerWidth, innerHeight) < 700 || matchMedia("(pointer: coarse)").matches;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, this.mobile ? 1.5 : 1.75));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    this.rt = new THREE.WebGLRenderTarget(4, 4, { samples: 4, type: THREE.HalfFloatType });
    this.post = this.makePost();

    // trail
    const pts: THREE.Vector3[] = [];
    for (let z = Z0; z >= Z1; z -= 8) pts.push(new THREE.Vector3(pathX(z), 0, z));
    this.curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
    const c = this.curve.getPointAt(T_PILLARS), tan = this.curve.getTangentAt(T_PILLARS);
    c.addScaledVector(tan, 17);
    this.clearing.set(c.x, 0, c.z);
    this.clearing.y = this.height(c.x, c.z);

    this.fog = new THREE.FogExp2(0x1b211c, 0.03);
    this.scene.fog = this.fog;
    this.hemi = new THREE.HemisphereLight(0xc9d6c2, 0x17251b, 0.9);
    this.sun = new THREE.DirectionalLight(0xfff1d6, 1.2);
    this.sun.position.set(-40, 60, -120);
    this.scene.add(this.hemi, this.sun, this.pillarLight);

    this.buildSky();
    this.buildTerrain();
    this.buildGrass();
    this.buildTrees();
    this.buildRocks();
    this.buildPillars(opts.pillars);
    this.buildFlies();
    this.buildMist();

    // the glass COSO cube that assembles as the visitor scrolls
    const pm = new THREE.PMREMGenerator(this.renderer);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
    this.coso = new CosoCube(env);
    this.scene.add(this.coso.group);
    (document.fonts?.ready ?? Promise.resolve()).then(() => this.coso.buildLabels());

    addEventListener("resize", this.resize);
    addEventListener("pointermove", this.onMove, { passive: true });
    addEventListener("click", this.onClick);
    this.resize();
    this.loop();
  }

  /* ---------- terrain shape ---------- */
  height(x: number, z: number) {
    const d = Math.abs(x - pathX(z));
    const hills = fbm(x * 0.012, z * 0.012) * 9 + fbm(x * 0.045, z * 0.045, 3) * 1.6;
    const walls = Math.pow(smooth(8, 120, d), 1.4) * 34 + smooth(30, 160, d) * fbm(x * 0.006 + 9, z * 0.006, 3) * 26;
    let h = hills * smooth(3, 40, d) + walls + fbm(x * 0.08, z * 0.08, 2) * 0.35;
    const cd = Math.hypot(x - this.clearing.x, z - this.clearing.z);
    if (this.clearing.z) h = lerp(this.groundAt(this.clearing.x, this.clearing.z), h, smooth(10, 26, cd));
    return h;
  }
  private groundAt(x: number, z: number) { return fbm(x * 0.045, z * 0.045, 3) * 0.6; }

  private buildSky() {
    this.sky = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { uDawn: { value: 0 } },
      vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: `
        varying vec3 vP; uniform float uDawn;
        void main(){
          float h = clamp(vP.y, -0.2, 1.0);
          vec3 night0 = vec3(0.105,0.13,0.11), night1 = vec3(0.06,0.075,0.065);
          vec3 day0 = vec3(0.62,0.44,0.20), day1 = vec3(0.07,0.20,0.25);
          vec3 horizon = mix(night0, day0, uDawn), top = mix(night1, day1, uDawn);
          vec3 col = mix(horizon, top, smoothstep(0.0, 0.55, h));
          // low sun glow toward the end of the valley
          float g = pow(max(dot(vP, normalize(vec3(-0.25,0.12,-1.0))), 0.0), 40.0);
          col += g * mix(vec3(0.08), vec3(1.4,0.8,0.32), uDawn);
          col += pow(max(dot(vP, normalize(vec3(-0.25,0.12,-1.0))), 0.0), 4.0) * vec3(0.25,0.16,0.05) * uDawn;
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }`
    });
    const m = new THREE.Mesh(new THREE.SphereGeometry(380, 32, 16), this.sky);
    m.renderOrder = -1;
    m.frustumCulled = false;
    this.skyMesh = m;
    this.scene.add(m);
  }

  private buildTerrain() {
    const W = 560, D = 520, seg = this.mobile ? 180 : 260;
    const g = new THREE.PlaneGeometry(W, D, seg, seg);
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0, -105);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const col = new Float32Array(pos.count * 3);
    const deep = new THREE.Color("#17251B"), moss = new THREE.Color("#3d5c37"), stone = new THREE.Color("#5b5f58"), tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const h = this.height(x, z);
      pos.setY(i, h);
      const d = Math.abs(x - pathX(z));
      const n = simplex(x * 0.05, z * 0.05) * 0.5 + 0.5;
      tmp.copy(deep).lerp(moss, clamp(0.35 + n * 0.5 - h * 0.012));
      tmp.lerp(stone, smooth(18, 40, h) * 0.7);
      if (d < 1.8) tmp.lerp(new THREE.Color("#6b6250"), 0.75 * smooth(1.8, 0.6, d)); // worn trail
      col.set([tmp.r, tmp.g, tmp.b], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
    this.scene.add(m);
  }

  private buildGrass() {
    const N = this.reduce ? 34000 : this.mobile ? 40000 : 110000;
    // one blade: 3 segments, tapering to a tip
    const seg = 3, w = 0.07;
    const v: number[] = [], c: number[] = [], nrm: number[] = [], idx: number[] = [];
    for (let s = 0; s <= seg; s++) {
      const y = s / seg, ww = w * (1 - y * 0.85);
      v.push(-ww, y, 0, ww, y, 0);
      const k = 0.28 + y * 0.9; c.push(k, k, k, k, k, k);
      nrm.push(0, 1, 0.3, 0, 1, 0.3);
    }
    for (let s = 0; s < seg; s++) { const a = s * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
    g.setIndex(idx);

    this.grassMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    this.grassMat.onBeforeCompile = sh => {
      sh.uniforms.uTime = this.grassUniforms.uTime;
      sh.vertexShader = "uniform float uTime;\n" + sh.vertexShader.replace("#include <project_vertex>", `
        vec4 wp = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
        float k = position.y * position.y;
        float gust = sin(uTime * 0.9 + wp.x * 0.05 + wp.z * 0.08) * 0.5 + 0.5;
        float sway = sin(uTime * 2.1 + wp.x * 0.35 + wp.z * 0.21) * (0.18 + 0.32 * gust);
        wp.x += sway * k; wp.z += (cos(uTime * 1.7 + wp.z * 0.3) * 0.12 + gust * 0.22) * k;
        vec4 mvPosition = viewMatrix * wp;
        gl_Position = projectionMatrix * mvPosition;`);
    };
    const mesh = new THREE.InstancedMesh(g, this.grassMat, N);
    const r = rng(7), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
    const greens = ["#4f7a45", "#6E9E5F", "#5e8a4f", "#7fa565", "#A5C58A", "#8f9560"].map(h => new THREE.Color(h));
    const col = new THREE.Color();
    let i = 0, guard = 0;
    while (i < N && guard++ < N * 6) {
      const z = lerp(Z0 + 10, Z1 - 100, r());
      const spread = 8 + Math.pow(r(), 1.8) * 70;
      const x = pathX(z) + (r() < 0.5 ? -1 : 1) * spread * r();
      const d = Math.abs(x - pathX(z));
      if (d < 1.25) continue; // keep the trail clear
      const h = this.height(x, z);
      if (h > 22) continue;
      const cd = Math.hypot(x - this.clearing.x, z - this.clearing.z);
      if (cd < 8) continue;
      p.set(x, h - 0.05, z);
      e.set((r() - 0.5) * 0.35, r() * Math.PI, (r() - 0.5) * 0.35);
      q.setFromEuler(e);
      const tall = (0.35 + r() * 0.75) * (0.35 + 0.65 * smooth(1.3, 8, d)) * (0.5 + 0.5 * smooth(8, 16, cd)) + (d > 12 ? r() * 0.5 : 0);
      s.set(0.8 + r() * 0.8, tall, 1);
      m.compose(p, q, s);
      mesh.setMatrixAt(i, m);
      col.copy(greens[Math.floor(r() * greens.length)]).multiplyScalar(0.75 + r() * 0.45);
      mesh.setColorAt(i, col);
      i++;
    }
    mesh.count = i;
    mesh.frustumCulled = false;
    this.scene.add(mesh);
  }

  private buildTrees() {
    const parts: THREE.BufferGeometry[] = [];
    const paint = (geo: THREE.BufferGeometry, hex: string) => {
      const c = new THREE.Color(hex), n = geo.attributes.position.count, a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
      geo.setAttribute("color", new THREE.BufferAttribute(a, 3));
      return geo;
    };
    const trunk = paint(new THREE.CylinderGeometry(0.12, 0.18, 1.6, 6).translate(0, 0.8, 0), "#3b3127");
    parts.push(trunk);
    [[1.6, 2.6, 1.4], [1.25, 2.2, 2.9], [0.85, 1.8, 4.2], [0.45, 1.3, 5.3]].forEach(([rad, h, y], k) =>
      parts.push(paint(new THREE.ConeGeometry(rad, h, 7).translate(0, y, 0), ["#1f3324", "#25402b", "#2c4a31", "#355a3a"][k])));
    const g = mergeGeometries(parts.map(p => p.toNonIndexed()));
    g.computeVertexNormals();
    const N = this.mobile ? 420 : 900;
    const mesh = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), N);
    const r = rng(11), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
    let i = 0, guard = 0;
    while (i < N && guard++ < N * 20) {
      const z = lerp(Z0 + 20, Z1 - 70, r());
      const d = 9 + Math.pow(r(), 1.3) * 120;
      const x = pathX(z) + (r() < 0.5 ? -d : d);
      if (Math.hypot(x - this.clearing.x, z - this.clearing.z) < 20) continue;
      const h = this.height(x, z);
      p.set(x, h - 0.2, z);
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.28);
      const k = 0.8 + r() * 1.3 + (d > 40 ? 0.6 : 0);
      s.set(k, k * (0.9 + r() * 0.5), k);
      m.compose(p, q, s);
      mesh.setMatrixAt(i++, m);
    }
    mesh.count = i;
    this.scene.add(mesh);
  }

  private buildRocks() {
    const g = new THREE.DodecahedronGeometry(1, 0);
    const mesh = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ color: "#6b6e66", flatShading: true }), 160);
    const r = rng(23), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), e = new THREE.Euler();
    for (let i = 0; i < 160; i++) {
      const z = lerp(Z0, Z1 - 40, r());
      const x = pathX(z) + (r() < 0.5 ? -1 : 1) * (2.5 + r() * 40);
      p.set(x, this.height(x, z) - 0.2, z);
      e.set(r() * 3, r() * 3, r() * 3); q.setFromEuler(e);
      const k = 0.25 + Math.pow(r(), 3) * 1.6; s.set(k * (1 + r()), k * 0.7, k);
      m.compose(p, q, s); mesh.setMatrixAt(i, m);
    }
    this.scene.add(mesh);
  }

  /* ---------- five pillars of expertise ---------- */
  private buildPillars(list: PillarInfo[]) {
    const bars = mergeGeometries([0.6, 1.0, 1.45].map((h, k) => new THREE.BoxGeometry(0.34, h, 0.34).translate((k - 1) * 0.46, h / 2 - 0.7, 0)));
    const shapes = [
      new THREE.IcosahedronGeometry(0.85, 0),
      new THREE.OctahedronGeometry(0.98, 0),
      new THREE.BoxGeometry(1.15, 1.15, 1.15),
      new THREE.TorusGeometry(0.72, 0.2, 18, 56),
      bars
    ];
    const stoneMat = new THREE.MeshLambertMaterial({ color: "#5c5f57", flatShading: true });
    const C = this.clearing;
    list.forEach((info, k) => {
      const root = new THREE.Group();
      const off = k - 2;
      root.position.set(C.x + off * 3.7, C.y, C.z - Math.abs(off) * 1.3 + 1.5);
      root.rotation.y = -off * 0.16;
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.05, 0.9, 7), stoneMat);
      ped.position.y = 0.45;
      const hue = new THREE.Color(info.hue);
      const mat = new THREE.MeshStandardMaterial({ color: "#F1F0E9", roughness: 0.38, metalness: 0.15, emissive: hue, emissiveIntensity: 0.12, flatShading: true });
      const mesh = new THREE.Mesh(shapes[k], mat);
      mesh.position.y = 2.5;
      mesh.userData.index = k;
      const edge = new THREE.LineSegments(new THREE.EdgesGeometry(shapes[k], 20), new THREE.LineBasicMaterial({ color: hue, transparent: true, opacity: 0.55 }));
      mesh.add(edge);
      root.add(ped, mesh);
      this.scene.add(root);
      this.pillars.push({ root, mesh, mat, edge, hue, base: mesh.position.clone(), glow: 0.12, lift: 0 });
    });
  }

  private buildFlies() {
    const N = this.mobile ? 500 : 1100;
    const r = rng(31), pos = new Float32Array(N * 3), rnd = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const z = lerp(Z0, Z1 - 20, r());
      const x = pathX(z) + (r() - 0.5) * 60;
      pos.set([x, this.height(x, z) + 0.4 + r() * 4, z], i * 3);
      rnd[i] = r();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aR", new THREE.BufferAttribute(rnd, 1));
    this.flies = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uPR: { value: 1 }, uLife: { value: 0 } },
      vertexShader: `
        attribute float aR; uniform float uTime, uPR; varying float vA;
        void main(){
          vec3 p = position;
          p.x += sin(uTime * 0.4 + aR * 30.0) * 0.9; p.y += sin(uTime * 0.7 + aR * 50.0) * 0.5; p.z += cos(uTime * 0.3 + aR * 20.0) * 0.9;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          vA = (0.5 + 0.5 * sin(uTime * (1.0 + aR * 2.0) + aR * 40.0)) * smoothstep(90.0, 8.0, -mv.z);
          gl_PointSize = (2.0 + aR * 3.0) * uPR * (22.0 / -mv.z);
        }`,
      fragmentShader: `
        uniform float uLife; varying float vA;
        void main(){
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.0, d);
          vec3 col = mix(vec3(0.85), vec3(0.85, 0.95, 0.55), uLife);
          gl_FragColor = vec4(col, a * vA * (0.35 + 0.65 * uLife));
        }`
    });
    const pts = new THREE.Points(g, this.flies);
    pts.frustumCulled = false;
    this.scene.add(pts);
  }

  private buildMist() {
    const N = this.mobile ? 70 : 140;
    const r = rng(41), pos = new Float32Array(N * 3), rnd = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const z = lerp(Z0, Z1 - 30, r());
      const x = pathX(z) + (r() - 0.5) * 70;
      pos.set([x, this.height(x, z) + 1 + r() * 2.5, z], i * 3);
      rnd[i] = r();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aR", new THREE.BufferAttribute(rnd, 1));
    this.mist = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uTime: { value: 0 }, uPR: { value: 1 }, uH: { value: 800 }, uClear: { value: 0 }, uCol: { value: new THREE.Color("#c9cec4") } },
      vertexShader: `
        attribute float aR; uniform float uTime, uPR, uH; varying float vA; varying float vR;
        void main(){
          vec3 p = position; p.x += sin(uTime * 0.05 + aR * 10.0) * 4.0;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          vA = smoothstep(2.0, 10.0, -mv.z) * smoothstep(120.0, 40.0, -mv.z);
          vR = aR;
          gl_PointSize = min((7.0 + aR * 9.0) * uH * 0.12 / -mv.z * uPR, 900.0);
        }`,
      fragmentShader: `
        uniform float uClear; uniform vec3 uCol; varying float vA; varying float vR;
        void main(){
          vec2 c = gl_PointCoord - 0.5;
          float a = smoothstep(0.5, 0.0, length(c));
          a *= a;
          gl_FragColor = vec4(uCol, a * vA * 0.11 * (1.0 - 0.6 * uClear));
        }`
    });
    const pts = new THREE.Points(g, this.mist);
    pts.frustumCulled = false;
    this.scene.add(pts);
  }

  /* ---------- final image: saturation restores, cinematic grade, grain ---------- */
  private makePost() {
    const mat = new THREE.ShaderMaterial({
      uniforms: { tScene: { value: null }, uSat: { value: 0 }, uTime: { value: 0 }, uAspect: { value: 1 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
      fragmentShader: `
        uniform sampler2D tScene; uniform float uSat, uTime, uAspect; varying vec2 vUv;
        float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
        void main(){
          vec3 c = texture2D(tScene, vUv).rgb;
          c = toneMapping(c);
          c = linearToOutputTexel(vec4(c, 1.0)).rgb;
          float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
          vec3 mono = vec3(l) * vec3(0.97, 0.98, 0.96);
          // colour returns: shadows first stay grey, mid-tones and highlights bloom back
          float s = clamp(uSat * (0.85 + 0.3 * smoothstep(0.1, 0.7, l)), 0.0, 1.0);
          vec3 col = mix(mono, c, s);
          col = mix(col, col * vec3(0.92, 1.03, 0.95) + vec3(0.0, 0.006, 0.002), uSat * 0.6); // forest grade
          vec2 q = vUv - 0.5; q.x *= uAspect;
          col *= 1.0 - smoothstep(0.35, 1.05, length(q)) * 0.55;
          col += (hash(vUv * 900.0 + fract(uTime) * 37.0) - 0.5) * 0.035;
          gl_FragColor = vec4(col, 1.0);
        }`,
      depthTest: false, depthWrite: false
    });
    const scene = new THREE.Scene();
    scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
    return { scene, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), mat };
  }

  /* ---------- interaction ---------- */
  private onMove = (e: PointerEvent) => {
    this.mx = (e.clientX / innerWidth) * 2 - 1;
    this.my = (e.clientY / innerHeight) * 2 - 1;
    this.ndc.set(this.mx, -this.my);
  };
  private pick() {
    if (!this.interactive) return -1;
    this.ray.setFromCamera(this.ndc, this.camera);
    const hit = this.ray.intersectObjects(this.pillars.map(p => p.mesh), false)[0];
    return hit ? (hit.object.userData.index as number) : -1;
  }
  private onClick = (e: MouseEvent) => {
    if (!this.interactive) return;
    if ((e.target as HTMLElement).closest("a,button,[data-ui]")) return;
    const i = this.pick();
    if (i >= 0) this.onSelect?.(i);
  };

  private resize = () => {
    const w = innerWidth, h = innerHeight;
    this.renderer.setSize(w, h, false);
    const pr = this.renderer.getPixelRatio();
    this.rt.setSize(Math.floor(w * pr), Math.floor(h * pr));
    this.camera.aspect = w / h;
    this.camera.fov = w / h < 0.8 ? 58 : 42;
    this.camera.updateProjectionMatrix();
    this.post.mat.uniforms.uAspect.value = w / h;
    this.flies.uniforms.uPR.value = pr;
    this.mist.uniforms.uPR.value = pr;
    this.mist.uniforms.uH.value = h;
    this.coso?.setPixelRatio(pr);
  };

  private tmpA = new THREE.Vector3(); private tmpB = new THREE.Vector3(); private look = new THREE.Vector3(); private lookC = new THREE.Vector3(0, 0, -50);

  /* where the cube hovers in each section: distance ahead, right, up, scale */
  private cosoStops(port: boolean): [number, number, number, number, number][] {
    return port
      ? [[0, 15, 0, 4.4, 0.72], [0.1, 16, 0, 4.8, 0.7], [0.2, 17, 0, 5.0, 0.68], [0.45, 17, 0, 5.0, 0.68], [0.62, 18, 0, 5.4, 0.6], [0.8, 17, 0, 5.0, 0.7], [0.9, 16, 0, 5.2, 0.72], [1, 16, 0, 5.2, 0.75]]
      : [[0, 14, 4.6, 0.7, 1.15], [0.1, 18, 7.4, 2.4, 0.85], [0.2, 16, 6.4, 2.8, 0.9], [0.45, 16, 6.4, 2.8, 0.9], [0.62, 19, 7.6, 3.9, 0.75], [0.8, 16, 6.0, 1.8, 1.0], [0.9, 16, 5.8, -2.7, 0.8], [1, 16, 5.8, -2.7, 0.8]];
  }
  private placeCoso(t: number, time: number, k: number) {
    const stops = this.cosoStops(this.camera.aspect < 0.8);
    let i = 0; while (i < stops.length - 2 && t > stops[i + 1][0]) i++;
    const a = stops[i], b = stops[i + 1], f = smooth(a[0], b[0], t);
    const Dd = lerp(a[1], b[1], f), R = lerp(a[2], b[2], f), U = lerp(a[3], b[3], f), S = lerp(a[4], b[4], f);
    // step aside for the five pillars and the case files
    const port = this.camera.aspect < 0.8;
    // on phones the text fills the screen, so the cube only appears at the opening and the finale
    const hide = port ? smooth(0.05, 0.1, t) * (1 - smooth(0.84, 0.9, t)) : smooth(0.39, 0.44, t) * (1 - smooth(0.585, 0.62, t));
    this.coso.labelsOn = !port;
    this.cosoVis = lerp(this.cosoVis, 1 - hide, k * 0.5);
    const cam = this.camera;
    const fwd = this.tmpA.set(0, 0, -1).applyQuaternion(cam.quaternion);
    const right = this.tmpB.set(1, 0, 0).applyQuaternion(cam.quaternion);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion);
    const target = cam.position.clone().addScaledVector(fwd, Dd).addScaledVector(right, R).addScaledVector(up, U + (1 - this.cosoVis) * 6);
    this.cosoPos.copy(target); // locked to the (already smoothed) camera, so it never drifts into view
    const g = this.coso.group;
    g.position.copy(this.cosoPos);
    g.position.y += this.reduce ? 0 : Math.sin(time * 0.6) * 0.12;
    g.up.copy(up);
    g.lookAt(cam.position); // front face turns toward the viewer wherever the cube sits on screen
    g.scale.setScalar(Math.max(0.001, S * this.cosoVis));
    g.visible = this.cosoVis > 0.02;
    const sway = this.reduce ? 0 : Math.sin(time * 0.22) * 0.2;
    this.coso.inner.rotation.set(0.42 + this.myc * 0.08, -0.62 + sway + this.mxc * 0.18, 0, "XYZ");
    this.coso.update(t, time, this.satc, this.reduce);
  }

  private loop = (now?: number) => {
    this.raf = requestAnimationFrame(this.loop);
    this.clock.update(now ?? performance.now());
    const dt = clamp(this.clock.getDelta(), 0, 0.05);
    const time = this.clock.getElapsed();
    const k = 1 - Math.pow(0.02, dt);

    // adaptive quality: drop pixel ratio once if frames are slow
    if (dt > 0.034) this.lowFps++; else this.lowFps = Math.max(0, this.lowFps - 1);
    if (this.lowFps > 90 && this.renderer.getPixelRatio() > 1) { this.renderer.setPixelRatio(1); this.resize(); this.lowFps = 0; }

    this.tc = lerp(this.tc, this.t, k * 0.9);
    this.satc = lerp(this.satc, this.sat, k * 0.5);
    this.mxc = lerp(this.mxc, this.mx, k * 0.4); this.myc = lerp(this.myc, this.my, k * 0.4);
    const t = clamp(this.tc, 0, 1);

    // camera on the trail
    const ct = clamp(t, 0, 0.999);
    this.curve.getPointAt(ct, this.tmpA);
    this.curve.getPointAt(clamp(ct + 0.035, 0, 1), this.tmpB);
    const wPill = smooth(0.36, 0.445, t) * (1 - smooth(0.52, 0.6, t));
    const wEnd = smooth(0.86, 1.0, t);
    const breathe = this.reduce ? 0 : Math.sin(time * 0.35) * 0.12;
    const ground = this.height(this.tmpA.x, this.tmpA.z);
    // crane up and over the monuments instead of walking through them
    const dC = Math.hypot(this.tmpA.x - this.clearing.x, this.tmpA.z - this.clearing.z);
    const wOver = smooth(15, 4, dC) * (1 - wPill);
    const lift = 3.3 + breathe + wEnd * 9 - wPill * 0.4 + wOver * 7.5;
    this.camera.position.set(
      this.tmpA.x + this.mxc * 0.9 * (1 - wPill * 0.6),
      Math.max(ground, this.height(this.tmpA.x, this.tmpA.z - 3)) + lift - this.myc * 0.4,
      this.tmpA.z
    );
    if (this.camera.aspect < 0.8 && wPill > 0) { // portrait screens step back to fit all five monuments
      const dx = this.camera.position.x - this.clearing.x, dz = this.camera.position.z - this.clearing.z, dl = Math.hypot(dx, dz) || 1;
      this.camera.position.x += (dx / dl) * 15 * wPill; this.camera.position.z += (dz / dl) * 15 * wPill; this.camera.position.y += 2.5 * wPill;
    }
    this.look.set(this.tmpB.x, this.height(this.tmpB.x, this.tmpB.z) + 2.2, this.tmpB.z);
    this.look.lerp(this.tmpB.set(this.tmpA.x - 6, ground + 8, this.tmpA.z - 120), wEnd);
    this.look.lerp(this.tmpB.set(this.clearing.x, this.clearing.y + 1.9, this.clearing.z), wPill);
    this.lookC.lerp(this.look, k * 0.8);
    this.camera.lookAt(this.lookC);
    this.skyMesh.position.copy(this.camera.position);
    this.placeCoso(t, time, k);

    // colour returns and the fog lifts as controls take hold
    const life = this.satc;
    this.post.mat.uniforms.uSat.value = life;
    this.post.mat.uniforms.uTime.value = time;
    this.sky.uniforms.uDawn.value = smooth(0.25, 1.0, life) * 0.85 + wEnd * 0.15;
    const fogA = new THREE.Color("#1b211c"), fogB = new THREE.Color("#7d9273");
    this.fog.color.copy(fogA).lerp(fogB, smooth(0.15, 1.0, life) * 0.7);
    this.fog.density = lerp(0.03, 0.0075, smooth(0.0, 1.0, life)) * (1 - wEnd * 0.4);
    this.hemi.intensity = lerp(0.75, 1.35, life);
    this.sun.intensity = lerp(0.6, 2.2, life);
    this.renderer.toneMappingExposure = lerp(0.9, 1.12, life);
    this.flies.uniforms.uLife.value = life;
    this.flies.uniforms.uTime.value = time;
    this.mist.uniforms.uTime.value = time;
    this.mist.uniforms.uClear.value = life;
    this.grassUniforms.uTime.value = this.reduce ? time * 0.25 : time;

    // pillars
    const hov = this.pick();
    if (hov !== this.hovered) { this.hovered = hov; this.onHover?.(hov); document.body.style.cursor = hov >= 0 ? "pointer" : ""; }
    this.pillars.forEach((p, i) => {
      const on = i === this.selected, over = i === this.hovered;
      p.glow = lerp(p.glow, on ? 1.3 : over ? 0.55 : 0.12 + life * 0.15, k * 0.6);
      p.lift = lerp(p.lift, on ? 0.7 : over ? 0.25 : 0, k * 0.6);
      p.mat.emissiveIntensity = p.glow;
      (p.edge.material as THREE.LineBasicMaterial).opacity = 0.35 + p.glow * 0.45;
      p.mesh.position.y = p.base.y + p.lift + (this.reduce ? 0 : Math.sin(time * 0.9 + i) * 0.12);
      p.mesh.rotation.y += dt * (on ? 0.9 : 0.25);
      p.mesh.rotation.x = Math.sin(time * 0.4 + i) * 0.15;
    });
    const sel = this.pillars[this.selected];
    if (sel) {
      sel.root.getWorldPosition(this.tmpB); this.tmpB.y += 3.2;
      this.pillarLight.position.lerp(this.tmpB, k);
      this.pillarLight.color.lerp(sel.hue, k);
    }
    this.pillarLight.intensity = lerp(this.pillarLight.intensity, sel ? 40 * wPill : 0, k * 0.5);

    this.renderer.setRenderTarget(this.rt);
    this.renderer.render(this.scene, this.camera);
    this.post.mat.uniforms.tScene.value = this.rt.texture;
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.post.scene, this.post.cam);
  };

  dispose() {
    cancelAnimationFrame(this.raf);
    removeEventListener("resize", this.resize);
    removeEventListener("pointermove", this.onMove);
    removeEventListener("click", this.onClick);
    this.renderer.dispose();
  }
}
