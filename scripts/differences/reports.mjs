// The reports to R and to package authors as documents (differences/reports/): one .md per report with the text to
// send (from report.bugReport), its grounds (the entries, the verdicts) and the record of its submission and the
// answers; an index; and the frozen copies of the texts as sent (differences/reports/sent/, written by `report submit`
// and never by render). Written for rStats.js.

import { existsSync, readFileSync } from "node:fs";
import { dirname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { REPORT_STATUSES } from "./db.mjs";
import { rowCells } from "./tables.mjs";

// (not from db.mjs's constants: db.mjs imports this module, so they are not defined yet when it loads)
const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), "..", ".."));
export const REPORTS_DIR = join(ROOT, "differences", "reports");
export const SENT_DIR = join(REPORTS_DIR, "sent");
export const SEVERITIES = ["low", "medium", "high"];
export const CHANNELS = ["r-bugzilla", "github", "gitlab", "email", "r-forge", "mailing-list", "other", "unknown"];
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const ISSUE = "https://github.com/numero-uno-jpn/rStats.js/issues/579";

/** The text to send: the title and the body (Markdown that pastes as it is into a tracker or an e-mail) */
export function sendText(r) {
  const b = r.bugReport;
  if (!b) return null;
  const out = [`# ${b.title}`, ""];
  if (b.body) out.push(b.body.trim(), "");
  if (b.reproduction?.code) {
    out.push("## Reproduction", "", "```r", b.reproduction.code.trim(), "```", "");
    const rp = b.reproduction;
    if (rp.observed) out.push(`Output${rp.observedOn ? ` (${rp.observedOn})` : ""}:`, "", "```", rp.observed.trim(), "```", "");
    if (rp.observedDevel) {
      if (rp.observedDevel.trim() === rp.observed?.trim()) out.push(`The same on ${rp.observedDevelOn}.`, "");
      else out.push(`Output (${rp.observedDevelOn}):`, "", "```", rp.observedDevel.trim(), "```", "");
    }
    if (b.reproduction.expected) out.push(`Expected: ${b.reproduction.expected.trim()}`, "");
  }
  if (b.analysis) out.push("## Why this is wrong", "", b.analysis.trim(), "");
  if (b.suggestion) out.push("## A possible fix", "", b.suggestion.trim(), "");
  const env = [...(b.environment ?? []), ...Object.entries(b.versions ?? {}).map(([k, v]) => `${k} ${v}`)];
  if (env.length) out.push("## Environment", "", ...env.map((x) => `- ${x}`), "");
  return `${out.join("\n").replace(/\n+$/, "")}\n`;
}

