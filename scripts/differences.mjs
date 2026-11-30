// The command line of the differences database (differences/README.md describes it). Written for rStats.js.
//
//   node scripts/differences.mjs check                 validate the database and that the generated files are current
//   node scripts/differences.mjs render                write docs/differences-from-r.md (en, ja), differences/STATUS*.md, docs/differences/index.html
//   node scripts/differences.mjs stats                 counts by class, verdict, review and version
//   node scripts/differences.mjs list [filters]        --class X --verdict X --review X --version X --fn name --report R001
//                                                      --tag area:x (repeat --tag, comma-separate: all must match)
//                                                      --text regex --section regex --json
//   node scripts/differences.mjs show D0123 | R001
//   node scripts/differences.mjs set D0123 key=value ...   e.g. classification=r-bug bug.verdict=confirmed
//                                                          review.status=reviewed review.date=2026-12-01 (+= appends to a list)
//   node scripts/differences.mjs add --after D0123 --en-file a.md --ja-file b.md [key=value ...]
//   node scripts/differences.mjs report new --package pROC --title "..." [key=value ...]
//   node scripts/differences.mjs report set R001 key=value ...
//   node scripts/differences.mjs report draft R016 [--review issue579.md] [--force]   a first text to send (bugReport)
//   node scripts/differences.mjs report submit R016 --on YYYY-MM-DD --channel r-bugzilla --ref PR#19xxx --url ...
//                                                      the submission: the text as sent frozen in differences/reports/sent/
//   node scripts/differences.mjs report repro [R016 ...] [--no-devel]   run the texts' reproductions on R 4.6.2 (and
//                                                      R-devel) and record the transcripts in bugReport.reproduction
//   node scripts/differences.mjs report reply R016 --on YYYY-MM-DD --from maintainer --summary "..." [--url ...] [status=fixed ...]
//   node scripts/differences.mjs link D0123 R001       (unlink to remove)
//   node scripts/differences.mjs due [--days 30]       reports and entries that need attention
//   node scripts/differences.mjs tag D0123 +topic:ties -area:general   hand edits of the tags (kept when the rules run again)
//   node scripts/differences.mjs tags [--ns area|pkg|topic]   the tags in use with their counts
//   node scripts/differences.mjs review-apply differences/review/<file>.txt --by claude|user --date YYYY-MM-DD
//                                                      apply a review file (one line per decision) and mark every entry read

import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import {
  CLASSES, VERDICTS, DB_DIR, DOC_EN, DOC_JA, STATUS_EN, STATUS_JA, VIEWER, check, classify, defaultVerdict, dueItems, linksIn, loadDb, namesIn,
  renderDocuments, saveDb, versionIn, writeDocument, writeEntriesFile, writeReports,
} from "./differences/db.mjs";
import { renderStatus } from "./differences/status.mjs";
import { editTags, syncTags, tagContext } from "./differences/tags.mjs";
import { CHANNELS, REPORTS_DIR, SENT_DIR, draftBugReport, readText, renderReports, reproScript, sendText, transcript } from "./differences/reports.mjs";
import { execFileSync } from "node:child_process";
import { renderViewer } from "./differences/viewer.mjs";

const [cmd, ...args] = process.argv.slice(2);

/** --name value options and key=value assignments */
function parseArgs(list) {
  const opts = {};
  const sets = [];
  const pos = [];
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    if (a.startsWith("--")) {
      const k = a.slice(2);
      const v = list[i + 1] === undefined || list[i + 1].startsWith("--") ? true : list[++i];
      opts[k] = v;
    } else if (/^[\w.]+\+?=/.test(a)) sets.push(a);
    else pos.push(a);
  }
  return { opts, sets, pos };
}

