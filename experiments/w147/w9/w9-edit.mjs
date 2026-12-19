#!/usr/bin/env node
// W9 (session 89): the edits of the texts to send of the 12 reports the user decided to send (table.ja.md), by
// anthropic/claude-haiku-5.5. Only the prose fields (title, body, analysis, suggestion, reproduction.expected) are
// rewritten; the reproduction code and its outputs are not touched. The answers go to edits-haiku.json; Claude checks
// them and applies them with --apply. Clean room: only this repository's text; no R sources.
//
//   node experiments/w147/w9/w9-edit.mjs [--budget 0.3]     node experiments/w147/w9/w9-edit.mjs --apply
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { chatJson } from "../../../scripts/rstats-cs/lib/openrouter.mjs";

const IDS = ["R046", "R050", "R052", "R059", "R077", "R047", "R054", "R055", "R060", "R061", "R078", "R062"];
const FIELDS = ["title", "body", "analysis", "suggestion", "expected"];
const OUT = "experiments/w147/w9/edits-haiku.json";
const db = JSON.parse(readFileSync("differences/reports.json", "utf8"));

if (process.argv.includes("--apply")) {
  for (const e of JSON.parse(readFileSync(OUT, "utf8"))) {
    if (e.error) continue;
    const b = db.find((x) => x.id === e.id).bugReport;
    for (const f of FIELDS) {
      if (typeof e[f] !== "string") continue;
      if (f === "expected") b.reproduction.expected = e[f];
      else b[f] = e[f];
    }
  }
  writeFileSync("differences/reports.json", JSON.stringify(db, null, 2) + "\n");
  console.log("applied");
  process.exit(0);
}

const i = process.argv.indexOf("--budget");
const budget = i < 0 ? 0.3 : Number(process.argv[i + 1]);
const work = join(process.env.CLAUDE_JOB_DIR ?? "/tmp", "tmp", "w9");
mkdirSync(work, { recursive: true });
const answer = readFileSync("experiments/w147/w9/precheck-answer.md", "utf8");
const section = (id) => answer.match(new RegExp(`### ${id} [^\\n]*\\n([\\s\\S]*?)(?=\\n### R0|\\n## |$)`))?.[1].trim() ?? "";
const table = Object.fromEntries(JSON.parse(readFileSync("experiments/w147/w9/table-haiku.json", "utf8")).map((x) => [x.id, x]));
const NOTES = {
  R052: "Drop the sentence on the length of ci and the ci part of the fix: the report is only about the convergence code.",
  R047: "Make every number in the prose agree with the transcript; drop ranges the transcript does not show.",
  R054: "Centre the text on the case the transcript shows most simply.",
  R061: "Check every statement about where values lie against the transcript; correct only what the transcript contradicts.",
  R078: "Do not assert a bug: ask whether the rule for the plotted frequencies and the band is intended, showing the outputs.",
  R062: "Keep the observed fact (the statistic changes with options(contrasts) in fresh sessions, on R 4.6.2 and R-devel); drop any guess about the cause.",
};

const SYSTEM = `You edit bug reports to R (sent by the maintainer of rStats.js, an MIT-licensed TypeScript port of R's statistics)
before they are sent. Clean room: use only the material given; do not use, quote or recall the source code of R or of
any R package.

Rules:
- Remove every reference the R developers cannot see: files of the rStats.js repository (experiments/..., demo/...,
  briefs/..., test/...), entry numbers (D0123, R045), "rStats.js" itself unless needed to say where the issue was found.
- Apply only the requested edits listed (if any). Make the smallest change that does it.
- Do NOT delete, shorten or weaken any other claim, number or example, even when the transcript does not show it (it
  comes from other experiments). Do NOT add facts, numbers, calculations or help-page wording. Do not add version
  numbers (the generated text adds them).
- Keep the style: plain technical English, short, no "we found", no apologies. Keep inline code and R expressions
  exactly as written.
- Do not touch the reproduction code or its outputs (you do not get them as editable fields).

Answer strict JSON only: {"title": "...", "body": "...", "analysis": "...", "suggestion": "...", "expected": "...",
"changes": ["one line per change, in Japanese"]}. Give a field as null when it needs no change; give "" to remove it.`;

const one = async (id) => {
  const r = db.find((x) => x.id === id);
  const b = r.bugReport;
  const rp = b.reproduction;
  const user = [
    `# ${id}: ${r.package} — ${r.component}`,
    `## Editable fields (JSON)\n${JSON.stringify({ title: b.title, body: b.body ?? "", analysis: b.analysis ?? "", suggestion: b.suggestion ?? "", expected: rp.expected ?? "" }, null, 1)}`,
    `## Reproduction code (not editable)\n${rp.code}`,
    `## Output on ${rp.observedOn}\n${rp.observed}`,
    rp.observedDevel ? `## Output on ${rp.observedDevelOn}\n${rp.observedDevel}` : "",
    NOTES[id] ? `## Requested edits\n- ${NOTES[id]}` : "## Requested edits\n(none besides removing the references)",
  ].filter(Boolean).join("\n\n");
  const res = await chatJson({ model: "anthropic/claude-haiku-5.5", system: SYSTEM, user, ledger: join(work, "ledger.jsonl"), budget, tag: `w9-edit-${id}` });
  return { id, ...res.json, cost: res.cost };
};

const out = [];
for (let k = 0; k < IDS.length; k += 4) out.push(...(await Promise.all(IDS.slice(k, k + 4).map((id) => one(id).catch((e) => ({ id, error: String(e.message).slice(0, 300) }))))));
writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
console.log(`done ${out.filter((x) => !x.error).length}/${IDS.length}, cost $${out.reduce((a, x) => a + (x.cost ?? 0), 0).toFixed(4)}`);
for (const x of out) console.log(x.error ? `${x.id} ERROR ${x.error}` : `${x.id}: ${(x.changes ?? []).join(" / ").slice(0, 400)}`);
