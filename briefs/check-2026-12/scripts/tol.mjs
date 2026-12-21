import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
const ROOT = "/Users/umetaninaoyuki/repos/EMUYN/rStats.js";
const info = JSON.parse(readFileSync("testinfo2.json", "utf8"));
const NUM = String.raw`(\d+(?:\.\d+)?(?:e-?\d+)?|\d*\.\d+(?:e-?\d+)?)`;
const pats = [
  [new RegExp(String.raw`\b(tolerance|tol|TOL|rtol|atol|relTol|absTol|eps|TOLERANCE)\w*\s*[:=]\s*${NUM}`, "g"), 2],
  [new RegExp(String.raw`toBeLessThan(?:OrEqual)?\(\s*${NUM}\s*(?:\*|\))`, "g"), 1],
  [new RegExp(String.raw`toBeCloseTo\([^,()]*(?:\([^()]*\))?[^,()]*,\s*(\d+)\s*\)`, "g"), "digits"],
  [new RegExp(String.raw`\b(?:close|near|approx|expectClose|vec|vector|matrix|cmp|check|rel|same|eq)\w*\([^;]*?,\s*${NUM}\s*\)`, "g"), 1],
];
const rows = [];
for (const [rel, v] of Object.entries(info)) {
  if (!v.ref.length) continue;
  const lines = readFileSync(path.join(ROOT, rel), "utf8").split("\n");
  const inRef = (ln) => v.refRanges.some(([a, b]) => ln >= a && ln <= b);
  lines.forEach((l, i) => {
    if (!inRef(i + 1)) return;
    const code = l.replace(/\/\/.*$/, "");
    for (const [re, g] of pats) {
      re.lastIndex = 0; let m;
      while ((m = re.exec(code))) {
        let val;
        if (g === "digits") { const d = +m[1]; if (d >= 8) continue; val = 0.5 * 10 ** -d; }
        else { val = Number(m[g]); if (!(val > 1e-8) || val >= 1) continue; }
        const prev = [lines[i - 1], lines[i - 2]].map((x) => (x ?? "").trim());
        const reason = /\/\/|\/\*/.test(l) || prev.some((p) => /^\/\/|^\*|^\/\*/.test(p)) || /(it|describe)\(\s*["'`][^"'`]*(\d+e-\d+|within|to 1e|tolerance|R's (error|randomised|accuracy))/.test(l + " " + prev.join(" "));
        rows.push({ file: rel, line: i + 1, val, reason, text: l.trim().slice(0, 160) });
      }
    }
  });
}
// dedupe same line
const seen = new Set(); const uniq = rows.filter((r) => { const k = r.file + ":" + r.line + ":" + r.val; if (seen.has(k)) return false; seen.add(k); return true; });
writeFileSync("tol.json", JSON.stringify(uniq, null, 1));
const bins = { "1e-8..1e-6": 0, "1e-6..1e-4": 0, "1e-4..1e-2": 0, ">=1e-2": 0 };
for (const r of uniq) { if (r.val < 1e-6) bins["1e-8..1e-6"]++; else if (r.val < 1e-4) bins["1e-6..1e-4"]++; else if (r.val < 1e-2) bins["1e-4..1e-2"]++; else bins[">=1e-2"]++; }
console.log(uniq.length, bins, "with reason", uniq.filter((r) => r.reason).length, "files", new Set(uniq.map((r) => r.file)).size);
const byFile = {}; for (const r of uniq) (byFile[r.file] ??= []).push(r);
console.log(Object.entries(byFile).sort((a, b) => b[1].length - a[1].length).slice(0, 25).map(([f, r]) => `${f} ${r.length} (no reason ${r.filter(x=>!x.reason).length})`).join("\n"));
