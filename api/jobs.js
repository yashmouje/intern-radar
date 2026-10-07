// Intern Radar feed.
// Tech roles: Simplify community feeds. Business roles (accounting, finance, consulting):
// polled directly from employer job boards (Workday, Greenhouse, Ashby).

const FEEDS = {
  i: "https://raw.githubusercontent.com/SimplifyJobs/Summer2026-Internships/dev/.github/scripts/listings.json",
  g: "https://raw.githubusercontent.com/SimplifyJobs/New-Grad-Positions/dev/.github/scripts/listings.json",
};

// [display name, workday host, tenant, site, home region for "N Locations" rows]
const WORKDAY = [
  ["TD", "td.wd3", "td", "TD_Bank_Careers", "ca"],
  ["BMO", "bmo.wd3", "bmo", "External", "ca"],
  ["CIBC", "cibc.wd3", "cibc", "search", "ca"],
  ["RBC", "rbc.wd3", "rbc", "RBCGLOBAL1", "ca"],
  ["Manulife", "manulife.wd3", "manulife", "MFCJH_Jobs", "ca"],
  ["Sun Life", "sunlife.wd3", "sunlife", "Campus", "ca"],
  ["Sun Life", "sunlife.wd3", "sunlife", "Experienced-Jobs", "ca"],
  ["Brookfield", "brookfield.wd5", "brookfield", "brookfield", ""],
  ["PwC", "pwc.wd3", "pwc", "Global_Campus_Careers", ""],
  ["RSM", "rsm.wd1", "rsm", "RSMCareers", "us"],
  ["Bank of America", "ghr.wd1", "ghr", "Lateral-US", "us"],
  ["Wells Fargo", "wd1.myworkdaysite", "wf", "WellsFargoJobs", "us"],
  ["Capital One", "capitalone.wd12", "capitalone", "Capital_One", "us"],
  ["BlackRock", "blackrock.wd1", "blackrock", "BlackRock_Professional", "us"],
  ["Morgan Stanley", "ms.wd5", "ms", "External", "us"],
  ["State Street", "statestreet.wd1", "statestreet", "Global", ""],
  ["Fidelity", "fmr.wd1", "fmr", "targeted", "us"],
  ["Mastercard", "mastercard.wd1", "mastercard", "CorporateCareers", ""],
  ["Visa", "visa.wd5", "visa", "Visa", ""],
  ["Northern Trust", "ntrs.wd1", "ntrs", "northerntrust", "us"],
  ["Guidehouse", "guidehouse.wd1", "guidehouse", "External", "us"],
  ["Booz Allen", "bah.wd1", "bah", "BAH_Jobs", "us"],
  ["Huron", "huron.wd1", "huron", "huroncareers", "us"],
];
const GREENHOUSE = [["Robinhood", "robinhood"], ["Brex", "brex"], ["Affirm", "affirm"], ["Stripe", "stripe"],
  ["Point72", "point72"], ["Carta", "carta"], ["Chime", "chime"], ["SoFi", "sofi"]];
const ASHBY = [["Ramp", "ramp"], ["Wealthsimple", "wealthsimple"]];
const WD_TERMS = ["intern", "co-op", "analyst", "associate", "graduate"];

const CA = /Canada|\bCAN\b|, ON\b|, BC\b|, QC\b|, AB\b|, MB\b|, SK\b|, NS\b|, NB\b|Ontario|Quebec|Québec|Alberta|British Columbia|Manitoba|Saskatchewan|Nova Scotia|New Brunswick|Toronto|Vancouver|Waterloo|Montreal|Montréal|Edmonton|Calgary|Ottawa|Halifax|Winnipeg/i;
const US = /USA|United States|, [A-Z]{2}\b(?!,? ?CAN)|New York|Chicago|Boston|San Francisco|Seattle|Austin|Dallas|Charlotte|Atlanta|Denver|Los Angeles|Miami|Washington|Philadelphia|Princeton|Wilmington|McLean|Arlington|Jersey City|Salt Lake|Phoenix|Houston|Minneapolis|St\.? Louis|Columbus|Richmond|Plano|Irvine|Remote, US/i;
const REM = /remote/i;

