import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { World, KEYS } from "./world/World";
import { cosoRows, COMPONENTS } from "./world/Coso";
import { NAV, PILLARS } from "./content";
import Intro from "./components/Intro";
import About from "./components/About";
import Journey from "./components/Journey";
import Expertise from "./components/Expertise";
import Cases from "./components/Cases";
import Method from "./components/Method";
import Frameworks from "./components/Frameworks";
import Contact from "./components/Contact";

gsap.registerPlugin(ScrollTrigger);

const ORDER = ["intro", "about", "journey", "expertise", "cases", "method", "frameworks", "contact"] as const;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const worldRef = useRef<World | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const enteredRef = useRef(false);
  const [entered, setEntered] = useState(false);
  const [ready, setReady] = useState(false);
  const [noGL, setNoGL] = useState(false);
  const [active, setActive] = useState<string>("intro");
  const [pillar, setPillar] = useState(-1);
  const [hoverPillar, setHoverPillar] = useState(-1);
  const [menu, setMenu] = useState(false);
  const [coso, setCoso] = useState({ n: 0, show: false });
  const reduce = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* the 3D world */
  useEffect(() => {
    const canvas = canvasRef.current!;
    const ok = (() => { try { return !!document.createElement("canvas").getContext("webgl2"); } catch { return false; } })();
    if (!ok) { setNoGL(true); setReady(true); return; }
    let world: World | null = null;
    const id = setTimeout(() => {
      try {
        world = new World(canvas, { reduce, pillars: PILLARS });
        world.onSelect = i => setPillar(i);
        world.onHover = i => setHoverPillar(i);
        worldRef.current = world;
        (window as any).__world = world;
      } catch (e) { console.warn(e); setNoGL(true); }
      setReady(true);
    }, 60);
    return () => { clearTimeout(id); world?.dispose(); };
  }, []);

  useEffect(() => { if (worldRef.current) worldRef.current.selected = pillar; }, [pillar]);

  /* smooth scroll + scroll-driven journey through the valley */
  useEffect(() => {
    const lenis = reduce ? null : new Lenis({ lerp: 0.085, wheelMultiplier: 0.9 });
    lenisRef.current = lenis;
    (window as any).__lenis = lenis;
    if (lenis) {
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
      lenis.stop();
    }
    document.documentElement.classList.add("locked");

    let tops: number[] = [];
    const host = (el: HTMLElement) => (el.parentElement?.classList.contains("pin-spacer") ? el.parentElement : el);
    const measure = () => {
      tops = ORDER.map(id => {
        const el = document.getElementById(id);
        return el ? host(el).getBoundingClientRect().top + scrollY : 0;
      });
    };
    const keys = ORDER.map(id => KEYS[id]);
    const update = () => {
      const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
      let t = 1;
      for (let i = 0; i < ORDER.length; i++) {
        const a = tops[i], b = i + 1 < ORDER.length ? tops[i + 1] : max;
        if (y < b || i === ORDER.length - 1) {
          const k1 = i + 1 < ORDER.length ? keys[i + 1] : KEYS.end;
          t = keys[i] + (k1 - keys[i]) * clamp((y - a) / Math.max(1, b - a));
          break;
        }
      }
      const w = worldRef.current;
      if (w) {
        w.t = t;
        w.sat = enteredRef.current ? 0.14 + 0.86 * smooth(0.06, 0.93, t) : 0;
        const ex = document.getElementById("expertise");
        if (ex) { const r = ex.getBoundingClientRect(); w.interactive = r.top < innerHeight * 0.3 && r.bottom > innerHeight * 0.7; }
      }
      // which section is on screen
      let cur: string = ORDER[0];
      for (let i = 0; i < ORDER.length; i++) if (y + innerHeight * 0.45 >= tops[i]) cur = ORDER[i];
      setActive(prev => (prev === cur ? prev : cur));
      const n = cosoRows(t).filter(v => v > 0.98).length;
      const show = enteredRef.current && !(t > 0.4 && t < 0.61) && t < 0.97;
      setCoso(prev => (prev.n === n && prev.show === show ? prev : { n, show }));
      document.documentElement.style.setProperty("--life", String(w ? w.sat : enteredRef.current ? 0.14 + 0.86 * t : 0));
    };
    ScrollTrigger.addEventListener("refresh", () => { measure(); update(); });
    addEventListener("scroll", update, { passive: true });
    const tick = () => update();
    gsap.ticker.add(tick);
    requestAnimationFrame(() => { ScrollTrigger.refresh(); });

    // reveal-on-scroll for text
    const ctx = gsap.context(() => {
      ScrollTrigger.batch("[data-reveal]", {
        start: "top 88%",
        onEnter: els => gsap.to(els, { opacity: 1, y: 0, duration: reduce ? 0.01 : 1.1, ease: "power3.out", stagger: 0.08, overwrite: true })
      });
    });
    return () => { ctx.revert(); lenis?.destroy(); removeEventListener("scroll", update); gsap.ticker.remove(tick); };
  }, []);

  const enter = useCallback((then?: () => void) => {
    if (enteredRef.current) { then?.(); return; }
    enteredRef.current = true;
    setEntered(true);
    document.documentElement.classList.remove("locked");
    lenisRef.current?.start();
    const w = worldRef.current;
    if (w) { const o = { s: 0 }; gsap.to(o, { s: 0.14, duration: reduce ? 0.01 : 2.6, ease: "power2.inOut", onUpdate: () => { w.sat = o.s; } }); }
    setTimeout(() => { ScrollTrigger.refresh(); then?.(); }, 120);
  }, []);

  const go = useCallback((id: string) => {
    enter(() => {
      const el = document.getElementById(id);
      if (!el) return;
      const target = el.parentElement?.classList.contains("pin-spacer") ? el.parentElement : el;
      if (lenisRef.current) lenisRef.current.scrollTo(target, { duration: 2.2 });
      else target.scrollIntoView();
    });
  }, [enter]);

  return (
    <>
      <canvas ref={canvasRef} className={`world ${ready ? "on" : ""} ${noGL ? "nogl" : ""}`} aria-hidden="true" />
      <div className="grain-fallback" aria-hidden="true" />
      <header className={`nav ${entered ? "in" : ""} ${menu ? "menu-open" : ""}`}>
        <a href="#intro" className="mark" onClick={e => { e.preventDefault(); go("intro"); }} aria-label="Khalid Aljohani, home">K<span>·</span>A</a>
        <button type="button" className="menu-btn" aria-expanded={menu} aria-controls="mainnav" onClick={() => setMenu(m => !m)}>{menu ? "Close" : "Menu"}</button>
        <nav aria-label="Main" id="mainnav">
          <ul>
            {NAV.map(n => (
              <li key={n.id}>
                <a href={`#${n.id}`} className={active === n.id ? "on" : ""} onClick={e => { e.preventDefault(); setMenu(false); go(n.id); }}>{n.label}</a>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <div className={`loader ${ready ? "done" : ""}`} aria-hidden="true"><span>Preparing the environment</span></div>
      {!noGL && (
        <aside className={`coso-cap ${coso.show ? "on" : ""} ${coso.n === 5 ? "done" : ""}`} aria-label="Internal control progress">
          <p className="mono">Internal control · COSO</p>
          <ol>{COMPONENTS.map((c, i) => <li key={c} className={i < coso.n ? "in" : ""}>{c}</li>)}</ol>
          <p className="coso-n"><b>{coso.n}</b> / 5 components in place</p>
        </aside>
      )}
      <main>
        <Intro entered={entered} onEnter={() => enter()} ready={ready} />
        <About />
        <Journey />
        <Expertise selected={pillar} hovered={hoverPillar} onSelect={setPillar} />
        <Cases />
        <Method />
        <Frameworks />
        <Contact />
      </main>
    </>
  );
}