/** Applies "a.b=value" (JSON if it parses) or "a.b+=value" (appends) to an object */
function applySet(obj, s) {
  const m = s.match(/^([\w.]+)(\+?)=(.*)$/s);
  const [, key, plus, raw] = m;
  let value;
  try {
    value = JSON.parse(raw);
  } catch {
    value = raw;
  }
  const keys = key.split(".");
  let o = obj;
  for (const k of keys.slice(0, -1)) o = o[k] ??= {};
  const last = keys[keys.length - 1];
  if (plus) (o[last] ??= []).push(value);
  else o[last] = value;
}

// the local date (the user's, not UTC)
const today = () => new Date().toLocaleDateString("sv-SE");

function fail(msg) {
  console.error(msg);
  process.exit(1);
}

function writeGenerated(db) {
  syncTags(db);
  saveDb(db);
  const docs = renderDocuments(db);
  writeFileSync(DOC_EN, docs.en);
  writeFileSync(DOC_JA, docs.ja);
  const st = renderStatus(db);
  writeFileSync(STATUS_EN, st.en);
  writeFileSync(STATUS_JA, st.ja);
  mkdirSync(dirname(VIEWER), { recursive: true });
  writeFileSync(VIEWER, renderViewer(db));
  mkdirSync(SENT_DIR, { recursive: true });
  for (const [path, text] of Object.entries(renderReports(db))) writeFileSync(path, text);
}

function filterEntries(db, opts) {
  let list = [...db.entries.values()];
  if (opts.class) list = list.filter((e) => e.classification === opts.class);
  if (opts.verdict) list = list.filter((e) => e.bug.verdict === opts.verdict);
  if (opts.review) list = list.filter((e) => e.review.status === opts.review);
  if (opts.version) list = list.filter((e) => e.version === opts.version);
  if (opts.fn) list = list.filter((e) => e.functions.includes(opts.fn) || e.rFunctions.includes(opts.fn));
  if (opts.report) list = list.filter((e) => e.reports.includes(opts.report));
  if (opts.tag) for (const t of String(opts.tag).split(",")) list = list.filter((e) => (e.tags ?? []).includes(t));
  if (opts.text) {
    const re = new RegExp(opts.text, "i");
    list = list.filter((e) => re.test(e.text.en) || re.test(e.text.ja));
  }
  if (opts.section) {
    const re = new RegExp(opts.section, "i");
    list = list.filter((e) => e.section.en.some((h) => re.test(h)));
  }
  return list;
}

const oneLine = (s, n = 100) => s.replace(/\s+/g, " ").slice(0, n);