const SENIOR = /\b(senior|sr\.?|manager|director|vice president|vp|lead|principal|head|executive|partner|chief|specialist ii|officer|staff|expert|supervisor)\b/i;
const INTERN = /\binterns?(hip)?\b|co-?op|\bstudent\b|work term|summer 20\d\d|placement|working student|apprentice/i;
const NEWGRAD = /new grad|graduate|entry[- ]level|early career|campus|junior|trainee|rotational|program|analyst|associate|\b(i|1)\b$/i;
const ACCT = /audit|assurance|account(ing|ant)|\btax\b|taxation|controller|\bcpa\b|financial reporting|bookkeep|payroll|reconcil/i;
const CONS = /consult|advisory|strategy|deals|transaction services|valuation|restructuring|forensic|risk assurance|management consult/i;
const FIN = /financ|invest|banking|wealth|capital markets|credit|treasury|equity|asset management|portfolio|trading|trader|underwrit|actuar|insurance|fp&a|economist|research analyst|commercial|private (bank|wealth)|lending|mortgage|fund|risk|compliance|pricing|markets|analyst|associate|advisor/i;
const TECHONLY = /software|developer|engineer|data scien|machine learning|devops|cyber|cloud|frontend|backend|full[- ]?stack|\bit\b|technology/i;

function bizCategory(title) {
  if (TECHONLY.test(title) && !/audit|tax|consult|financ/i.test(title)) return null; // tech is covered by Simplify
  if (ACCT.test(title)) return "Accounting";
  if (CONS.test(title)) return "Consulting";
  if (FIN.test(title)) return "Finance";
  return null;
}
const LEVELED = /\b(II|III|IV|V|[2-5])\b|\b(experienced|lateral)\b/;
const FRONTLINE = /customer (experience|service)|client service|teller|branch|call cent|contact cent|sales|banking advisor|personal banker|associate banker|mobile|representative|agricultural/i;
function bizKind(title) {
  if (SENIOR.test(title)) return null;
  if (INTERN.test(title)) return FRONTLINE.test(title) && !/intern|co-?op/i.test(title) ? null : "i";
  if (NEWGRAD.test(title) && !LEVELED.test(title) && !FRONTLINE.test(title)) return "g";
  return null;
}
function region(loc, home) {
  const hasCa = CA.test(loc), hasUs = US.test(loc), hasRm = REM.test(loc);
  let r = (hasCa ? "ca" : "") + (hasUs ? "us" : "") + (hasRm ? "rm" : "");
  if (!r && /^\d+ Locations$/i.test(loc.trim())) r = home || "?";
  return r;
}
const daysAgo = s => !s ? 30 : /today/i.test(s) ? 0 : /yesterday/i.test(s) ? 1 : (+(s.match(/(\d+)/) || [0, 30])[1]);
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function get(url, opt = {}) {
  for (let attempt = 0; ; attempt++) {
    const r = await fetch(url, { ...opt, headers: { "user-agent": "intern-radar/1.0", ...(opt.headers || {}) }, signal: AbortSignal.timeout(9000) });
    if ((r.status === 429 || r.status >= 500) && attempt < 2) { await sleep(800 * (attempt + 1)); continue; }
    return r;
  }
}
async function pool(items, size, fn) {
  const out = []; let i = 0;
  await Promise.all(Array.from({ length: size }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k]); } }));
  return out;
}

function pushBiz(rows, co, title, loc, url, ts, home) {
  const cat = bizCategory(title), kind = bizKind(title);
  if (!cat || !kind) return;
  const reg = region(loc || "", home);
  if (!reg) return; // outside North America
  rows.push([kind, co, title, loc, url, ts, cat, 0, reg === "?" ? "" : reg, ""]);
}

