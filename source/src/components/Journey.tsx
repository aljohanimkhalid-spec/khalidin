import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import gsap from "gsap";
import { JOURNEY, type Chapter } from "../content";

function Panel({ c, onClose }: { c: Chapter | null; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!c) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", k);
    ref.current?.querySelector<HTMLButtonElement>(".close")?.focus();
    return () => removeEventListener("keydown", k);
  }, [c, onClose]);
  const block = (t: string, list: string[]) => list.length ? (
    <div className="pblock"><h4>{t}</h4><ul>{list.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
  ) : null;
  return (
    <div className={`panel-shade ${c ? "open" : ""}`} onClick={onClose} data-ui>
      <aside ref={ref} className="panel" role="dialog" aria-modal="true" aria-label={c ? `${c.org} details` : undefined} onClick={e => e.stopPropagation()} data-lenis-prevent>
        {c && <>
          <button className="close" type="button" onClick={onClose} aria-label="Close">Close <span aria-hidden="true">×</span></button>
          <p className="eyebrow">Chapter {c.n}{c.now ? " · Current" : ""}</p>
          <h3>{c.org}</h3>
          <p className="prole">{c.role} · {c.place}</p>
          <p className="pline">{c.line}</p>
          {block("Responsibilities", c.responsibilities)}
          {block("Audit scope", c.scope)}
          {block("Methodologies", c.methods)}
          {block("Achievements", c.achievements)}
        </>}
      </aside>
    </div>
  );
}

export default function Journey() {
  const sec = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<Chapter | null>(null);

  useEffect(() => {
    const mm = gsap.matchMedia();
    mm.add("(min-width: 900px)", () => {
      const tr = track.current!;
      const dist = () => tr.scrollWidth - innerWidth;
      const tw = gsap.to(tr, {
        x: () => -dist(), ease: "none",
        scrollTrigger: { trigger: sec.current, start: "top top", end: () => "+=" + dist() * 1.15, pin: true, scrub: 0.6, invalidateOnRefresh: true }
      });
      gsap.utils.toArray<HTMLElement>(".chapter", tr).forEach(ch => {
        gsap.fromTo(ch.querySelectorAll(".ch-in"), { opacity: 0, y: 40 }, {
          opacity: 1, y: 0, stagger: 0.08, ease: "power3.out",
          scrollTrigger: { trigger: ch, containerAnimation: tw, start: "left 80%", end: "left 40%", scrub: true }
        });
      });
    });
    return () => mm.revert();
  }, []);

  return (
    <section id="journey" ref={sec} className="journey" aria-labelledby="journey-h">
      <div className="journey-track" ref={track}>
        <div className="journey-lead">
          <p className="eyebrow">02 · Professional journey</p>
          <h2 id="journey-h" className="h-xl">A path walked<br /><em>one engagement</em><br />at a time.</h2>
          <p className="muted">Follow the trail. Open any chapter to read the scope, methods and results.</p>
        </div>
        {JOURNEY.map(c => (
          <article className="chapter" key={c.n}>
            <div className="trail" aria-hidden="true"><i /></div>
            <span className="ch-n ch-in">{c.n}</span>
            <p className="ch-place ch-in">{c.place}{c.now && <b> · Current</b>}</p>
            <h3 className="ch-org ch-in">{c.org}</h3>
            <p className="ch-role ch-in">{c.role}</p>
            <p className="ch-line ch-in">{c.line}</p>
            <button className="open ch-in" type="button" onClick={() => setOpen(c)} data-ui>
              Open the file <span aria-hidden="true">→</span>
            </button>
          </article>
        ))}
      </div>
      {createPortal(<Panel c={open} onClose={() => setOpen(null)} />, document.body)}
    </section>
  );
}
