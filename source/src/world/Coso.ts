/* THE COSO CUBE, AS LIGHT
   Thousands of particles drift as a grey nebula: unstructured risk.
   As the visitor scrolls, each of the five COSO components streams in and settles into a crisp,
   glowing layer of the cube, its columns (objectives) and slices (levels) traced in light.
   When all five are in place the cube glows green and an assurance ring circles it. */
import * as THREE from "three";
import { rng } from "./noise";

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

export const COMPONENTS = ["Control Environment", "Risk Assessment", "Control Activities", "Information & Communication", "Monitoring Activities"];

/* where on the scroll (0..1 of the trail) each component locks */
const ROWS: [number, number][] = [[0.05, 0.14], [0.14, 0.23], [0.23, 0.32], [0.32, 0.42], [0.62, 0.75]];
export const cosoRows = (t: number) => ROWS.map(([a, b]) => smooth(a, b, t));
export const cosoGlow = (t: number) => smooth(0.86, 0.98, t);

const S = 3, ROW_H = S / 5, GAP = 0.07;
const PER_ROW = 1700, DUST = 1600;

export class CosoCube {
  group = new THREE.Group();
  inner = new THREE.Group();
  labelsOn = true;
  private pts: THREE.ShaderMaterial;
  private rowLines: THREE.LineBasicMaterial[] = [];
  private rowFill: THREE.MeshBasicMaterial[] = [];
  private labels: { mesh: THREE.Mesh; lead: THREE.Line; row: number }[] = [];
  private ring: THREE.LineLoop;
  private ringMat: THREE.LineBasicMaterial;
  private lockAt = [-1, -1, -1, -1, -1];
  private flash = new Float32Array(5);
  private ivory = new THREE.Color("#F1F0E9"); private green = new THREE.Color("#A5C58A"); private deep = new THREE.Color("#6E9E5F");