async function workday([co, host, tenant, site, home], now) {
  const base = host.includes("myworkdaysite") ? `https://${host}.com` : `https://${host}.myworkdayjobs.com`;
  const seen = new Map();
  for (const term of WD_TERMS) {               // sequential per employer to stay under rate limits
    for (let offset = 0; offset < 40; offset += 20) {
      const r = await get(`${base}/wday/cxs/${tenant}/${site}/jobs`, {
        method: "POST", headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({ appliedFacets: {}, limit: 20, offset, searchText: term }),
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const posts = (await r.json()).jobPostings || [];
      for (const p of posts) if (p.externalPath && !seen.has(p.externalPath)) seen.set(p.externalPath, p);
      if (posts.length < 20) break;
    }
  }
  const rows = [];
  for (const p of seen.values())
    pushBiz(rows, co, p.title, p.locationsText || "", `${base}/en-US/${site}${p.externalPath}`, now - daysAgo(p.postedOn) * 86400, home);
  return rows;
}
async function greenhouse([co, slug]) {
  const r = await get(`https://boards-api.greenhouse.io/v1/boards/${slug}/jobs`);
  if (!r.ok) return [];
  const rows = [];
  for (const j of (await r.json()).jobs || [])
    pushBiz(rows, co, j.title, j.location?.name || "", j.absolute_url, Math.floor(Date.parse(j.first_published || j.updated_at) / 1000), "");
  return rows;
}
async function ashby([co, slug]) {
  const r = await get(`https://api.ashbyhq.com/posting-api/job-board/${slug}`);
  if (!r.ok) return [];
  const rows = [];
  for (const j of (await r.json()).jobs || [])
    pushBiz(rows, co, j.title, [j.location, ...(j.secondaryLocations || []).map(s => s.location)].filter(Boolean).join(" · "), j.jobUrl, Math.floor(Date.parse(j.publishedAt) / 1000), "");
  return rows;
}

async function simplify() {
  const rows = [];
  for (const [kind, url] of Object.entries(FEEDS)) {
    const r = await get(url);
    if (!r.ok) throw new Error(`${kind} feed returned ${r.status}`);
    for (const x of await r.json()) {
      if (!x.active || x.is_visible === false) continue;
      const locs = x.locations || [];
      const reg = (locs.some(l => CA.test(l)) ? "ca" : "") +
                  (locs.some(l => !CA.test(l) && !/^\s*remote\s*$/i.test(l)) ? "us" : "") +
                  (locs.some(l => REM.test(l)) ? "rm" : "");
      const s = x.sponsorship || "";
      rows.push([kind, x.company_name, x.title, locs.join(" · "), x.url, x.date_posted,
                 x.category || "Other", s.includes("Does Not") ? 1 : s.includes("U.S. Citizen") ? 2 : 0,
                 reg, (x.terms || []).join(", ")]);
    }
  }
  return rows;
}

// GET /api/jobs?part=tech  -> Simplify feeds (fast)
// GET /api/jobs?part=biz   -> employer job boards (slow; ~30 sources)
// Both are cached at Vercel's CDN with a long stale-while-revalidate window:
// visitors always get the last good copy instantly while a refresh runs in the background.
const FRESH = "public, s-maxage=900, stale-while-revalidate=86400";
const THIN = "public, s-maxage=60, stale-while-revalidate=600";

module.exports = async (req, res) => {
  const part = new URL(req.url, "http://x").searchParams.get("part") || "tech";
  const now = Math.floor(Date.now() / 1000);
  const status = {};
  const track = (name, p) => p.then(r => { status[name] = r.length; return r; })
                              .catch(e => { status[name] = "error: " + (e.message || e); return []; });
  try {
    let rows, failed = 0;
    if (part === "biz") {
      const [wd, rest] = await Promise.all([
        pool(WORKDAY, 6, w => track(`${w[0]} (${w[3]})`, workday(w, now))),
        Promise.all([...GREENHOUSE.map(g => track(g[0], greenhouse(g))), ...ASHBY.map(a => track(a[0], ashby(a)))]),
      ]);
      rows = [...wd.flat(), ...rest.flat()];
      failed = Object.values(status).filter(v => typeof v === "string").length;
    } else {
      rows = await track("Simplify", simplify());
      if (!rows.length) throw new Error("Simplify feeds unavailable");
    }
    const dedup = new Map();
    for (const r of rows) if (!dedup.has(r[4])) dedup.set(r[4], r);
    rows = [...dedup.values()].sort((a, b) => b[5] - a[5]);
    res.setHeader("Cache-Control", failed > 4 ? THIN : FRESH);
    res.status(200).json({ generated: now, sources: status, rows });
  } catch (e) {
    res.setHeader("Cache-Control", "no-store");
    res.status(502).json({ error: String(e.message || e), sources: status });
  }
};
