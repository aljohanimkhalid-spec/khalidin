import { useEffect, useRef, useState } from "react";
import { RISKS } from "../content";

/* ---------- Case 01: three-way match ---------- */
const DOCS = [
  { po: "PO-1041", q: [120, 120, 120], p: ["45.00", "45.00"], st: "ok", why: "PO, receipt and invoice agree" },
  { po: "PO-1042", q: [60, 60, 60], p: ["310.00", "335.00"], st: "flag", why: "Invoice price above PO price" },
  { po: "PO-1043", q: [200, 180, 200], p: ["12.50", "12.50"], st: "flag", why: "Billed for more than was received" },
  { po: "PO-1044", q: [40, 40, 40], p: ["980.00", "980.00"], st: "flag", why: "PO approved after the invoice date" },
  { po: "PO-1045", q: [15, 15, 15], p: ["2,400", "2,400"], st: "flag", why: "Same user raised the PO and received the goods" },
  { po: "none", q: [0, 0, 3], p: ["", "7,150"], st: "flag", why: "Combined voucher, no PO line to match" }
];

function ThreeWay() {
  const [step, setStep] = useState(-1);
  const timer = useRef<number>(0);
  const run = () => {
    clearInterval(timer.current);
    setStep(0);
    let s = 0;
    timer.current = window.setInterval(() => { s++; setStep(s); if (s >= DOCS.length) clearInterval(timer.current); }, 520);
  };
  useEffect(() => () => clearInterval(timer.current), []);
  const found = DOCS.filter((d, i) => i < step && d.st === "flag").length;
  return (
    <div className="tw">
      <div className="tw-head">
        <span>Purchase order</span><span>Goods received</span><span>Invoice</span><span>Result</span>
      </div>
      {DOCS.map((d, i) => {
        const done = i < step, now = i === step;
        return (
          <div key={i} className={`tw-row ${done ? d.st : ""} ${now ? "scan" : ""}`}>
            <span className="doc"><b>{d.po === "none" ? "No PO" : d.po}</b>{d.q[0] ? `${d.q[0]} × ${d.p[0]}` : ""}</span>
            <span className="doc"><b>{d.po === "none" ? "No GRN" : "GRN"}</b>{d.q[1] ? `${d.q[1]} received` : ""}</span>
            <span className="doc"><b>INV</b>{d.q[0] ? `${d.q[2]} × ${d.p[1]}` : `${d.q[2]} invoices · ${d.p[1]}`}</span>
            <span className="res">{done ? (d.st === "ok" ? "✓ Matched" : `⚑ ${d.why}`) : now ? "Matching…" : ""}</span>
          </div>
        );
      })}
      <div className="tw-foot">
        <button type="button" className="btn" onClick={run} data-ui>{step < 0 ? "Run the three-way match" : "Run again"}</button>
        <span className="mono">{step < 0 ? "6 records waiting" : `${Math.min(step, DOCS.length)}/6 tested · ${found} exceptions`}</span>
      </div>
      <p className="tiny">Illustrative records showing the method. Client data stays confidential.</p>
    </div>
  );
}

/* ---------- Case 02: inventory movements and work-order variance ---------- */
const WO = [
  { id: "WO-A", plan: 100, act: 103 }, { id: "WO-B", plan: 80, act: 79 }, { id: "WO-C", plan: 120, act: 151 },
  { id: "WO-D", plan: 60, act: 62 }, { id: "WO-E", plan: 90, act: 74 }
];
function Inventory() {
  const max = 160;
  return (
    <div className="inv">
      <svg className="flow" viewBox="0 0 520 120" role="img" aria-label="Inventory movement: receipts into stock, issues to work orders, and adjustments">
        {[["Receipts", 20], ["On hand", 190], ["Work orders", 360]].map(([t, x]) => (
          <g key={t as string}><rect x={x as number} y="38" width="130" height="44" rx="22" /><text x={(x as number) + 65} y="65">{t}</text></g>
        ))}
        <path id="f1" d="M150 60 H190" /><path id="f2" d="M320 60 H360" />
        <path className="adj" d="M255 82 V108 H430 V82" />
        <text className="small" x="342" y="104">Adjustments</text>
        {[0, 1, 2].map(i => <circle key={i} r="3.2" className="dot"><animateMotion dur="2.4s" begin={`${i * 0.8}s`} repeatCount="indefinite" path="M150 60 H190 M190 60 H320 M320 60 H360" /></circle>)}
      </svg>
      <div className="wo">
        <p className="wo-t">Work-order consumption · planned vs. actual</p>
        {WO.map(w => {
          const v = ((w.act - w.plan) / w.plan) * 100, out = Math.abs(v) > 10;
          return (
            <div key={w.id} className={`wo-row ${out ? "out" : ""}`}>
              <span className="mono">{w.id}</span>
              <span className="bars"><i style={{ width: `${(w.plan / max) * 100}%` }} /><b style={{ width: `${(w.act / max) * 100}%` }} /></span>
              <span className="mono">{v > 0 ? "+" : ""}{v.toFixed(0)}%</span>
            </div>
          );
        })}
        <p className="tiny">Illustrative figures. Variances beyond tolerance are picked out for investigation.</p>
      </div>
    </div>
  );
}

