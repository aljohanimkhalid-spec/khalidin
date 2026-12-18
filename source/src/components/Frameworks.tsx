import { CREDENTIALS, FRAMEWORKS, TOOLS } from "../content";

export default function Frameworks() {
  return (
    <section id="frameworks" className="frameworks" aria-labelledby="fw-h">
      <div className="wrap">
        <p className="eyebrow" data-reveal>06 · Professional frameworks</p>
        <h2 id="fw-h" className="h-l" data-reveal>The standards<br /><em>behind every opinion.</em></h2>
        <ol className="fw-list">
          {FRAMEWORKS.map((f, i) => (
            <li key={f.t} data-reveal>
              <span className="mono">{String(i + 1).padStart(2, "0")}</span>
              <strong>{f.t}</strong>
              <em>{f.s}</em>
            </li>
          ))}
        </ol>
        <div className="fw-split">
          <div data-reveal>
            <h3 className="mono">Tools</h3>
            <ul className="tools">{TOOLS.map(t => <li key={t}>{t}</li>)}</ul>
          </div>
          <div data-reveal>
            <h3 className="mono">Credentials</h3>
            <table className="creds">
              <tbody>
                {CREDENTIALS.map(c => <tr key={c.c}><th scope="row">{c.c}</th><td>{c.t}</td><td>{c.s}</td></tr>)}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
