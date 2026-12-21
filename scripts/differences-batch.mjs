// Adds a batch of entries to the database of differences and puts their D ids in the tests' reasons in place of the
// provisional ids of the comparisons (NEW-area-n; kept in parentheses: "D1234 (NEW-x-1, ...)"). Written for 1.35.1's P6.
// The Japanese text of a new entry is the English one marked "- (未訳) " until it is translated. A run can be repeated:
// an entry whose English text is already in the database keeps its id. Afterwards run
// `node scripts/differences.mjs render` and `check`, and the tests whose reasons changed (some tests pick known
// differences by the start of their reason: look for patterns of the old ids).
//
//   node scripts/differences-batch.mjs batch.json      (in the repository's root)
// batch: [{ ids: ["NEW-x-1", ...], after: "D0123", en: "- ...", cls: "design-choice", verdict?: "suspected", evidence?: [...] }]
//        or { ids: [...], to: "D0123" } to give the provisional ids an existing entry's id
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadDb } from "./differences/db.mjs";
const batch = JSON.parse(readFileSync(process.argv[2], "utf8"));
const tmp = mkdtempSync(join(tmpdir(), "differences-batch-"));
const existing = new Map([...loadDb().entries.values()].map((e) => [e.text.en, e.id]));
const map = new Map();
let prevAfter = new Map();
for (const b of batch) {
  if (b.to) { for (const id of b.ids) map.set(id, b.to); continue; }
  if (!b.en.startsWith("- ")) throw new Error(`not an item: ${b.en.slice(0, 40)}`);
  // (already added by an earlier run of the batch: its id)
  if (existing.has(b.en)) { const id = existing.get(b.en); prevAfter.set(b.after, id); for (const p of b.ids) map.set(p, id); console.log(id, b.ids.join(","), "(existing)"); continue; }
  writeFileSync(`${tmp}/en.md`, b.en);
  writeFileSync(`${tmp}/ja.md`, `- (未訳) ${b.en.slice(2)}`);
  // entries with the same anchor go in the batch's order
  const after = prevAfter.get(b.after) ?? b.after;
  const sets = [`classification=${b.cls}`, "version=1.35.1", "review.status=reviewed", "review.by=claude", "review.date=2026-12-06"];
  if (b.verdict) sets.push(`bug.verdict=${b.verdict}`);
  if (b.basis) sets.push(`bug.basis=${b.basis}`);
  for (const e of b.evidence ?? []) sets.push(`evidence+=${e}`);
  const out = execFileSync("node", ["scripts/differences.mjs", "add", "--after", after, "--en-file", `${tmp}/en.md`, "--ja-file", `${tmp}/ja.md`, ...sets], { encoding: "utf8" });
  const id = /added (D\d{4})/.exec(out)[1];
  prevAfter.set(b.after, id);
  for (const p of b.ids) map.set(p, id);
  console.log(id, b.ids.join(","));
}
// the tests' reasons
const files = [...readdirSync("test").filter((f) => f.endsWith(".ts")).map((f) => `test/${f}`), ...readdirSync("test/helpers").map((f) => `test/helpers/${f}`)];
for (const f of files) {
  let s = readFileSync(f, "utf8");
  const before = s;
  for (const [p, d] of map) {
    const esc = p.replace(/[-]/g, "\\-");
    s = s.replace(new RegExp(`(["\`])${esc}(?!\\d) \\(`, "g"), `$1${d} (${p}, `);
    s = s.replace(new RegExp(`(["\`])${esc}(?!\\d)([:;,])`, "g"), `$1${d} (${p})$2`);
    s = s.replace(new RegExp(`(["\`])${esc}(?!\\d)'s kind`, "g"), `$1${d}'s kind (${p})`);
  }
  if (s !== before) { writeFileSync(f, s); console.log("reasons:", f); }
}
const left = [...map.keys()].filter((p) => files.some((f) => new RegExp(`["\`]${p}(?!\\d)`).test(readFileSync(f, "utf8"))));
if (left.length) console.log("NOT REPLACED (an id inside a string, see by hand):", left.join(" "));
