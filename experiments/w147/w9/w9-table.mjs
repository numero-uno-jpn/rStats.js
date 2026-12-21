#!/usr/bin/env node
// W9 (session 89): a first draft of the table "send / fix and send / do not send" for the 19 reports, by
// anthropic/claude-haiku-5.5 on OpenRouter (the user's decision of 2026-12-20). Each call gets one report's text to
// send, its reproduction transcripts on R 4.6.2 and R-devel (differences/reports.json) and the outside reader's
// answer for it (experiments/w147/w9/precheck-answer.md). Claude checks the answers before anything is shown.
// Clean room: the material is only this repository's text; the model is told not to use or recall R's sources.
//
//   node experiments/w147/w9/w9-table.mjs [--budget 0.3]
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { chatJson } from "../../../scripts/rstats-cs/lib/openrouter.mjs";
import { sendText } from "../../../scripts/differences/reports.mjs";

const IDS = ["R045", "R046", "R047", "R048", "R050", "R051", "R052", "R053", "R054", "R055", "R056", "R058", "R059", "R060", "R061", "R062", "R077", "R078", "R070"];
const model = "anthropic/claude-haiku-5.5";
const i = process.argv.indexOf("--budget");
const budget = i < 0 ? 0.3 : Number(process.argv[i + 1]);
const work = join(process.env.CLAUDE_JOB_DIR ?? "/tmp", "tmp", "w9");
mkdirSync(work, { recursive: true });
const ledger = join(work, "ledger.jsonl");

const db = JSON.parse(readFileSync("differences/reports.json", "utf8"));
const answer = readFileSync("experiments/w147/w9/precheck-answer.md", "utf8");
const section = (id) => {
  const m = answer.match(new RegExp(`### ${id} [^\\n]*\\n([\\s\\S]*?)(?=\\n### R0|\\n## |$)`));
  return m ? m[1].trim() : "(no section)";
};
const NOTES = {
  R070: "Reproduction on 2026-12-19 (R 4.6.2 x86_64 under emulation): bclust's error, then gc() segfaulted (address 0x70000001e), as the draft says. report repro cannot record it because R aborts before writing its output.",
};

const SYSTEM = `You help the maintainer of rStats.js (an MIT-licensed TypeScript port of R's statistics) decide which bug
reports to R and R packages to send. Clean room: use only the material given; do not use, quote or recall the source code
of R or of any R package.

For one report you get: the text to send (with its R 4.6.2 output), the transcript of its reproduction on R 4.6.2 and on
R-devel (when there is one), and an outside reader's pre-check (duplicates, already fixed, the authors' stance,
whether the explanation is right, and a recommendation: 送る / 直して送る / 送らない).

Check: (1) does the R 4.6.2 transcript show what the text claims; (2) on R-devel: still present, changed, or fixed
(compare the two transcripts line by line; say exactly what differs); (3) do the outside reader's factual claims agree
with the transcripts (flag any claim the transcripts contradict, e.g. "R-devel now returns NaN"); (4) your
recommendation and the concrete edits the text needs (if any).

Answer strict JSON only, in Japanese for the free text (です・ます not needed; short):
{"id": "...", "reader": "送る|直して送る|送らない", "repro462": "再現|再現せず|一部", "reproDevel": "残る|変わった|直った|なし",
 "develDiff": "...", "readerClaimsContradicted": ["..."], "recommendation": "送る|直して送る|送らない",
 "edits": ["..."], "why": "..."}`;

const one = async (id) => {
  const r = db.find((x) => x.id === id);
  const rp = r.bugReport?.reproduction ?? {};
  const user = [
    `# ${id}: ${r.package} — ${r.component}`,
    `## The text to send\n${sendText(r)}`,
    `## Reproduction on ${rp.observedOn ?? "?"}\n${rp.observed ?? "(none)"}`,
    `## Reproduction on ${rp.observedDevelOn ?? "R-devel"}\n${rp.observedDevel ?? "(not run: not a report on R itself)"}`,
    NOTES[id] ? `## Note\n${NOTES[id]}` : "",
    `## The outside reader's pre-check\n${section(id)}`,
  ].filter(Boolean).join("\n\n");
  const res = await chatJson({ model, system: SYSTEM, user, ledger, budget, tag: `w9-${id}` });
  return { ...res.json, cost: res.cost };
};

const out = [];
for (let k = 0; k < IDS.length; k += 5) out.push(...(await Promise.all(IDS.slice(k, k + 5).map((id) => one(id).catch((e) => ({ id, error: String(e.message).slice(0, 300) }))))));
writeFileSync("experiments/w147/w9/table-haiku.json", JSON.stringify(out, null, 1) + "\n");
const cost = out.reduce((a, x) => a + (x.cost ?? 0), 0);
console.log(`done ${out.filter((x) => !x.error).length}/${IDS.length}, cost $${cost.toFixed(4)}`);
for (const x of out) console.log(x.error ? `${x.id} ERROR ${x.error}` : `${x.id}\treader ${x.reader}\t462 ${x.repro462}\tdevel ${x.reproDevel}\t→ ${x.recommendation}\tcontradicted ${x.readerClaimsContradicted?.length ?? 0}`);
