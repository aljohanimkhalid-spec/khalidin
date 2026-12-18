import { useState } from "react";
import { CONTACT } from "../content";

export default function Contact() {
  const [sent, setSent] = useState(false);
  const has = !!(CONTACT.email || CONTACT.linkedin || CONTACT.cv);
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body = `${f.get("message")}\n\n${f.get("name")} · ${f.get("from")}`;
    location.href = `mailto:${CONTACT.email}?subject=${encodeURIComponent("Hello from your website")}&body=${encodeURIComponent(body)}`;
    setSent(true);
  };
  return (
    <section id="contact" className="contact" aria-labelledby="ct-h">
      <div className="wrap">
        <p className="eyebrow" data-reveal>07 · Contact</p>
        <h2 id="ct-h" className="ct-h" data-reveal>
          <span>Stronger controls.</span><span>Better decisions.</span><span><em>Sustainable value.</em></span>
        </h2>
        <p className="ct-sub" data-reveal>Let's connect and build stronger organizations.</p>
        {has ? (
          <div className="ct-grid">
            <ul className="ct-links" data-reveal>
              {CONTACT.linkedin && <li><a href={CONTACT.linkedin} target="_blank" rel="noopener">LinkedIn <span aria-hidden="true">↗</span></a></li>}
              {CONTACT.email && <li><a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></li>}
              {CONTACT.cv && <li><a href={CONTACT.cv} download>Download CV <span aria-hidden="true">↓</span></a></li>}
            </ul>
            {CONTACT.email && (
              <form className="ct-form" onSubmit={submit} data-reveal data-ui>
                <label>Name<input name="name" required autoComplete="name" /></label>
                <label>Email<input name="from" type="email" required autoComplete="email" /></label>
                <label className="full">Message<textarea name="message" rows={4} required /></label>
                <button className="btn" type="submit">{sent ? "Opening your email app…" : "Send message"}</button>
              </form>
            )}
          </div>
        ) : (
          <p className="muted" data-reveal>Contact details are on their way.</p>
        )}
      </div>
      <footer className="foot">
        <span>Khalid Mohammed Aljohani · Internal Auditor · Riyadh</span>
        <span>© {new Date().getFullYear()}</span>
      </footer>
    </section>
  );
}
