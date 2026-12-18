import { INTRO } from "../content";

export default function Intro({ entered, onEnter, ready }: { entered: boolean; onEnter: () => void; ready: boolean }) {
  return (
    <section id="intro" className={`intro ${entered ? "entered" : ""} ${ready ? "ready" : ""}`} aria-label="Introduction">
      <div className="intro-top">
        <p className="eyebrow">The world of risk &amp; control</p>
      </div>
      <div className="intro-main">
        <h1 className="intro-name">
          <span className="line"><span>{INTRO.first}</span></span>
          <span className="line sub"><span>{INTRO.last}</span></span>
        </h1>
        <div className="intro-meta">
          <p className="intro-role">{INTRO.role}</p>
          <p className="intro-motto">{INTRO.motto.map((m, i) => <span key={i} style={{ transitionDelay: `${0.9 + i * 0.18}s` }}>{m}</span>)}</p>
        </div>
        <p className="intro-statement">{INTRO.statement}</p>
      </div>
      <div className="intro-foot">
        <button className="enter" type="button" onClick={onEnter} disabled={entered} aria-label="Enter the experience">
          <svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="56" /></svg>
          <span>Enter<br />experience</span>
        </button>
        <p className="scroll-cue" aria-hidden={!entered}><i />Scroll to explore</p>
      </div>
    </section>
  );
}
