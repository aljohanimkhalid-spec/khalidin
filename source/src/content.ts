/* Everything the site says lives here, taken from Khalid's CV.
   Fill in LinkedIn, email and the CV file to turn on the contact buttons. */

export const CONTACT = {
  linkedin: "",
  email: "",
  cv: "" // e.g. "Khalid-Aljohani-CV.pdf" placed in the site root
};

export const NAV = [
  { id: "method", label: "Explore" },
  { id: "about", label: "About" },
  { id: "journey", label: "Experience" },
  { id: "expertise", label: "Expertise" },
  { id: "cases", label: "Case studies" },
  { id: "contact", label: "Contact" }
];

export const INTRO = {
  first: "Khalid",
  last: "Mohammed Aljohani",
  role: "Internal Auditor",
  motto: ["Risk.", "Control.", "Governance."],
  statement:
    "I help organizations understand risk, strengthen internal controls, and create sustainable business value through independent assurance and practical recommendations."
};

export const ABOUT = {
  quote:
    "Beyond identifying weaknesses, I focus on understanding how organizations operate and how their controls can become stronger.",
  facts: [
    { k: "Education", v: "Bachelor's Degree in Accounting" },
    { k: "Role", v: "Senior Internal Auditor, Alkhorayef Group" },
    { k: "Certification", v: "CIA Candidate, The Institute of Internal Auditors" },
    { k: "Environments", v: "Holding companies, industrial operations and corporate groups" },
    { k: "Focus", v: "Internal audit, risk assessment, governance and operational assurance" },
    { k: "Base", v: "Riyadh, Saudi Arabia" }
  ]
};

export type Chapter = {
  n: string; org: string; role: string; place: string; now?: boolean; line: string;
  responsibilities: string[]; scope: string[]; methods: string[]; achievements: string[];
};

export const JOURNEY: Chapter[] = [
  {
    n: "01", org: "Alkhorayef Group", role: "Senior Internal Auditor", place: "Shared Services · Riyadh", now: true,
    line: "Risk-based engagements across the group's industrial and commercial companies.",
    responsibilities: [
      "Plan and execute risk-based audit engagements across group entities",
      "Prepare findings with root causes, risks and practical recommendations",
      "Agree action plans with management and run follow-up reviews"
    ],
    scope: [
      "Procure-to-pay, local and international purchasing",
      "Sales and marketing",
      "HR and payroll, including end-of-service settlements",
      "Warehousing and physical inventory counts",
      "Health, safety and environment"
    ],
    methods: [
      "Full-population analytics on Oracle EBS extracts",
      "Three-way match testing of PO, goods receipt and invoice",
      "Segregation of duties and approval timing analysis",
      "Vendor concentration analysis",
      "Workpapers managed in TeamMate"
    ],
    achievements: [
      "Surfaced systemic control gaps such as retrospective PO approvals, missing three-way match and segregation of duties conflicts",
      "Tested end-of-service cases against the HR policy manual and Saudi Labor Law",
      "Built reusable Excel and Python testing workpapers that speed up sample selection and reconciliation"
    ]
  },
  {
    n: "02", org: "MHR Holding Company", role: "Internal Auditor", place: "Saudi Arabia",
    line: "Where data analytics became part of how I audit.",
    responsibilities: [
      "Audited procure-to-pay and sales cycles",
      "Translated audit procedures into automated tests"
    ],
    scope: ["Procure-to-pay", "Sales cycle"],
    methods: [
      "Odoo ERP data analysis",
      "Exposure to SAP S/4HANA and Oracle environments",
      "Reporting in Power BI and Tableau"
    ],
    achievements: [
      "Built an audit automation tool in Python and Streamlit that loads ERP data and returns exceptions",
      "Designed AuditFlow, a procure-to-pay rules engine with 34 test rules"
    ]
  },
  {
    n: "03", org: "Golden Fingers Veterinary Clinic", role: "Internal Auditor", place: "Saudi Arabia",
    line: "Hands-on internal audit in a smaller, service-based organization.",
    responsibilities: ["Internal audit role"],
    scope: [], methods: [], achievements: []
  },
  {
    n: "04", org: "Yanbu United Company (YUNIGREEN)", role: "Associate Internal Auditor", place: "Yanbu",
    line: "Where the story began.",
    responsibilities: ["First internal audit role"],
    scope: [], methods: [], achievements: []
  }
];

