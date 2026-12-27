// Writes the sizes measured by scripts/size.mjs into the hand-laid tables of docs/performance.md (minified and gzip),
// docs/ja/performance.md, README.md and README.ja.md (gzip only). Each table row is mapped to the labels of size.mjs's
// output (below; several labels where a row shows "a / b"); the numbers of the value cells are replaced in order, the
// rest of the row ("/", ";", the labels) kept. A row count or a number count that does not match is an error: update
// the mapping when a row is added. Written for 1.35.1's release.
//
//   npm run build && node scripts/size-tables.mjs
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const out = execFileSync("node", ["scripts/size.mjs"], { encoding: "utf8" });
const size = new Map();
for (const line of out.split("\n")) {
  const m = /^\| `(.+?)` \| ([\d.]+) KB \| ([\d.]+) KB \|/.exec(line);
  if (m) size.set(m[1], [m[2], m[3]]);
}
const A = (a) => `rStats.js/${a} (all of it)`;
const PERF = [
  ["pnorm"], ["setSeed, rnorm"], ["solve", "svd", "eigen"], ["wilcoxTest"], ["fisherTest"], ["tTest"], ["qbeta"], ["pt, qt"],
  ["glm, glmSummary", "glm with all its methods"], ["everything"],
  ...["distributions", "tests", "linalg", "descriptive", "numerics", "special"].map((a) => [A(a)]),
  ["lmer (from /mixed)", "lmer, lmerSummary, lmerContest, lmerAnova (from /mixed)"],
  ["glmer (from /mixed)", "glmer, glmerSummary, glmerAnova, glmerPredict (from /mixed)"], [A("mixed")],
  ["polr (from /regression)", "polr with all its methods (from /regression)"],
  ["rlm (from /regression)", "rlm with all its methods (from /regression)"],
  ["nls (from /regression)", "nls with all its methods (from /regression)"],
  ...["regression", "multivariate", "timeseries", "smoothing", "causal", "plot", "emmeans", "io", "format", "locales", "r-code"].map((a) => [A(a)]),
];
const README = [
  ["pnorm"], ["setSeed, rnorm"], ["solve", "svd", "eigen"], ["wilcoxTest", "fisherTest", "tTest"], ["qbeta", "pt, qt"],
  ["glm, glmSummary", "glm with all its methods"],
  ["lmer (from /mixed)", "lmer, lmerSummary, lmerContest, lmerAnova (from /mixed)"],
  ["glmer (from /mixed)", "glmer, glmerSummary, glmerAnova, glmerPredict (from /mixed)"],
  ["polr (from /regression)", "rlm (from /regression)", "nls (from /regression)"],
  ["clm (from /regression)", "clm with all its methods (from /regression)", "clmm with all its methods (from /mixed)"],
  ["coxme with all its methods (from /mixed)"],
  ["rmaMh, rmaPeto (from /tests)", "rmaMv with its methods (from /tests)", "rmaGlmm (from /tests)"],
  ["the Conover and Nemenyi tests (from /tests)", "varRoc, covRoc, powerRocTest (from /tests)"],
  ["the influence diagnostics of lm and glm (from /tests)"],
  ["loess with its methods (from /smoothing)", "smoothSpline with its predictions (from /smoothing)"],
  ["nlm, nlminb and constrOptim (from /numerics)", "mle with its methods (from /regression)"],
  ["fft and specPgram (from /timeseries)", "structTS with tsSmooth (from /timeseries)"],
  ["bs, ns and interpSpline (from /smoothing)", "free1way with its summary, intervals and power (from /tests)"],
  ["everything"], [A("emmeans")],
];
const NUM = /\d+\.\d/g;
const fill = (cell, vals) => { let i = 0; return cell.replace(NUM, () => vals[i++]); };
function update(path, mapping, gzipOnly) {
  const lines = readFileSync(path, "utf8").split("\n");
  const rows = lines.flatMap((l, i) => (l.startsWith("|") && l.includes("KB |") ? [i] : []));
  if (rows.length !== mapping.length) throw new Error(`${path}: ${rows.length} rows, the mapping has ${mapping.length}`);
  let changed = 0;
  rows.forEach((i, k) => {
    const labels = mapping[k];
    for (const l of labels) if (!size.has(l)) throw new Error(`size.mjs gave no "${l}"`);
    const cells = lines[i].split("|");
    const cols = gzipOnly ? [[cells.length - 2, 1]] : [[cells.length - 3, 0], [cells.length - 2, 1]];
    for (const [c, which] of cols) {
      if ((cells[c].match(NUM) ?? []).length !== labels.length) throw new Error(`${path}: row "${lines[i]}" has not ${labels.length} numbers`);
      cells[c] = fill(cells[c], labels.map((l) => size.get(l)[which]));
    }
    const row = cells.join("|");
    if (row !== lines[i]) { lines[i] = row; changed++; }
  });
  writeFileSync(path, lines.join("\n"));
  console.log(`${path}: ${changed} rows changed`);
}
update("docs/performance.md", PERF, false);
update("docs/ja/performance.md", PERF, false);
update("README.md", README, true);
update("README.ja.md", README, true);
