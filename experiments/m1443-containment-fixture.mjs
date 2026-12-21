// 1.44.3 M1: test/fixtures/m1443-containment.json from the outputs of m1443-containment-probe.R and -probe2.R (the
// data and the F (lmer) or Chisq (clm) of Types II and III of every formula)
import { readFileSync, writeFileSync } from "node:fs";
const out = [];
for (const name of ["m1443-containment-probe", "m1443-containment-probe2"]) {
  const lines = readFileSync(new URL(`${name}.txt`, import.meta.url), "utf8").split("\n");
  const b = lines.indexOf("DATA_BEGIN"), e = lines.indexOf("DATA_END");
  const header = lines[b + 1].split(",").map((s) => s.replace(/"/g, ""));
  const rows = lines.slice(b + 2, e).map((l) => l.split(",").map((s) => s.replace(/"/g, "")));
  const data = Object.fromEntries(header.map((h, j) => [h, rows.map((r) => (["g", "h", "f", "k", "o"].includes(h) ? r[j] : Number(r[j])))]));
  const cases = [];
  let cur, type, inTable = false;
  for (const l of lines.slice(e)) {
    const m = l.match(/^(====|####) (.*)$/);
    if (m) { cur = { formula: m[2], model: m[1] === "####" ? "clm" : "lmer", II: {}, III: {} }; cases.push(cur); inTable = false; continue; }
    const t = l.match(/^-- type (\d)/);
    if (t) { type = t[1] === "2" ? "II" : "III"; inTable = true; continue; }
    if (/^\s+L\[/.test(l)) { inTable = false; continue; }
    const r = l.match(/^\s*(\S.*?)\s+(\d+)\s+([-0-9.eE+]+)\s*$/);
    if (r && inTable) cur[type][r[1]] = Number(r[3]);
  }
  out.push({ source: `experiments/${name}.R`, data, cases });
}
writeFileSync(new URL("../test/fixtures/m1443-containment.json", import.meta.url), JSON.stringify({ $comment: "lmerTest's anova (lmer, F) and ordinal's anova (clm, Chisq), Types II and III, R 4.6.2; made by experiments/m1443-containment-fixture.mjs", sets: out }) + "\n");
