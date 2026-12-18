import { ABOUT, CREDENTIALS } from "../content";

export default function About() {
  return (
    <section id="about" className="about" aria-labelledby="about-h">
      <div className="wrap">
        <p className="eyebrow" data-reveal>01 · The professional</p>
        <h2 id="about-h" className="quote" data-reveal>
          <span className="qm" aria-hidden="true">“</span>{ABOUT.quote}
        </h2>
        <dl className="field-notes">
          {ABOUT.facts.map(f => (
            <div className="note" key={f.k} data-reveal>
              <dt>{f.k}</dt>
              <dd>{f.v}</dd>
            </div>
          ))}
        </dl>
        <div className="badges" data-reveal aria-label="Certifications and memberships">
          {CREDENTIALS.map(c => <span key={c.c} title={`${c.t} · ${c.s}`}>{c.c}</span>)}
        </div>
      </div>
    </section>
  );
}
