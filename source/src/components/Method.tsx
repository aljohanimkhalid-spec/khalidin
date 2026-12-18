import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { METHOD } from "../content";

/* each stage gets its own small animated scene */
function Scene({ i }: { i: number }) {
  switch (i) {
    case 0: // PLAN: a route drawn across contour lines toward a target
      return (
        <svg viewBox="0 0 300 220" className="ms plan" aria-hidden="true">
          {[0, 1, 2, 3, 4].map(k => <ellipse key={k} cx="190" cy="100" rx={30 + k * 26} ry={18 + k * 17} className="contour" />)}
          <path className="route" d="M30 190 C 70 150, 60 120, 110 120 S 170 70, 190 100" />
          <circle cx="190" cy="100" r="7" className="target" /><circle cx="190" cy="100" r="16" className="ring" />
          <circle cx="30" cy="190" r="4" className="start" />
        </svg>
      );
    case 1: // IDENTIFY: a process chain scanned by a lens, one weak link
      return (
        <svg viewBox="0 0 300 220" className="ms identify" aria-hidden="true">
          {[0, 1, 2, 3].map(k => <g key={k}><rect x={18 + k * 70} y="92" width="52" height="36" rx="6" className={k === 2 ? "weak" : "node"} />{k < 3 && <path d={`M${70 + k * 70} 110 H${88 + k * 70}`} className="link" />}</g>)}
          <g className="lens"><circle cx="0" cy="0" r="30" /><path d="M21 21 L40 40" /></g>
        </svg>
      );
    case 2: // TEST: a checklist ticking itself, one exception
      return (
        <svg viewBox="0 0 300 220" className="ms test" aria-hidden="true">
          {[0, 1, 2, 3, 4].map(k => (
            <g key={k} style={{ animationDelay: `${k * 0.45}s` }} className={`item ${k === 3 ? "ex" : ""}`}>
              <rect x="60" y={30 + k * 34} width="18" height="18" rx="4" className="box" />
              <path d={k === 3 ? `M64 ${34 + k * 34} L74 ${44 + k * 34} M74 ${34 + k * 34} L64 ${44 + k * 34}` : `M63 ${39 + k * 34} L68 ${44 + k * 34} L76 ${34 + k * 34}`} className="tick" />
              <rect x="92" y={35 + k * 34} width={k === 3 ? 120 : 150 - k * 12} height="8" rx="4" className="bar" />
            </g>
          ))}
        </svg>
      );
    case 3: // REPORT: lines writing onto a page, then a seal
      return (
        <svg viewBox="0 0 300 220" className="ms report" aria-hidden="true">
          <rect x="85" y="20" width="130" height="180" rx="6" className="page" />
          {[0, 1, 2, 3, 4, 5, 6].map(k => <path key={k} d={`M103 ${52 + k * 18} H${190 - (k % 3) * 22}`} className="ln" style={{ animationDelay: `${k * 0.22}s` }} />)}
          <g className="seal"><circle cx="196" cy="170" r="20" /><path d="M187 170 L194 177 L206 163" /></g>
        </svg>
      );
    default: // FOLLOW UP: the loop closes and the finding turns green
      return (
        <svg viewBox="0 0 300 220" className="ms follow" aria-hidden="true">
          <circle cx="150" cy="110" r="62" className="track" />
          <circle cx="150" cy="110" r="62" className="loop" />
          <path d="M210 92 L214 110 L196 106" className="arrow" />
          <circle cx="150" cy="110" r="22" className="core" />
          <path d="M140 110 L147 117 L161 102" className="ok" />
        </svg>
      );
  }
}

export default function Method() {
  const sec = useRef<HTMLElement>(null);
  const [i, setI] = useState(0);
  const [desk, setDesk] = useState(true);
  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add("(min-width: 900px)", () => {
      setDesk(true);
      ScrollTrigger.create({
        trigger: sec.current, start: "top top", end: "+=360%", pin: true,
        onUpdate: s => setI(Math.min(4, Math.floor(s.progress * 5)))
      });
    });
    mm.add("(max-width: 899px)", () => { setDesk(false); });
    return () => mm.revert();
  }, []);

  return (
    <section id="method" ref={sec} className={`method ${desk ? "desk" : "stack"}`} aria-labelledby="method-h">
      <div className="m-head">
        <p className="eyebrow">05 · Methodology</p>
        <h2 id="method-h" className="h-l">How I audit.</h2>
      </div>
      {desk ? (
        <div className="m-stage">
          <ol className="m-steps">
            {METHOD.map((m, k) => (
              <li key={m.n} className={k === i ? "on" : k < i ? "past" : ""}><span className="mono">{m.n}</span>{m.t}</li>
            ))}
          </ol>
          <div className="m-scene" key={i}><Scene i={i} /></div>
          <div className="m-copy" key={`c${i}`}>
            <span className="m-big">{METHOD[i].n}</span>
            <h3>{METHOD[i].t}</h3>
            <p>{METHOD[i].d}</p>
          </div>
        </div>
      ) : (
        <ol className="m-mobile">
          {METHOD.map((m, k) => (
            <li key={m.n}>
              <div className="m-scene"><Scene i={k} /></div>
              <span className="mono">{m.n}</span><h3>{m.t}</h3><p>{m.d}</p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
