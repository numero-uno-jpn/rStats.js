// The differences database (differences/): loading, saving, rendering the documents and checking. Written for
// rStats.js. The CLI is scripts/differences.mjs; the layout and the workflow are described in differences/README.md.
//
// differences/document.json  the skeleton of the documents as they were imported (before 2026-11-30's tables): the
//                            anchors (headings, entries, tables) in order with the lines before each; the documents
//                            now take from it the introduction, the column labels of the old tables and the notes
//                            between the entries (appendices A and B)
// differences/entries/*.json one file per top-level section of the old documents ("##"): its entries in that order
// differences/reports.json   the reports to R and package authors (and the candidates for one)
//
// docs/differences-from-r.md and docs/ja/differences-from-r.md are generated from these files (`render`) as tables
// by class and area (tables.mjs); differences/STATUS.md, differences/STATUS.ja.md and docs/differences/index.html too.

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, normalize, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { tagProblems } from "./tags.mjs";
import { renderTables, tableProblems } from "./tables.mjs";
import { renderReports, reportProblems } from "./reports.mjs";

export const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), "..", ".."));
export const DB_DIR = join(ROOT, "differences");
export const DOC_EN = join(ROOT, "docs", "differences-from-r.md");
export const DOC_JA = join(ROOT, "docs", "ja", "differences-from-r.md");
export const STATUS_EN = join(DB_DIR, "STATUS.md");
export const STATUS_JA = join(DB_DIR, "STATUS.ja.md");
export const VIEWER = join(ROOT, "docs", "differences", "index.html");

// ---- vocabularies ----

/** What kind of difference an entry records */
export const CLASSES = {
  "r-inaccurate": "R's value is numerically inaccurate; rStats.js is closer to the truth (checked against a high-precision reference)",
  "r-fails": "R stops, returns NA/NaN/Inf or hangs where a value exists; rStats.js returns it",
  "r-bug": "R (or the package) gives a wrong result: a suspected or confirmed bug; rStats.js does not imitate it",
  "design-choice": "rStats.js deliberately differs (interface, defaults, conventions, scope, an exact method instead of an approximation)",
  "matched": "rStats.js deliberately matches R, including R's quirks",
  "unsupported": "a feature of R that rStats.js does not offer",
  note: "background or context, not a difference by itself",
};

/** The judgement of whether R is in error */
export const VERDICTS = {
  "n/a": "not a question of a bug in R",
  suspected: "an error in R is suspected (from the output; not yet confirmed)",
  confirmed: "an error in R confirmed (by reading R's source outside the clean room, by the maintainer, or by a fix in R)",
  "not-a-bug": "R's behaviour is intended or defensible",
  undecided: "under investigation",
};

/** The life of a report to R or to a package's maintainer */
export const REPORT_STATUSES = {
  candidate: "worth reporting; nothing drafted or decided yet",
  draft: "a draft exists; not sent",
  sent: "sent; no answer yet",
  acknowledged: "the maintainer answered and accepts it, or it is under discussion",
  fixed: "fixed in R or the package (record the version)",
  "wont-fix": "the maintainer declined",
  "no-response": "no answer after following up",
  withdrawn: "not to be reported (decided against)",
  unknown: "the state is not recorded: to be confirmed with the user",
};

export const REVIEW_STATUSES = ["unreviewed", "reviewed"];
export const CLASS_SOURCES = ["section", "keyword", "default", "manual"];

// ---- loading and saving ----

const readJson = (p) => JSON.parse(readFileSync(p, "utf8"));
const writeJson = (p, v) => {
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, JSON.stringify(v, null, 2) + "\n");
};

/** Loads the database: { document, files: [{ name, title, entries }], entries: Map, reports } */
export function loadDb() {
  const document = readJson(join(DB_DIR, "document.json"));
  const files = readdirSync(join(DB_DIR, "entries"))
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((name) => ({ name, ...readJson(join(DB_DIR, "entries", name)) }));
  const entries = new Map();
  for (const f of files) for (const e of f.entries) entries.set(e.id, { ...e, file: f.name });
  const reports = readJson(join(DB_DIR, "reports.json"));
  return { document, files, entries, reports };
}

/** Saves the entries (back into their files, keeping the order of each file) and the reports */
export function saveDb(db) {
  for (const f of db.files) {
    const entries = f.entries.map((e) => {
      const cur = db.entries.get(e.id);
      const { file, ...rest } = cur;
      void file;
      return rest;
    });
    writeJson(join(DB_DIR, "entries", f.name), { section: f.section, entries });
  }
  writeJson(join(DB_DIR, "reports.json"), db.reports);
  writeJson(join(DB_DIR, "document.json"), db.document);
}