const cell = (s) => String(s ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ");

/** The document of one report */
export function reportDoc(db, r) {
  const L = [`# ${r.id}: ${r.package} — ${r.component || r.title}`, ""];
  L.push("Generated from differences/reports.json by `node scripts/differences.mjs render`; do not edit. The index: [README.md](README.md).", "");
  const s = r.submission;
  L.push("| | |", "|---|---|");
  for (const [k, v] of [
    ["Status", `\`${r.status}\` (${REPORT_STATUSES[r.status] ?? ""})`],
    ["Package", r.package],
    ["Component", r.component],
    ["Send to", r.bugReport?.to ?? ""],
    ["Severity", r.bugReport?.severity ?? ""],
    ["Found", r.dates?.found ?? ""],
    ["Submitted", s ? `${s.on} by ${s.by} (${s.channel})` : r.dates?.sent ? `${r.dates.sent} (before the submission record)` : ""],
    ["Reference", s?.ref ?? ""],
    ["URL", s?.url ?? r.url ?? ""],
    ["Last checked", r.dates?.lastChecked ?? ""],
    ["Fixed in", r.fixedIn ?? ""],
    ["Entries", r.entries.join(", ")],
  ]) if (v) L.push(`| ${k} | ${cell(v)} |`);
  L.push("");
  L.push("## Summary", "", r.summary || r.title, "");
  // the text to send
  L.push("## The text to send", "");
  const t = sendText(r);
  if (t) {
    const copy = s?.text ? `the copy as sent: [${s.text.split("/").pop()}](sent/${s.text.split("/").pop()})` : `no copy of the text as sent (${s?.textNote ?? ""})`;
    L.push(s ? `Sent on ${s.on}; ${copy}. Below: the current text.` : "Not sent yet. Paste the block below (its first line is the title).", "");
    L.push("````markdown", t.replace(/\n$/, ""), "````", "");
  } else L.push("No text yet (`node scripts/differences.mjs report draft " + r.id + "`).", "");
  // grounds
  L.push("## Grounds", "");
  for (const id of r.entries) {
    const e = db.entries.get(id);
    if (!e) continue;
    L.push(`### ${id} (${e.classification}; verdict: ${e.bug.verdict})`, "");
    if (e.kind === "row") {
      // a row of the old tables: its cells under their column labels
      const anchor = db.document.anchors.find((a) => a.kind === "table" && a.rows.includes(id));
      const head = anchor ? rowCells(anchor.header.en[0]) : [];
      rowCells(e.text.en).forEach((c, i) => L.push(`- **${head[i] ?? ""}:** ${c}`));
      L.push("");
    } else L.push(e.text.en.replace(/^- /, "").replace(/\n\s*/g, " "), "");
    if (e.bug.basis) L.push(`Verdict basis: ${e.bug.basis}`, "");
  }
  const ev = [...new Set([r.bugReport?.reproduction?.script, ...(r.reproductions ?? []), ...(r.bugReport?.evidence ?? [])].filter(Boolean))];
  if (ev.length) L.push("Evidence: " + ev.map((x) => (/^https?:/.test(x) ? `<${x}>` : `[${x}](../../${x})`)).join(", "), "");
  if (r.response) L.push(`Review: ${r.response}`, "");
  if (r.notes) L.push(`Notes: ${r.notes.trim()}`, "");
  // the record
  L.push("## Record", "");
  const rows = [];
  if (r.dates?.found) rows.push([r.dates.found, "found", ""]);
  if (r.dates?.drafted) rows.push([r.dates.drafted, "drafted", ""]);
  if (s) rows.push([s.on, `submitted by ${s.by} (${s.channel}${s.ref ? `, ${s.ref}` : ""})`, s.url ?? ""]);
  else if (r.dates?.sent) rows.push([r.dates.sent, "sent", r.url ?? ""]);
  for (const c of r.correspondence ?? []) rows.push([c.on, `${c.from}: ${c.summary}`, c.url ?? ""]);
  if (r.dates?.resolved) rows.push([r.dates.resolved, `resolved (${r.status}${r.fixedIn ? `, ${r.fixedIn}` : ""})`, ""]);
  rows.sort((a, b) => a[0].localeCompare(b[0]));
  L.push("| Date | Event | Link |", "|---|---|---|", ...rows.map((x) => `| ${x.map(cell).join(" | ")} |`), "");
  if (r.followUp?.length) L.push("## Follow-up", "", ...r.followUp.map((x) => `- ${x}`), "");
  return `${L.join("\n").replace(/\n+$/, "")}\n`;
}

const ORDER = ["draft", "candidate", "sent", "acknowledged", "unknown", "no-response", "fixed", "wont-fix", "withdrawn"];

/** The index of the reports */
export function reportsIndex(db) {
  const L = ["# Reports to R and to package authors", ""];
  L.push("Generated from differences/reports.json by `node scripts/differences.mjs render`; do not edit. One page per report: the text to send, its grounds, the record of the submission and of the answers. The workflow: [../README.md](../README.md#the-workflow).", "");
  for (const st of ORDER) {
    const rs = db.reports.filter((r) => r.status === st);
    if (!rs.length) continue;
    L.push(`## ${st} (${rs.length})`, "", REPORT_STATUSES[st], "");
    L.push("| Report | Package | Component | Send to | Submitted | Entries |", "|---|---|---|---|---|---|");
    for (const r of rs) L.push(`| [${r.id}](${r.id}.md) | ${cell(r.package)} | ${cell(r.component)} | ${cell(r.bugReport?.to ?? "")} | ${cell(r.submission?.on ?? r.dates?.sent ?? "")} | ${r.entries.join(", ")} |`);
    L.push("");
  }
  return `${L.join("\n").replace(/\n+$/, "")}\n`;
}

/** Every generated file of differences/reports/: { path: text } */
export function renderReports(db) {
  const out = { [join(REPORTS_DIR, "README.md")]: reportsIndex(db) };
  for (const r of db.reports) out[join(REPORTS_DIR, `${r.id}.md`)] = reportDoc(db, r);
  return out;
}

/** Problems of the reports' submission fields */
export function reportProblems(r) {
  const out = [];
  const b = r.bugReport;
  if (b) {
    if (!b.title) out.push("bugReport needs a title");
    if (b.severity && !SEVERITIES.includes(b.severity)) out.push(`unknown severity ${b.severity}`);
    if (b.reproduction && !b.reproduction.code) out.push("bugReport.reproduction needs its code");
    if (b.reproduction?.script && !existsSync(join(ROOT, b.reproduction.script))) out.push(`the reproduction's experiment ${b.reproduction.script} does not exist`);
    for (const x of b.evidence ?? []) if (!/^https?:/.test(x) && !existsSync(join(ROOT, x))) out.push(`evidence ${x} does not exist`);
  }
  if (!CHANNELS.includes(r.channel)) out.push(`unknown channel ${r.channel}`);
  const s = r.submission;
  if (s) {
    if (!DATE.test(s.on ?? "")) out.push("submission.on must be a date");
    if (!CHANNELS.includes(s.channel)) out.push(`unknown submission channel ${s.channel}`);
    if (r.dates?.sent !== s.on) out.push("dates.sent must be the submission's date");
    if (["candidate", "draft", "withdrawn", "unknown"].includes(r.status)) out.push(`a submitted report cannot be ${r.status}`);
    // the copy as sent, or the reason there is none (textNote: for example a text not read, to keep the clean room)
    if (s.text ? !existsSync(join(ROOT, s.text)) : !s.textNote) out.push(`the copy as sent (${s.text}) does not exist`);
  }
  for (const c of r.correspondence ?? []) {
    if (!DATE.test(c.on ?? "")) out.push("a correspondence entry needs its date");
    if (!c.summary) out.push("a correspondence entry needs its summary");
  }
  return out;
}

/** The reproduction blocks of an outside review comment for a report (issue #579's "Minimal reproduction") */
export function reviewReproduction(reviewText, id) {
  const sec = reviewText.split(/\n(?=### R\d{3})/).filter((x) => x.startsWith(`### ${id}`)).pop();
  if (!sec) return null;
  const m = sec.match(/Minimal reproduction[^\n]*\n+```r\n([\s\S]*?)```/);
  return m ? m[1].trim() : null;
}

/** A first draft of bugReport from the database (`report draft`) */
export function draftBugReport(db, r, reviewText) {
  const entries = r.entries.map((id) => db.entries.get(id));
  const code = (reviewText && reviewReproduction(reviewText, r.id)) ?? "";
  return {
    title: `${r.component}: ${r.summary.split(/[.:;]/)[0]}`.slice(0, 140),
    to: r.channel === "r-bugzilla" ? "R Bugzilla (https://bugs.r-project.org), product R" : "",
    body: r.summary,
    reproduction: { code, observed: "", expected: "" },
    environment: ["R 4.6.2 (x86_64 Linux)"],
    analysis: entries.map((e) => e.bug.basis).filter(Boolean).join("\n\n"),
    suggestion: "",
    severity: "medium",
    evidence: [ISSUE],
  };
}

export const readText = (p) => (existsSync(p) ? readFileSync(p, "utf8") : null);

// ---- running the reproductions (`report repro`) ----

/**
 * An experiment that runs the reproductions of the given reports: each line of bugReport.reproduction.code is one
 * statement, run inside local() per report and captured with its printed value, warnings and error (the code is
 * written in the file, not evaluated from strings, so that scripts/r-experiment-check.mjs can check it)
 */
export function reproScript(reports) {
  const L = [
    "# Generated by `node scripts/differences.mjs report repro`: the reproductions of the reports' texts",
    "# (differences/reports.json, bugReport.reproduction.code), one statement per line. Do not edit.",
    "suppressPackageStartupMessages(library(jsonlite))",
    "run1 <- function(expr) {",
    "  w <- character()",
    "  o <- withCallingHandlers(tryCatch(capture.output(v <- withVisible(expr), if (v$visible) print(v$value)),",
    '    error = function(e) paste("Error:", conditionMessage(e))),',
    '    warning = function(x) { w <<- c(w, paste("Warning message:", conditionMessage(x))); invokeRestart("muffleWarning") })',
    '  paste(c(o, w), collapse = "\\n")',
    "}",
    "out <- list()",
  ];
  for (const r of reports) {
    const lines = r.bugReport.reproduction.code.trim().split("\n");
    // (the collector's name must not be one the reproduction can use)
    L.push(`out$${r.id} <- local({`, "  steps_of_repro <- list()");
    lines.forEach((l, i) => L.push(`  steps_of_repro[[${i + 1}]] <- run1(${l})`));
    L.push("  steps_of_repro", "})");
  }
  L.push('pk <- c("DescTools", "clinfun", "epiR", "Exact", "dunn.test", "nortest", "psych", "expm", "exact2x2", "forecast", "MASS", "emmeans", "mvtnorm", "pROC", "coxme", "urca", "tseries", "PMCMRplus", "meta", "outliers")');
  L.push('ver <- c(R = R.version.string, vapply(pk,function(p) tryCatch(as.character(packageVersion(p)), error = function(e) NA_character_), ""))');
  L.push('cat(toJSON(list(versions = as.list(ver), out = out), auto_unbox = TRUE, digits = NA, na = "string"))');
  return `${L.join("\n")}\n`;
}

/** The transcript of one report's reproduction, as R's console shows it: "> line", then its output */
export function transcript(r, outputs) {
  const lines = r.bugReport.reproduction.code.trim().split("\n");
  return lines.map((l, i) => [`> ${l}`, outputs?.[i] ?? ""].filter((x) => x !== "").join("\n")).join("\n");
}
