/* THE COSO CUBE, IN GLASS
   3 objectives (columns) x 5 components (rows) x 4 levels of the organization (depth) = 60 blocks.
   They start scattered and grey. As the visitor scrolls, each component locks into place,
   from the Control Environment down to Monitoring. At the end the whole cube glows green. */
import * as THREE from "three";
import { rng } from "./noise";

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

export const COMPONENTS = ["Control Environment", "Risk Assessment", "Control Activities", "Information & Communication", "Monitoring Activities"];

/* where on the scroll (0..1 of the trail) each component locks */
const ROWS: [number, number][] = [[0.05, 0.14], [0.14, 0.23], [0.23, 0.32], [0.32, 0.42], [0.62, 0.75]];
export const cosoRows = (t: number) => ROWS.map(([a, b]) => smooth(a, b, t));
export const cosoGlow = (t: number) => smooth(0.86, 0.98, t);

const W = 1.0, H = 0.6, D = 0.75; // cell size: columns, rows, depth slices

type Block = { mesh: THREE.Mesh; row: number; home: THREE.Vector3; loose: THREE.Vector3; looseQ: THREE.Quaternion; delay: number; seed: number };

export class CosoCube {
  group = new THREE.Group();   // placed in the world each frame
  inner = new THREE.Group();   // the cube's own tilt and sway
  private blocks: Block[] = [];
  private mats: THREE.MeshPhysicalMaterial[] = [];
  private edges: THREE.LineBasicMaterial[] = [];
  private labels: { mesh: THREE.Mesh; kind: "row" | "end"; row: number }[] = [];
  private lockAt = [-1, -1, -1, -1, -1];
  private core = new THREE.PointLight(0xa5c58a, 0, 9, 1.5);
  private q = new THREE.Quaternion();
  private glass = new THREE.Color("#cfd6cb"); private forest = new THREE.Color("#4f7f45"); private accent = new THREE.Color("#8fbf6f"); private bright = new THREE.Color("#d9f0c4");