export const writeDocument = (doc) => writeJson(join(DB_DIR, "document.json"), doc);
export const writeEntriesFile = (name, value) => writeJson(join(DB_DIR, "entries", name), value);
export const writeReports = (reports) => writeJson(join(DB_DIR, "reports.json"), reports);

// ---- rendering the documents ----

/** The two documents, exactly as they are to be on disk: tables by class and area (scripts/differences/tables.mjs) */
export const renderDocuments = (db) => renderTables(db);

// ---- metadata extracted from the text ----

let exportedCache;
/** The names exported by the entry points (src/entries/*.ts) */
export function exportedNames() {
  if (exportedCache) return exportedCache;
  const names = new Set();
  const dir = join(ROOT, "src", "entries");
  for (const f of readdirSync(dir)) {
    const s = readFileSync(join(dir, f), "utf8");
    for (const m of s.matchAll(/export\s*\{([^}]*)\}/g)) {
      for (const part of m[1].split(",")) {
        const t = part.trim();
        if (t === "" || t.startsWith("type ")) continue;
        names.add(t.split(/\s+as\s+/).pop().trim());
      }
    }
  }
  exportedCache = names;
  return names;
}

/** The code spans of a text, without their backticks */
const codeSpans = (text) => [...text.matchAll(/`([^`]+)`/g)].map((m) => m[1]);

/** rStats.js functions and R functions named in a text */
export function namesIn(text) {
  const exported = exportedNames();
  const functions = new Set();
  const r = new Set();
  for (const span of codeSpans(text)) {
    const head = span.match(/^([A-Za-z_][\w.]*(?:::[A-Za-z_.][\w.]*)?)\s*(\(|$)/);
    if (!head) continue;
    const name = head[1];
    if (exported.has(name)) functions.add(name);
    else if (name.includes("::") || (/[.]/.test(name) && head[2] === "(") || (head[2] === "(" && /^[a-z]/.test(name))) r.add(name.replace(/\($/, ""));
  }
  return { functions: [...functions].sort(), rFunctions: [...r].sort() };
}

/** Repository paths and URLs linked from a text written in docs/ (or docs/ja/) */
export function linksIn(text, lang) {
  const base = lang === "ja" ? join(ROOT, "docs", "ja") : join(ROOT, "docs");
  const paths = new Set();
  const urls = new Set();
  for (const m of text.matchAll(/\]\(([^)\s]+)\)/g)) {
    const target = m[1];
    if (/^https?:/.test(target)) urls.add(target);
    else if (!target.startsWith("#")) paths.add(relative(ROOT, normalize(join(base, target.split("#")[0]))));
  }
  for (const m of text.matchAll(/https?:\/\/[^\s)>\]]+/g)) urls.add(m[0].replace(/[.,;]+$/, ""));
  return { paths: [...paths].sort(), urls: [...urls].sort() };
}

const VERSION = /\((\d+\.\d+\.\d+)\)/;
/** The version a text or a heading names */
export const versionIn = (s) => s.match(VERSION)?.[1] ?? null;

// ---- classification ----

const TOP_SECTIONS = [
  [/^Where R is inaccurate/, "r-inaccurate"],
  [/^Where R fails/, "r-fails"],
  [/^Deliberate differences/, "design-choice"],
  [/^Behaviour matched to R/, "matched"],
  [/^Not supported/, "unsupported"],
];

// subsection headings that name the kind of their entries
const SUB_SECTIONS = [
  [/R is in error|R is wrong|bugs? in R/i, "r-bug"],
  [/R is inaccurate/i, "r-inaccurate"],
  [/R fails/i, "r-fails"],
  [/^Not (supported|offered)/i, "unsupported"],
  [/matched to R/i, "matched"],
];

/** The class of an entry from its sections, or from keywords for the per-version sections */
export function classify(textEn, sectionPath) {
  const top = sectionPath[0] ?? "";
  for (const [re, cls] of TOP_SECTIONS) if (re.test(top)) return { classification: cls, classSource: "section" };
  for (const h of sectionPath.slice(1)) for (const [re, cls] of SUB_SECTIONS) if (re.test(h)) return { classification: cls, classSource: "section" };
  const t = textEn;
  if (/^- (\*\*)?(Not (offered|supported|included)|Left out)/.test(t)) return { classification: "unsupported", classSource: "keyword" };
  if (/\bbugs?\b|R's (error|mistake)s?\b|an error in R\b|R is in error|R is wrong|off-by-one|R (takes|reads|uses|gives|returns|computes|picks)[^.;]{0,60}\bwrong\b|\(R's error not imitated\)/i.test(t)) return { classification: "r-bug", classSource: "keyword" };
  if (/^- (\*\*)?As R \(kept on purpose\)|^- (\*\*)?As R[:,]|^- (\*\*)?Matched to R/i.test(t)) return { classification: "matched", classSource: "keyword" };
  if (/(R stops|R fails|R errors|\(R: (an )?error|R: NA\b|R: NaN|R: Inf|R gives NA|R returns NA|R hangs|R loops|R: "[^"]+")/i.test(t)) return { classification: "r-fails", classSource: "keyword" };
  if (/(inaccurate|R's value is off|R is off by|R loses|to about \d+ digits|R stops (its search )?near|integrates them at random|R's search stops|stop near it)/i.test(t)) return { classification: "r-inaccurate", classSource: "keyword" };
  return { classification: "design-choice", classSource: "default" };
}

/** The default verdict for a class */
export const defaultVerdict = (cls) => (cls === "r-bug" ? "suspected" : "n/a");

// ---- checking ----

const ID = /^D\d{4}$/;
const RID = /^R\d{3}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Every problem of the database and of the generated files, as strings (empty when all is well) */
export function check(db, { generated = true } = {}) {
  const problems = [];
  const seen = new Set();
  const inDocument = new Set();
  for (const a of db.document.anchors) {
    if (a.kind === "entry") inDocument.add(a.id);
    if (a.kind === "table") for (const id of a.rows) inDocument.add(id);
    for (const lang of ["en", "ja"]) if (!Array.isArray(a.before?.[lang])) problems.push(`document: an anchor without its lines before (${lang})`);
  }
  const reportIds = new Set(db.reports.map((r) => r.id));
  const exported = exportedNames();
  for (const f of db.files) {
    for (const e of f.entries) {
      const at = `${f.name} ${e.id}`;
      if (!ID.test(e.id)) problems.push(`${at}: the id must be D and four digits`);
      if (seen.has(e.id)) problems.push(`${at}: duplicate id`);
      seen.add(e.id);
      if (!inDocument.has(e.id)) problems.push(`${at}: not placed in document.json`);
      if (!["item", "row"].includes(e.kind)) problems.push(`${at}: kind must be item or row`);
      for (const lang of ["en", "ja"]) if (typeof e.text?.[lang] !== "string" || e.text[lang] === "") problems.push(`${at}: no ${lang} text`);
      if (e.kind === "item" && !/^- /.test(e.text?.en ?? "")) problems.push(`${at}: an item's text starts with "- "`);
      if (e.kind === "row" && !/^\|/.test(e.text?.en ?? "")) problems.push(`${at}: a row's text starts with "|"`);
      if (!(e.classification in CLASSES)) problems.push(`${at}: unknown classification ${e.classification}`);
      if (!CLASS_SOURCES.includes(e.classSource)) problems.push(`${at}: unknown classSource ${e.classSource}`);
      if (!(e.bug?.verdict in VERDICTS)) problems.push(`${at}: unknown bug verdict ${e.bug?.verdict}`);
      if (e.classification === "r-bug" && e.bug?.verdict === "n/a") problems.push(`${at}: an r-bug entry needs a verdict other than n/a`);
      if (!REVIEW_STATUSES.includes(e.review?.status)) problems.push(`${at}: unknown review status`);
      if (e.review?.status === "reviewed" && !DATE.test(e.review?.date ?? "")) problems.push(`${at}: a review needs its date`);
      if (e.review?.status === "reviewed" && !e.review?.by) problems.push(`${at}: a review needs its reviewer (review.by: "user" or "claude")`);
      if (["confirmed", "not-a-bug"].includes(e.bug?.verdict) && !e.bug?.basis) problems.push(`${at}: a ${e.bug.verdict} verdict needs its basis`);
      for (const fn of e.functions ?? []) if (!exported.has(fn)) problems.push(`${at}: ${fn} is not exported`);
      for (const p of e.evidence ?? []) if (!existsSync(join(ROOT, p))) problems.push(`${at}: evidence ${p} does not exist`);
      for (const p of tagProblems(e, { generated })) problems.push(`${at}: ${p}`);
      for (const r of e.reports ?? []) {
        if (!reportIds.has(r)) problems.push(`${at}: unknown report ${r}`);
        else if (!db.reports.find((x) => x.id === r).entries.includes(e.id)) problems.push(`${at}: report ${r} does not list it`);
      }
    }
  }
  for (const id of inDocument) if (!seen.has(id)) problems.push(`document.json: ${id} has no entry`);
  const rseen = new Set();
  for (const r of db.reports) {
    const at = `reports.json ${r.id}`;
    if (!RID.test(r.id)) problems.push(`${at}: the id must be R and three digits`);
    if (rseen.has(r.id)) problems.push(`${at}: duplicate id`);
    rseen.add(r.id);
    if (!(r.status in REPORT_STATUSES)) problems.push(`${at}: unknown status ${r.status}`);
    if (typeof r.title !== "string" || r.title === "") problems.push(`${at}: no title`);
    if (typeof r.package !== "string" || r.package === "") problems.push(`${at}: no package`);
    for (const [k, v] of Object.entries(r.dates ?? {})) if (v !== null && !DATE.test(v)) problems.push(`${at}: dates.${k} is not YYYY-MM-DD`);
    if (["sent", "acknowledged", "fixed", "wont-fix", "no-response"].includes(r.status) && !r.dates?.sent) problems.push(`${at}: a sent report needs dates.sent`);
    if (r.status === "fixed" && !r.fixedIn) problems.push(`${at}: a fixed report needs fixedIn (the version)`);
    for (const p of [...(r.drafts ?? []), ...(r.reproductions ?? [])]) if (!existsSync(join(ROOT, p))) problems.push(`${at}: ${p} does not exist`);
    for (const id of r.entries ?? []) {
      const e = db.entries.get(id);
      if (!e) problems.push(`${at}: unknown entry ${id}`);
      else if (!(e.reports ?? []).includes(r.id)) problems.push(`${at}: entry ${id} does not list it`);
    }
  }
  for (const r of db.reports) for (const p of reportProblems(r)) problems.push(`reports.json ${r.id}: ${p}`);
  if (generated) {
    for (const [path, text] of Object.entries(renderReports(db))) {
      if (!existsSync(path) || readFileSync(path, "utf8") !== text) problems.push(`${relative(ROOT, path)} is not current (run render)`);
    }
    const docs = renderDocuments(db);
    if (readFileSync(DOC_EN, "utf8") !== docs.en) problems.push("docs/differences-from-r.md is not the rendering of the database (edit differences/ and run `node scripts/differences.mjs render`)");
    if (readFileSync(DOC_JA, "utf8") !== docs.ja) problems.push("docs/ja/differences-from-r.md is not the rendering of the database (edit differences/ and run `node scripts/differences.mjs render`)");
  }
  const docs = renderDocuments(db);
  problems.push(...tableProblems(db, docs.en, "docs/differences-from-r.md"), ...tableProblems(db, docs.ja, "docs/ja/differences-from-r.md"));
  return problems;
}