/* ---------- Case 03: interactive 5x5 risk matrix ---------- */
const level = (s: number) => (s >= 15 ? "crit" : s >= 10 ? "high" : s >= 5 ? "med" : "low");
const LEVEL_NAME: Record<string, string> = { crit: "Critical", high: "High", med: "Medium", low: "Low" };
function Matrix() {
  const [sel, setSel] = useState(0);
  const r = RISKS[sel];
  return (
    <div className="mx">
      <div className="mx-inputs" aria-label="Inputs">
        {["Organization information", "Policies", "Procedures", "Interviews", "Prior audit reports"].map((t, i) => (
          <span key={t} style={{ animationDelay: `${i * 0.25}s` }}>{t}</span>
        ))}
      </div>
      <div className="mx-body">
        <div className="mx-grid" role="grid" aria-label="Risk heat map, likelihood by impact">
          <span className="ax ax-y">Likelihood</span><span className="ax ax-x">Impact</span>
          {[5, 4, 3, 2, 1].map(L => [1, 2, 3, 4, 5].map(I => {
            const here = RISKS.map((x, k) => ({ x, k })).filter(o => o.x.l === L && o.x.i === I);
            return (
              <div key={`${L}${I}`} className={`cell ${level(L * I)}`} role="gridcell">
                {here.map(o => (
                  <button key={o.x.id} type="button" className={`pin ${sel === o.k ? "on" : ""}`} onClick={() => setSel(o.k)} aria-label={o.x.t} data-ui>{o.x.id.slice(1)}</button>
                ))}
              </div>
            );
          }))}
        </div>
        <div className="mx-detail" aria-live="polite">
          <p className="eyebrow">{r.area}</p>
          <h4>{r.t}</h4>
          <dl>
            <div><dt>Likelihood</dt><dd>{r.l} / 5</dd></div>
            <div><dt>Impact</dt><dd>{r.i} / 5</dd></div>
            <div><dt>Rating</dt><dd className={level(r.l * r.i)}>{LEVEL_NAME[level(r.l * r.i)]} · {r.l * r.i}</dd></div>
          </dl>
          <ol className="mx-list">
            {RISKS.map((x, k) => <li key={x.id}><button type="button" className={sel === k ? "on" : ""} onClick={() => setSel(k)} data-ui><span>{x.id}</span>{x.t}</button></li>)}
          </ol>
        </div>
      </div>
      <p className="tiny">Risk themes from real group work. Positions on the map are illustrative; actual ratings stay confidential.</p>
    </div>
  );
}

const CASES = [
  {
    n: "01", t: "Procurement & Vendor Risk",
    brief: "A high-volume purchasing cycle across local and international suppliers. The question: does every payment trace back to an approved order and a confirmed receipt?",
    evidence: ["Invoice analysis across the full purchasing population", "Purchase order verification and approval timing", "Goods received note verification", "Vendor concentration analysis"],
    found: ["Vendor billing anomalies and invoice discrepancies", "Purchase orders approved after the invoice", "Buyers also receiving the goods they ordered", "Combined payment vouchers that defeat the three-way match"],
    controls: ["System-enforced PO approval before commitment", "Automatic payment hold until PO, GRN and invoice match", "Separate ordering and receiving roles", "Periodic vendor master and concentration review"],
    viz: <ThreeWay />
  },
  {
    n: "02", t: "Inventory & Operational Controls",
    brief: "Warehouses and production sites where the system says one thing and the shelf may say another. The work starts with clean data.",
    evidence: ["Cleaning in and out inventory transaction data", "Inventory movement analysis from receipt to issue", "Stratified sample selection for physical counts", "Work-order variance investigation"],
    found: ["Control points examined: adjustment approvals, count procedures, cut-off, and separation of custody from record-keeping"],
    controls: ["Approval and review of inventory adjustments", "Documented count procedures with independent counters", "Variance thresholds that trigger investigation"],
    viz: <Inventory />
  },
  {
    n: "03", t: "Group Risk Assessment",
    brief: "A group-wide view of where risk sits, built so the audit plan goes where it matters most.",
    evidence: ["Organizational information", "Policies and procedures", "Interviews with management", "Prior audit reports"],
    found: ["A group-wide risk heat map that ranks themes by likelihood and impact"],
    controls: ["A risk-based audit plan that follows the heat map"],
    viz: <Matrix />
  }
];

export default function Cases() {
  const [c, setC] = useState(0);
  const k = CASES[c];
  return (
    <section id="cases" className="cases" aria-labelledby="cases-h">
      <div className="wrap">
        <p className="eyebrow" data-reveal>04 · Case studies</p>
        <h2 id="cases-h" className="h-l" data-reveal>Real audit experience,<br /><em>read like an investigation.</em></h2>
        <div className="files" role="tablist" aria-label="Case files" data-reveal>
          {CASES.map((x, i) => (
            <button key={x.n} role="tab" aria-selected={c === i} className={c === i ? "on" : ""} onClick={() => setC(i)} data-ui>
              <span className="mono">Case {x.n}</span>{x.t}
            </button>
          ))}
        </div>
        <div className="casefile" role="tabpanel" key={k.n}>
          <div className="cf-text">
            <p className="stamp mono">Case file {k.n}</p>
            <h3>{k.t}</h3>
            <p className="cf-brief">{k.brief}</p>
            <div className="cf-cols">
              <div><h4>Evidence trail</h4><ul>{k.evidence.map(x => <li key={x}>{x}</li>)}</ul></div>
              <div><h4>{k.n === "02" ? "Focus" : "What surfaced"}</h4><ul>{k.found.map(x => <li key={x}>{x}</li>)}</ul></div>
              <div><h4>Recommended controls</h4><ul>{k.controls.map(x => <li key={x}>{x}</li>)}</ul></div>
            </div>
          </div>
          <div className="cf-viz">{k.viz}</div>
        </div>
      </div>
    </section>
  );
}