export const PILLARS = [
  { n: "01", t: "Internal Audit", d: "Risk-based audit planning, audit execution, assurance and advisory engagements.", hue: "#A5C58A" },
  { n: "02", t: "Risk Management", d: "Risk identification, assessment, prioritization and risk heat maps.", hue: "#D9B26F" },
  { n: "03", t: "Internal Controls", d: "Control design, operating effectiveness, segregation of duties and control testing.", hue: "#8FB8A8" },
  { n: "04", t: "Governance", d: "Corporate governance, Audit Committee reporting and accountability.", hue: "#B9A7D6" },
  { n: "05", t: "Data Analytics", d: "Excel, Power BI, analytical procedures, exception reporting and data-driven audit testing.", hue: "#8FB0D9" }
];

export const METHOD = [
  { n: "01", t: "Plan", d: "Understand the business, establish objectives, and assess risks." },
  { n: "02", t: "Identify", d: "Understand processes, controls, and potential weaknesses." },
  { n: "03", t: "Test", d: "Perform walkthroughs, control testing, substantive procedures, and analytical reviews." },
  { n: "04", t: "Report", d: "Communicate findings, root causes, risks, and recommendations." },
  { n: "05", t: "Follow up", d: "Evaluate management action plans and validate remediation." }
];

export const FRAMEWORKS = [
  { t: "IIA Global Internal Audit Standards", s: "Professional practice" },
  { t: "COSO Internal Control Framework", s: "Control design and evaluation" },
  { t: "Risk-Based Internal Auditing", s: "Planning and prioritization" },
  { t: "Enterprise Risk Management", s: "Risk identification and appetite" },
  { t: "IFRS", s: "Financial reporting" },
  { t: "Governance, Risk & Compliance", s: "Integrated assurance" }
];

export const TOOLS = ["Microsoft Excel", "Power BI", "SAP S/4HANA", "Oracle EBS", "Odoo", "TeamMate", "Python", "Microsoft Office"];

export const CREDENTIALS = [
  { c: "CIA", t: "Certified Internal Auditor", s: "Candidate" },
  { c: "GRCP", t: "GRC Professional", s: "OCEG" },
  { c: "GRCA", t: "GRC Audit", s: "OCEG" },
  { c: "IRMP", t: "Integrated Risk Management Professional", s: "OCEG" },
  { c: "IPMP", t: "Integrated Policy Management Professional", s: "OCEG" },
  { c: "IAAP", t: "Integrated Audit & Assurance Professional", s: "OCEG" },
  { c: "IIA", t: "The Institute of Internal Auditors", s: "Member" },
  { c: "SOCPA", t: "Saudi Organization for Chartered and Professional Accountants", s: "Member" }
];

/* Risk themes for the 5x5 matrix. Positions are illustrative: real ratings stay confidential. */
export const RISKS = [
  { id: "R1", t: "Procurement approvals bypassed", l: 4, i: 4, area: "Procure-to-pay" },
  { id: "R2", t: "Segregation of duties conflicts", l: 4, i: 3, area: "Access & roles" },
  { id: "R3", t: "Vendor concentration", l: 3, i: 4, area: "Supply" },
  { id: "R4", t: "Inventory records vs. physical stock", l: 3, i: 3, area: "Warehousing" },
  { id: "R5", t: "Payroll and end-of-service errors", l: 2, i: 3, area: "HR" },
  { id: "R6", t: "Import documentation and VAT exposure", l: 2, i: 4, area: "Compliance" },
  { id: "R7", t: "FX rates in inventory valuation", l: 3, i: 2, area: "Finance" },
  { id: "R8", t: "HSE incident reporting", l: 2, i: 5, area: "HSE" }
];