  constructor(_env?: THREE.Texture | null) {
    this.group.add(this.inner);
    const r = rng(2604);

    /* ---------- particle targets: edges and the COSO grid lines of each layer ---------- */
    const N = PER_ROW * 5 + DUST;
    const home = new Float32Array(N * 3), seed = new Float32Array(N * 3), row = new Float32Array(N), rnd = new Float32Array(N);
    const h = S / 2;
    const onSeg = (a: number[], b: number[], t: number) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    for (let ro = 0; ro < 5; ro++) {
      const y1 = h - ro * ROW_H - GAP / 2, y0 = y1 - ROW_H + GAP;
      // the layer's 12 outer edges, plus grid lines that mark 3 objectives (x) and 4 levels (z)
      const segs: number[][][] = [];
      for (const y of [y0, y1]) {
        segs.push([[-h, y, -h], [h, y, -h]], [[-h, y, h], [h, y, h]], [[-h, y, -h], [-h, y, h]], [[h, y, -h], [h, y, h]]);
      }
      for (const x of [-h, h]) for (const z of [-h, h]) segs.push([[x, y0, z], [x, y1, z]]);
      const grid: number[][][] = [];
      for (const x of [-h / 3, h / 3]) grid.push([[x, y1, -h], [x, y1, h]], [[x, y0, h], [x, y1, h]]);     // objective columns: top and front
      for (const z of [-h / 2, 0, h / 2]) grid.push([[-h, y1, z], [h, y1, z]], [[h, y0, z], [h, y1, z]]); // levels: top and right side
      const all = [...segs.map(s => ({ s, w: 1.6 })), ...grid.map(s => ({ s, w: 0.55 }))];
      const total = all.reduce((a, o) => a + o.w, 0);
      for (let k = 0; k < PER_ROW; k++) {
        const i = ro * PER_ROW + k;
        let pick = r() * total, o = all[0];
        for (const c of all) { pick -= c.w; if (pick <= 0) { o = c; break; } }
        home.set(onSeg(o.s[0], o.s[1], r()), i * 3);
        row[i] = ro;
      }
    }
    for (let k = 0; k < DUST; k++) { const i = PER_ROW * 5 + k; home.set([0, 0, 0], i * 3); row[i] = -1; }
    for (let i = 0; i < N; i++) { seed.set([r(), r(), r()], i * 3); rnd[i] = r(); }

    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(home, 3));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 3));
    g.setAttribute("aRow", new THREE.BufferAttribute(row, 1));
    g.setAttribute("aR", new THREE.BufferAttribute(rnd, 1));
    this.pts = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      uniforms: {
        uRows: { value: [0, 0, 0, 0, 0] }, uFlash: { value: [0, 0, 0, 0, 0] },
        uTime: { value: 0 }, uGlow: { value: 0 }, uLife: { value: 0 }, uPR: { value: 1 }, uScale: { value: 1 }
      },
      vertexShader: `
        attribute vec3 aSeed; attribute float aRow; attribute float aR;
        uniform float uRows[5]; uniform float uFlash[5]; uniform float uTime, uGlow, uPR, uScale;
        varying float vLock; varying float vA; varying float vFlash;
        void main(){
          int ri = int(max(aRow, 0.0) + 0.5);
          float p = aRow < 0.0 ? 0.0 : uRows[ri];
          float fl = aRow < 0.0 ? 0.0 : uFlash[ri];
          float e = smoothstep(aR * 0.45, aR * 0.45 + 0.55, p);
          e = e * e * (3.0 - 2.0 * e);
          // the nebula: a slow, tilted spiral of three arms around the cube (unstructured risk)
          float arm = floor(aSeed.y * 3.0);
          float rad = 1.1 + pow(aSeed.z, 0.85) * 3.1;
          float ang = rad * 1.25 + arm * 2.0944 + (aSeed.x - 0.5) * 1.1 + uTime * (0.09 / (0.6 + rad * 0.25));
          float thick = (fract(aSeed.y * 3.0) - 0.5) * 0.55 * (1.3 - aSeed.z * 0.6);
          vec3 loose = vec3(cos(ang) * rad, thick + sin(uTime * 0.5 + aSeed.x * 20.0) * 0.06, sin(ang) * rad);
          loose.yz = mat2(cos(0.55), sin(0.55), -sin(0.55), cos(0.55)) * loose.yz;
          loose.xy = mat2(cos(-0.25), sin(-0.25), -sin(-0.25), cos(-0.25)) * loose.xy;
          // stream in along an arc, not a straight line
          vec3 mid = mix(loose, position, 0.5) + normalize(loose + vec3(0.001)) * 1.2 + vec3(0.0, 0.8, 0.0);
          vec3 a = mix(loose, mid, e), b = mix(mid, position, e);
          vec3 pos = mix(a, b, e);
          pos += (aSeed - 0.5) * 0.018 * e * sin(uTime * 2.0 + aR * 40.0);
          pos *= 1.0 + uGlow * 0.015 * sin(uTime * 1.3);
          // spare dust fades out as order arrives
          float dust = aRow < 0.0 ? (1.0 - uGlow) * (1.0 - 0.35 * (uRows[0] + uRows[4])) : 1.0;
          vec4 mv = modelViewMatrix * vec4(pos, 1.0);
          gl_Position = projectionMatrix * mv;
          float tw = 0.65 + 0.35 * sin(uTime * (1.5 + aR * 2.0) + aR * 60.0);
          vLock = e; vFlash = fl * e;
          vA = mix(0.3 * tw, 0.85, e) * dust;
          float size = mix(1.1 + aR * 1.9, 1.55, e) * (1.0 + fl * e * 1.4 + uGlow * 0.3);
          gl_PointSize = size * uPR * uScale * (38.0 / -mv.z);
        }`,
      fragmentShader: `
        uniform float uGlow, uLife; varying float vLock; varying float vA; varying float vFlash;
        void main(){
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.0, d); a *= a;
          vec3 grey = vec3(0.5, 0.52, 0.49);
          vec3 lit = mix(vec3(0.95, 0.96, 0.92), vec3(0.72, 0.92, 0.55), 0.35 + 0.65 * max(uLife, vFlash));
          vec3 col = mix(grey, lit, vLock) * (1.0 + vFlash * 1.5 + uGlow * 0.5);
          gl_FragColor = vec4(col, a * vA);
        }`
    });
    const points = new THREE.Points(g, this.pts);
    points.frustumCulled = false;
    points.renderOrder = 4;
    this.inner.add(points);

    /* ---------- crisp edges and a faint volume for each layer ---------- */
    for (let ro = 0; ro < 5; ro++) {
      const y1 = h - ro * ROW_H - GAP / 2, y0 = y1 - ROW_H + GAP;
      const box = new THREE.BoxGeometry(S, y1 - y0, S).translate(0, (y0 + y1) / 2, 0);
      const lm = new THREE.LineBasicMaterial({ color: "#A5C58A", transparent: true, opacity: 0, fog: false, depthWrite: false });
      const fm = new THREE.MeshBasicMaterial({ color: "#6E9E5F", transparent: true, opacity: 0, fog: false, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      const lines = new THREE.LineSegments(new THREE.EdgesGeometry(box), lm);
      const fill = new THREE.Mesh(box, fm);
      lines.renderOrder = 3; fill.renderOrder = 3;
      this.inner.add(fill, lines);
      this.rowLines.push(lm); this.rowFill.push(fm);
    }

    /* ---------- the assurance ring ---------- */
    const rp: THREE.Vector3[] = [];
    for (let i = 0; i < 160; i++) { const a = (i / 160) * Math.PI * 2; rp.push(new THREE.Vector3(Math.cos(a) * 3.1, 0, Math.sin(a) * 3.1)); }
    this.ringMat = new THREE.LineBasicMaterial({ color: "#A5C58A", transparent: true, opacity: 0, fog: false, blending: THREE.AdditiveBlending, depthWrite: false });
    this.ring = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(rp), this.ringMat);
    this.ring.rotation.x = 0.18;
    this.inner.add(this.ring);
  }

  /* editorial labels with leader lines, drawn once the web fonts are ready */
  buildLabels() {
    const make = (n: string, text: string) => {
      const cv = document.createElement("canvas"), ctx = cv.getContext("2d")!;
      const serif = `italic 400 92px "Instrument Serif", "Times New Roman", serif`, sans = `600 40px "Inter Variable", Inter, sans-serif`;
      ctx.font = serif; const tw = ctx.measureText(text).width;
      ctx.font = sans; (ctx as any).letterSpacing = "6px"; const nw = ctx.measureText(n).width;
      cv.width = Math.ceil(nw + tw + 110); cv.height = 130;
      ctx.fillStyle = "rgba(18, 24, 19, 0.5)";
      ctx.beginPath(); (ctx as any).roundRect ? (ctx as any).roundRect(0, 8, cv.width, cv.height - 16, 57) : ctx.rect(0, 8, cv.width, cv.height - 16); ctx.fill();
      ctx.font = sans; (ctx as any).letterSpacing = "6px"; ctx.fillStyle = "#A5C58A"; ctx.textBaseline = "middle";
      ctx.fillText(n, 36, 68);
      ctx.font = serif; (ctx as any).letterSpacing = "0px"; ctx.fillStyle = "#F1F0E9";
      ctx.shadowColor = "rgba(10,14,10,.55)"; ctx.shadowBlur = 18;
      ctx.fillText(text, nw + 64, 66);
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, fog: false });
      const hU = 0.5, m = new THREE.Mesh(new THREE.PlaneGeometry(hU * (cv.width / cv.height), hU), mat);
      m.renderOrder = 6;
      return m;
    };
    const h = S / 2;
    COMPONENTS.forEach((t, ro) => {
      const y = h - ro * ROW_H - ROW_H / 2;
      const m = make(String(ro + 1).padStart(2, "0"), t);
      const w = (m.geometry as THREE.PlaneGeometry).parameters.width;
      const x0 = -h - 0.08, x1 = -h - 0.7;
      m.position.set(x1 - 0.08 - w / 2, y, h);
      const lead = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x0, y, h), new THREE.Vector3(x1, y, h)]),
        new THREE.LineBasicMaterial({ color: "#A5C58A", transparent: true, opacity: 0, fog: false, depthWrite: false }));
      this.inner.add(m, lead);
      this.labels.push({ mesh: m, lead, row: ro });
    });
  }

  setPixelRatio(pr: number) { this.pts.uniforms.uPR.value = pr; }

  update(t: number, time: number, life: number, _reduce: boolean) {
    const rows = cosoRows(t), glow = cosoGlow(t);
    rows.forEach((p, i) => {
      if (p > 0.985 && this.lockAt[i] < 0) this.lockAt[i] = time;
      if (p < 0.9) this.lockAt[i] = -1;
      this.flash[i] = this.lockAt[i] >= 0 ? Math.exp(-(time - this.lockAt[i]) * 1.4) : 0;
      const shown = smooth(0.55, 1, p);
      this.rowLines[i].opacity = shown * (0.16 + 0.14 * life) + this.flash[i] * 0.5 + glow * 0.22;
      this.rowLines[i].color.copy(this.ivory).lerp(this.green, 0.4 + 0.6 * Math.max(life, glow)).lerp(this.deep, glow * 0.35);
      this.rowFill[i].opacity = shown * 0.025 + this.flash[i] * 0.08 + glow * (0.05 + 0.02 * Math.sin(time * 1.4 + i));
    });
    const u = this.pts.uniforms;
    u.uRows.value = rows; u.uFlash.value = Array.from(this.flash);
    u.uTime.value = time; u.uGlow.value = glow; u.uLife.value = life;
    u.uScale.value = this.group.scale.x;
    for (const l of this.labels) {
      const o = this.labelsOn ? smooth(0.75, 1, rows[l.row]) * (1 - glow * 0.35) : 0;
      (l.mesh.material as THREE.MeshBasicMaterial).opacity = o;
      (l.lead.material as THREE.LineBasicMaterial).opacity = o * 0.7;
      l.mesh.visible = l.lead.visible = o > 0.01;
    }
    this.ringMat.opacity = glow * 0.55;
    this.ring.rotation.y = time * 0.25;
    this.ring.scale.setScalar(1 + (1 - glow) * 0.4);
  }
}