  constructor(env: THREE.Texture | null) {
    this.group.add(this.inner);
    this.inner.add(this.core);
    const geo = new THREE.BoxGeometry(W * 0.93, H * 0.88, D * 0.9);
    const eg = new THREE.EdgesGeometry(geo);
    for (let r = 0; r < 5; r++) {
      this.mats.push(new THREE.MeshPhysicalMaterial({
        color: "#cfd6cb", transparent: true, opacity: 0.1, roughness: 0.18, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.1, fog: false,
        envMap: env, envMapIntensity: 0.55, emissive: new THREE.Color("#A5C58A"), emissiveIntensity: 0.02, depthWrite: false, side: THREE.DoubleSide
      }));
      this.edges.push(new THREE.LineBasicMaterial({ color: "#a3a69e", transparent: true, opacity: 0.45, fog: false }));
    }
    const r = rng(1448);
    for (let c = 0; c < 3; c++) for (let row = 0; row < 5; row++) for (let s = 0; s < 4; s++) {
      const home = new THREE.Vector3((c - 1) * W, (2 - row) * H, (1.5 - s) * D);
      const dir = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize();
      const loose = home.clone().multiplyScalar(1.35).addScaledVector(dir, 1.1 + r() * 1.7);
      const looseQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 6.28, r() * 6.28, r() * 6.28));
      const mesh = new THREE.Mesh(geo, this.mats[row]);
      mesh.add(new THREE.LineSegments(eg, this.edges[row]));
      mesh.renderOrder = 2;
      this.inner.add(mesh);
      this.blocks.push({ mesh, row, home, loose, looseQ, delay: r(), seed: r() * 100 });
    }
  }

  /* text labels on the faces, drawn once the web fonts are ready */
  buildLabels() {
    const make = (text: string, hUnits: number) => {
      const cv = document.createElement("canvas");
      const ctx = cv.getContext("2d")!;
      const px = 72, font = `500 ${px}px "Inter Variable", Inter, system-ui, sans-serif`;
      ctx.font = font;
      (ctx as any).letterSpacing = "10px";
      const w = Math.ceil(ctx.measureText(text.toUpperCase()).width) + 70;
      cv.width = w; cv.height = px + 40;
      ctx.font = font; (ctx as any).letterSpacing = "10px";
      ctx.fillStyle = "rgba(23, 26, 23, 0.62)";
      ctx.beginPath(); (ctx as any).roundRect ? (ctx as any).roundRect(0, 0, cv.width, cv.height, cv.height / 2) : ctx.rect(0, 0, cv.width, cv.height); ctx.fill();
      ctx.fillStyle = "#F1F0E9"; ctx.textBaseline = "middle";
      ctx.fillText(text.toUpperCase(), 35, cv.height / 2 + 2);
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(hUnits * (cv.width / cv.height), hUnits), mat);
      mesh.renderOrder = 3;
      return mesh;
    };
    // components, read along the left of the front face
    COMPONENTS.forEach((t, row) => {
      const m = make(t, 0.15);
      const w = (m.geometry as THREE.PlaneGeometry).parameters.width;
      m.position.set(-1.5 * W - 0.14 - w / 2, (2 - row) * H, 2 * D);
      this.inner.add(m); this.labels.push({ mesh: m, kind: "row", row });
    });
  }

  update(t: number, time: number, life: number, reduce: boolean) {
    const rows = cosoRows(t), glow = cosoGlow(t);
    rows.forEach((p, i) => {
      if (p > 0.985 && this.lockAt[i] < 0) this.lockAt[i] = time;
      if (p < 0.9) this.lockAt[i] = -1;
      const flash = this.lockAt[i] >= 0 ? Math.exp(-(time - this.lockAt[i]) * 1.6) : 0;
      const m = this.mats[i];
      m.opacity = 0.07 + p * 0.1 + glow * 0.1;
      m.color.copy(this.glass).lerp(this.forest, glow * 0.75);
      m.emissive.copy(this.accent);
      m.emissiveIntensity = 0.02 + flash * 1.1 + p * 0.06 + glow * (1.0 + 0.25 * Math.sin(time * 1.4 + i));
      const e = this.edges[i];
      e.color.set("#a3a69e").lerp(new THREE.Color("#A5C58A"), Math.max(p * 0.65, flash, glow));
      e.opacity = Math.min(1, 0.5 + p * 0.35 + flash * 0.15 + glow * 0.3);
      if (glow > 0) e.color.lerp(this.bright, glow * 0.6);
    });
    const drift = reduce ? 0 : 1;
    for (const b of this.blocks) {
      const p = easeOut(smooth(b.delay * 0.4, b.delay * 0.4 + 0.6, rows[b.row]));
      const m = b.mesh;
      m.position.copy(b.loose);
      m.position.x += Math.sin(time * 0.35 + b.seed) * 0.35 * drift;
      m.position.y += Math.sin(time * 0.5 + b.seed * 1.7) * 0.3 * drift;
      m.position.z += Math.cos(time * 0.3 + b.seed) * 0.35 * drift;
      m.position.lerp(b.home, p);
      this.q.copy(b.looseQ);
      if (drift) this.q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(time * 0.2 + b.seed, time * 0.15, 0)));
      m.quaternion.copy(this.q).slerp(new THREE.Quaternion(), p);
      // locked blocks breathe apart slightly at the very end, like the cube is lit from within
      if (glow > 0) m.position.addScaledVector(b.home, glow * 0.012 * (1 + Math.sin(time * 1.2)));
    }
    for (const l of this.labels) {
      const o = l.kind === "row" ? smooth(0.7, 1, rows[l.row]) * (0.55 + 0.45 * life) : glow;
      (l.mesh.material as THREE.MeshBasicMaterial).opacity = o * 0.9;
      l.mesh.visible = o > 0.01;
    }
    this.core.intensity = glow * 6;
  }
}