switch (cmd) {
  case "check": {
    const problems = check(loadDb());
    const db = loadDb();
    const st = renderStatus(db);
    if (!existsSync(STATUS_EN) || readFileSync(STATUS_EN, "utf8") !== st.en) problems.push("differences/STATUS.md is not current (run render)");
    if (!existsSync(STATUS_JA) || readFileSync(STATUS_JA, "utf8") !== st.ja) problems.push("differences/STATUS.ja.md is not current (run render)");
    if (!existsSync(VIEWER) || readFileSync(VIEWER, "utf8") !== renderViewer(db)) problems.push("docs/differences/index.html is not current (run render)");
    if (problems.length) {
      for (const p of problems) console.error(p);
      process.exit(1);
    }
    console.log(`ok: ${db.entries.size} entries, ${db.reports.length} reports`);
    break;
  }
  case "render": {
    const db = loadDb();
    syncTags(db);
    const problems = check(db, { generated: false });
    if (problems.length) fail(problems.join("\n"));
    writeGenerated(db);
    console.log("written: docs/differences-from-r.md, docs/ja/differences-from-r.md, differences/STATUS.md, differences/STATUS.ja.md, docs/differences/index.html");
    break;
  }
  case "stats": {
    const db = loadDb();
    const count = (f) => {
      const m = {};
      for (const e of db.entries.values()) m[f(e)] = (m[f(e)] ?? 0) + 1;
      return m;
    };
    console.log("class", count((e) => e.classification));
    console.log("verdict", count((e) => e.bug.verdict));
    console.log("review", count((e) => e.review.status));
    console.log("kind", count((e) => e.kind));
    console.log("reports", db.reports.reduce((m, r) => ((m[r.status] = (m[r.status] ?? 0) + 1), m), {}));
    break;
  }
  case "list": {
    const { opts } = parseArgs(args);
    const list = filterEntries(loadDb(), opts);
    if (opts.json) console.log(JSON.stringify(list, null, 2));
    else for (const e of list) console.log(`${e.id}  ${e.classification.padEnd(13)} ${e.bug.verdict.padEnd(9)} ${(e.version ?? "").padEnd(7)} ${oneLine(e.text.en)}`);
    if (!opts.json) console.log(`${list.length} entries`);
    break;
  }
  case "show": {
    const db = loadDb();
    const id = args[0];
    const v = id?.startsWith("R") ? db.reports.find((r) => r.id === id) : db.entries.get(id);
    if (!v) fail(`no ${id}`);
    console.log(JSON.stringify(v, null, 2));
    break;
  }
  case "set": {
    const { pos, sets } = parseArgs(args);
    const db = loadDb();
    const e = db.entries.get(pos[0]);
    if (!e) fail(`no entry ${pos[0]}`);
    for (const s of sets) applySet(e, s);
    if (sets.some((s) => s.startsWith("classification="))) e.classSource = "manual";
    if (e.classification === "r-bug" && e.bug.verdict === "n/a") e.bug.verdict = "suspected";
    const problems = check(db, { generated: false });
    if (problems.length) fail(problems.join("\n"));
    saveDb(db);
    writeGenerated(db);
    console.log(`updated ${e.id}`);
    break;
  }
  case "add": {
    const { opts, sets } = parseArgs(args);
    const db = loadDb();
    const after = db.entries.get(opts.after);
    if (!after) fail("--after must name an existing entry (the new entry goes right after it, in its section)");
    const textEn = (opts["en-file"] ? readFileSync(opts["en-file"], "utf8") : String(opts.en ?? "")).replace(/\n+$/, "");
    const textJa = (opts["ja-file"] ? readFileSync(opts["ja-file"], "utf8") : String(opts.ja ?? "")).replace(/\n+$/, "");
    const kind = after.kind;
    if (kind === "item" && !(textEn.startsWith("- ") && textJa.startsWith("- "))) fail('an item starts with "- " in both languages');
    if (kind === "row" && !(textEn.startsWith("|") && textJa.startsWith("|"))) fail('a row starts with "|" in both languages');
    const max = Math.max(...[...db.entries.keys()].map((k) => Number(k.slice(1))));
    const id = `D${String(max + 1).padStart(4, "0")}`;
    const { classification, classSource } = classify(textEn, after.section.en);
    const names = namesIn(textEn);
    const links = linksIn(textEn, "en");
    const e = {
      id, kind, section: after.section, version: versionIn(textEn.slice(0, 20)) ?? after.version, text: { en: textEn, ja: textJa },
      functions: names.functions, rFunctions: names.rFunctions, links, classification, classSource,
      bug: { verdict: defaultVerdict(classification), basis: "" }, reports: [], evidence: [], followUp: [], review: { status: "unreviewed" }, notes: "",
    };
    for (const s of sets) applySet(e, s);
    if (sets.some((s) => s.startsWith("classification="))) e.classSource = "manual";
    if (e.classification === "r-bug" && e.bug.verdict === "n/a") e.bug.verdict = "suspected";
    // the file and the document
    const file = db.files.find((f) => f.entries.some((x) => x.id === after.id));
    file.entries.splice(file.entries.findIndex((x) => x.id === after.id) + 1, 0, e);
    db.entries.set(id, { ...e, file: file.name });
    const anchors = db.document.anchors;
    if (kind === "item") {
      const i = anchors.findIndex((a) => a.kind === "entry" && a.id === after.id);
      anchors.splice(i + 1, 0, { kind: "entry", id, before: { en: [], ja: [] } });
    } else {
      const t = anchors.find((a) => a.kind === "table" && a.rows.includes(after.id));
      t.rows.splice(t.rows.indexOf(after.id) + 1, 0, id);
    }
    const problems = check(db, { generated: false });
    if (problems.length) fail(problems.join("\n"));
    saveDb(db);
    writeGenerated(db);
    console.log(`added ${id} after ${after.id}`);
    break;
  }
  case "report": {
    const [sub, ...rest] = args;
    const { opts, sets, pos } = parseArgs(rest);
    const db = loadDb();
    if (sub === "new") {
      if (!opts.package || !opts.title) fail("report new needs --package and --title");
      const max = Math.max(0, ...db.reports.map((r) => Number(r.id.slice(1))));
      const r = {
        id: `R${String(max + 1).padStart(3, "0")}`, title: opts.title, package: opts.package, component: opts.component ?? "", channel: opts.channel ?? "unknown",
        url: opts.url ?? null, status: opts.status ?? "candidate", reporter: "user", dates: { found: today(), drafted: null, sent: null, lastChecked: null, resolved: null },
        drafts: [], reproductions: [], entries: [], summary: opts.summary ?? "", response: "", fixedIn: null, followUp: [], notes: "",
      };
      for (const s of sets) applySet(r, s);
      db.reports.push(r);
      console.log(`created ${r.id}`);
    } else if (sub === "set") {
      const r = db.reports.find((x) => x.id === pos[0]);
      if (!r) fail(`no report ${pos[0]}`);
      for (const s of sets) applySet(r, s);
      console.log(`updated ${r.id}`);
    } else if (sub === "draft") {
      // a first draft of the text to send, from the database and the outside review (issue #579, saved with --review)
      const r = db.reports.find((x) => x.id === pos[0]);
      if (!r) fail(`no report ${pos[0]}`);
      if (r.bugReport && !opts.force) fail(`${r.id} has a bugReport already (edit reports.json, or --force to start again)`);
      r.bugReport = draftBugReport(db, r, opts.review ? readText(opts.review) : null);
      if (r.status === "candidate") r.status = "draft";
      r.dates.drafted ??= today();
      console.log(`drafted ${r.id}: edit its bugReport in differences/reports.json, then render`);
    } else if (sub === "submit") {
      // the record of a submission: the text as sent is frozen in differences/reports/sent/
      const r = db.reports.find((x) => x.id === pos[0]);
      if (!r) fail(`no report ${pos[0]}`);
      if (!r.bugReport) fail(`${r.id} has no text to send (report draft ${r.id})`);
      const on = opts.on ?? today();
      const channel = opts.channel ?? r.channel;
      if (!CHANNELS.includes(channel)) fail(`--channel must be one of ${CHANNELS.join(", ")}`);
      const rel = `differences/reports/sent/${r.id}-${on}.md`;
      mkdirSync(SENT_DIR, { recursive: true });
      if (existsSync(join(SENT_DIR, `${r.id}-${on}.md`)) && !opts.force) fail(`${rel} exists (--force to replace it)`);
      writeFileSync(join(SENT_DIR, `${r.id}-${on}.md`), `<!-- ${r.id}, as sent on ${on} (${channel}${opts.ref ? `, ${opts.ref}` : ""}); frozen: do not edit -->\n\n${sendText(r)}`);
      r.submission = { on, by: opts.by ?? "user", channel, ref: opts.ref ?? null, url: opts.url ?? null, text: rel };
      r.channel = channel;
      r.status = "sent";
      r.dates.sent = on;
      if (opts.url) r.url = opts.url;
      console.log(`submitted ${r.id} on ${on}; the text as sent: ${rel}`);
    } else if (sub === "reply") {
      // an answer or any other event after the submission
      const r = db.reports.find((x) => x.id === pos[0]);
      if (!r) fail(`no report ${pos[0]}`);
      if (!opts.summary) fail("report reply needs --summary (and --on, --from, --url)");
      const on = opts.on ?? today();
      r.correspondence = [...(r.correspondence ?? []), { on, from: opts.from ?? "maintainer", summary: opts.summary, url: opts.url ?? null }];
      r.dates.lastChecked = on;
      for (const s of sets) applySet(r, s);
      console.log(`recorded the answer of ${on} on ${r.id}`);
    } else if (sub === "repro") {
      // run the reproductions of the texts on x86_64 R 4.6.2 (and on R-devel for the reports on R itself) and put
      // the transcripts into bugReport.reproduction.observed (and observedDevel)
      const ids = pos.length ? pos : db.reports.filter((r) => r.bugReport?.reproduction?.code && ["candidate", "draft"].includes(r.status)).map((r) => r.id);
      const reports = ids.map((id) => db.reports.find((x) => x.id === id) ?? fail(`no report ${id}`));
      // one experiment per report and R (experiments/repro/<id>.R, <id>-devel.R, with their .json): the evidence of
      // each report's transcript stays when another report is run
      const exp = join(DB_DIR, "..", "experiments");
      mkdirSync(join(exp, "repro"), { recursive: true });
      const run = (name, image, cmd, r) => {
        writeFileSync(join(exp, "repro", `${name}.R`), reproScript([r]));
        execFileSync("node", ["scripts/r-experiment-check.mjs", `experiments/repro/${name}.R`], { cwd: join(DB_DIR, ".."), stdio: "inherit" });
        const json = execFileSync("docker", ["run", "--rm", "--network", "none", "--platform", "linux/amd64", "-v", `${exp}:/e:ro`, image, cmd, `/e/repro/${name}.R`], { maxBuffer: 1 << 26 }).toString();
        writeFileSync(join(exp, "repro", `${name}.json`), json);
        return JSON.parse(json);
      };
      for (const r of reports) {
        const rel = run(r.id, opts.image ?? "rstats-oracle-amd64:4.6.2", "Rscript", r);
        const dev = r.package.startsWith("R (") && !opts["no-devel"] ? run(`${r.id}-devel`, opts.devel ?? "rstats-rdevel-amd64", "RDscript", r) : null;
        const rp = r.bugReport.reproduction;
        rp.script = `experiments/repro/${r.id}.R`;
        rp.observed = transcript(r, rel.out[r.id]);
        rp.observedOn = rel.versions.R;
        delete rp.observedDevel;
        delete rp.observedDevelOn;
        if (dev) {
          rp.observedDevel = transcript(r, dev.out[r.id]);
          rp.observedDevelOn = dev.versions.R;
        }
        r.bugReport.versions = Object.fromEntries(Object.entries(rel.versions).filter(([k, v]) => k !== "R" && v !== "NA" && r.package.includes(k)));
        r.bugReport.evidence = (r.bugReport.evidence ?? []).filter((x) => x !== "experiments/reports-repro.R");
        console.log(`${r.id}: ${rel.versions.R}${dev ? ` and ${dev.versions.R}` : ""}`);
      }
    } else fail("report new | set | draft | submit | reply | repro");
    const problems = check(db, { generated: false });
    if (problems.length) fail(problems.join("\n"));
    saveDb(db);
    writeGenerated(db);
    break;
  }
  case "link":
  case "unlink": {
    const [eid, rid] = args;
    const db = loadDb();
    const e = db.entries.get(eid);
    const r = db.reports.find((x) => x.id === rid);
    if (!e || !r) fail("link D0123 R001");
    if (cmd === "link") {
      if (!e.reports.includes(rid)) e.reports.push(rid);
      if (!r.entries.includes(eid)) r.entries.push(eid);
    } else {
      e.reports = e.reports.filter((x) => x !== rid);
      r.entries = r.entries.filter((x) => x !== eid);
    }
    saveDb(db);
    writeGenerated(db);
    console.log(`${cmd}ed ${eid} ${rid}`);
    break;
  }
  case "due": {
    const { opts } = parseArgs(args);
    const days = Number(opts.days ?? 30);
    const db = loadDb();
    for (const line of dueItems(db, days)) console.log(line);
    break;
  }
  case "tag": {
    const db = loadDb();
    const e = db.entries.get(args[0]);
    if (!e) fail(`no entry ${args[0]}`);
    try {
      editTags(e, args.slice(1));
    } catch (err) {
      fail(err.message);
    }
    writeGenerated(db);
    console.log(`${e.id}: ${e.tags.join(" ")}`);
    break;
  }
  case "tags": {
    const { opts } = parseArgs(args);
    const db = loadDb();
    const m = {};
    for (const e of db.entries.values()) for (const t of e.tags ?? []) if (!opts.ns || t.startsWith(`${opts.ns}:`)) m[t] = (m[t] ?? 0) + 1;
    for (const [t, n] of Object.entries(m).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))) console.log(`${String(n).padStart(4)}  ${t}`);
    break;
  }
  case "review-apply": {
    const { pos, opts } = parseArgs(args);
    if (!pos[0] || !opts.by || !opts.date) fail("review-apply <file> --by claude|user --date YYYY-MM-DD");
    const db = loadDb();
    const lines = readFileSync(pos[0], "utf8").split("\n").filter((l) => /^D\d{4}\b/.test(l));
    const decided = new Map();
    for (const line of lines) {
      const id = line.slice(0, 5);
      const e = db.entries.get(id);
      if (!e) fail(`${pos[0]}: no entry ${id}`);
      if (decided.has(id)) fail(`${pos[0]}: ${id} appears twice`);
      decided.set(id, line);
      let rest = line.slice(5).trim();
      // the verdict with its basis runs to the first tag edit (or the end)
      const tagStart = rest.search(/(^|\s)[+-](area|pkg|topic):/);
      const tagPart = tagStart < 0 ? "" : rest.slice(tagStart).trim();
      rest = (tagStart < 0 ? rest : rest.slice(0, tagStart)).trim();
      const cls = rest.match(/^=(\S+)/);
      if (cls) {
        if (!(cls[1] in CLASSES)) fail(`${id}: unknown class ${cls[1]}`);
        e.classification = cls[1];
        e.classSource = "manual";
        rest = rest.slice(cls[0].length).trim();
      }
      const v = rest.match(/^!(\S+)\s*(.*)$/);
      if (v) {
        if (!(v[1] in VERDICTS)) fail(`${id}: unknown verdict ${v[1]}`);
        // a basis written before (with a report, say) is kept
        e.bug = { verdict: v[1], basis: e.bug.basis || v[2].trim() };
        rest = "";
      }
      if (rest) fail(`${id}: cannot read "${rest}"`);
      if (e.classification === "r-bug" && e.bug.verdict === "n/a") fail(`${id}: an r-bug entry needs a verdict (!suspected basis ...)`);
      if (tagPart) {
        try {
          editTags(e, tagPart.split(/\s+/));
        } catch (err) {
          fail(`${id}: ${err.message}`);
        }
      }
    }
    // every entry was read: those reviewed before keep their record
    for (const e of db.entries.values()) {
      if (e.review.status === "reviewed") continue;
      e.review = { status: "reviewed", by: opts.by, date: opts.date, file: pos[0] };
    }
    syncTags(db);
    const problems = check(db, { generated: false });
    if (problems.length) fail(problems.join("\n"));
    writeGenerated(db);
    console.log(`applied ${decided.size} decisions; every entry marked reviewed by ${opts.by} (${opts.date})`);
    break;
  }
  case "import":
    // the documents are tables generated from the database since 2026-11-30; the import that built the database from
    // the old documents (scripts/differences/import.mjs) is in the git history (commit 27bc61e9)
    fail("import is retired: the database is the source and the documents are its tables (see differences/README.md)");
    break;
  default:
    console.log(readFileSync(new URL(import.meta.url), "utf8").split("\n").filter((l) => l.startsWith("//")).join("\n"));
}

