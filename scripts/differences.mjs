// The command line of the differences database (differences/README.md describes it). Written for rStats.js.
//
//   node scripts/differences.mjs check                 validate the database and that the generated files are current
//   node scripts/differences.mjs render                write docs/differences-from-r.md (en, ja), differences/STATUS*.md, docs/differences/index.html
//   node scripts/differences.mjs stats                 counts by class, verdict, review and version
//   node scripts/differences.mjs list [filters]        --class X --verdict X --review X --version X --fn name --report R001
//                                                      --text regex --section regex --json
//   node scripts/differences.mjs show D0123 | R001
//   node scripts/differences.mjs set D0123 key=value ...   e.g. classification=r-bug bug.verdict=confirmed
//                                                          review.status=reviewed review.date=2026-12-01 (+= appends to a list)
//   node scripts/differences.mjs add --after D0123 --en-file a.md --ja-file b.md [key=value ...]
//   node scripts/differences.mjs report new --package pROC --title "..." [key=value ...]
//   node scripts/differences.mjs report set R001 key=value ...
//   node scripts/differences.mjs link D0123 R001       (unlink to remove)
//   node scripts/differences.mjs due [--days 30]       reports and entries that need attention
//   node scripts/differences.mjs import --force        (re)build the database from the two documents (the first import)

import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import {
  DB_DIR, DOC_EN, DOC_JA, STATUS_EN, STATUS_JA, VIEWER, check, classify, defaultVerdict, dueItems, linksIn, loadDb, namesIn,
  renderDocuments, saveDb, versionIn, writeDocument, writeEntriesFile, writeReports,
} from "./differences/db.mjs";
import { renderStatus } from "./differences/status.mjs";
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

const today = () => new Date().toISOString().slice(0, 10);

function fail(msg) {
  console.error(msg);
  process.exit(1);
}

function writeGenerated(db) {
  const docs = renderDocuments(db);
  writeFileSync(DOC_EN, docs.en);
  writeFileSync(DOC_JA, docs.ja);
  const st = renderStatus(db);
  writeFileSync(STATUS_EN, st.en);
  writeFileSync(STATUS_JA, st.ja);
  mkdirSync(dirname(VIEWER), { recursive: true });
  writeFileSync(VIEWER, renderViewer(db));
}

function filterEntries(db, opts) {
  let list = [...db.entries.values()];
  if (opts.class) list = list.filter((e) => e.classification === opts.class);
  if (opts.verdict) list = list.filter((e) => e.bug.verdict === opts.verdict);
  if (opts.review) list = list.filter((e) => e.review.status === opts.review);
  if (opts.version) list = list.filter((e) => e.version === opts.version);
  if (opts.fn) list = list.filter((e) => e.functions.includes(opts.fn) || e.rFunctions.includes(opts.fn));
  if (opts.report) list = list.filter((e) => e.reports.includes(opts.report));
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
    } else fail("report new | report set");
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
  case "import": {
    const { opts } = parseArgs(args);
    if (existsSync(join(DB_DIR, "document.json")) && !opts.force) fail("the database exists: import replaces it (use --force)");
    const { importDocuments } = await import("./differences/import.mjs");
    const { document, files, warnings } = importDocuments();
    writeDocument(document);
    for (const f of files) writeEntriesFile(f.name, { section: f.section, entries: f.entries });
    if (!existsSync(join(DB_DIR, "reports.json"))) writeReports([]);
    for (const w of warnings) console.warn(`warning: ${w}`);
    console.log(`imported ${files.reduce((s, f) => s + f.entries.length, 0)} entries in ${files.length} files`);
    break;
  }
  default:
    console.log(readFileSync(new URL(import.meta.url), "utf8").split("\n").filter((l) => l.startsWith("//")).join("\n"));
}

