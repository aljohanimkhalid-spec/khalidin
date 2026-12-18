import { useEffect, useRef } from "react";
import gsap from "gsap";
import { PILLARS } from "../content";

export default function Expertise({ selected, hovered, onSelect }: { selected: number; hovered: number; onSelect: (i: number) => void }) {
  const sec = useRef<HTMLElement>(null);
  useEffect(() => {
    const st = gsap.matchMedia();
    st.add("(min-width: 0px)", () => {
      gsap.timeline({ scrollTrigger: { trigger: sec.current, start: "top top", end: "+=140%", pin: true } });
    });
    return () => st.revert();
  }, []);
  const p = PILLARS[selected];
  return (
    <section id="expertise" ref={sec} className="expertise" aria-labelledby="ex-h" style={p ? ({ "--hue": p.hue } as React.CSSProperties) : undefined}>
      <div className="ex-head">
        <p className="eyebrow">03 · Expertise</p>
        <h2 id="ex-h" className="h-l">The five pillars.</h2>
        <p className="muted hint">{selected < 0 ? "Select a monument in the clearing, or choose from the list." : "Select another pillar to change the light."}</p>
      </div>
      <div className={`ex-reveal ${p ? "on" : ""}`} aria-live="polite">
        {p && <div key={p.n} className="ex-card">
          <span className="ex-n">{p.n}</span>
          <h3>{p.t}</h3>
          <p>{p.d}</p>
        </div>}
      </div>
      <ol className="ex-list" data-ui>
        {PILLARS.map((x, i) => (
          <li key={x.n}>
            <button type="button" className={`${selected === i ? "on" : ""} ${hovered === i ? "hover" : ""}`} aria-pressed={selected === i}
              style={{ "--c": x.hue } as React.CSSProperties} onClick={() => onSelect(selected === i ? -1 : i)}>
              <span>{x.n}</span>{x.t}
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