/** What needs attention: reports to follow up, drafts and candidates waiting, suspected bugs without a report */
export function dueItems(db, days) {
  const out = [];
  // (days 0: everything open, whatever the dates; the dates are the user's local ones, the clock may be UTC)
  const age = (d) => (days <= 0 ? Infinity : d ? Math.floor((Date.now() - Date.parse(d)) / 86400000) : Infinity);
  for (const r of db.reports) {
    const last = r.dates.lastChecked ?? r.dates.sent;
    if (r.status === "sent" && age(last) >= days) out.push(`${r.id} sent ${r.dates.sent}, last checked ${r.dates.lastChecked ?? "never"}: check for an answer (${r.package}: ${r.title})`);
    if (r.status === "acknowledged" && age(r.dates.lastChecked) >= days) out.push(`${r.id} acknowledged: check whether it is fixed (${r.package}: ${r.title})`);
    if (["candidate", "draft"].includes(r.status)) out.push(`${r.id} ${r.status}: decide whether to send (${r.package}: ${r.title})`);
    if (r.status === "unknown") out.push(`${r.id} unknown state: confirm with the user (${r.package}: ${r.title})`);
    if (r.status === "fixed") out.push(`${r.id} fixed in ${r.fixedIn}: update rStats.js's documents and fixtures if they depend on the old behaviour`);
  }
  for (const e of db.entries.values()) {
    if (e.classification === "r-bug" && e.reports.length === 0 && e.bug.verdict !== "not-a-bug") out.push(`${e.id} r-bug (${e.bug.verdict}) without a report: ${e.text.en.replace(/\s+/g, " ").slice(0, 80)}`);
  }
  return out;
}
