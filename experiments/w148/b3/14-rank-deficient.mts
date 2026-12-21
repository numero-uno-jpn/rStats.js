// B3 item 8: rStats.js on 14-rank-deficient.R's data (compare with its .txt): the columns kept and lmerTest's df
import { readFileSync } from "node:fs";
import { lmer, lmerSummary } from "../../../src/entries/mixed.ts";
const lines = readFileSync(process.argv[2]!, "utf8").trim().split("\n");
const head = lines[0]!.split(",").map((s) => s.replace(/"/g, ""));
const d: Record<string, (string | number)[]> = Object.fromEntries(head.map((h) => [h, []]));
for (const l of lines.slice(1)) l.split(",").forEach((v, i) => d[head[i]!]!.push(v.startsWith('"') ? v.replace(/"/g, "") : Number(v)));
for (const f of ["y ~ a + b + c + e + (1 | g)", "y ~ c + e + a + b + (1 | g)", "y ~ e + c + b + a + (1 | g)", "y ~ a + b + c1000 + e + (1 | g)", "y ~ a + b + (1 | g)"]) {
  const fit = lmer(f, d as never);
  const s = lmerSummary(fit);
  console.log(f, "kept", fit.fixefNames.join(" "), "\n  fixef", fit.fixef.map((v) => v.toPrecision(10)).join(" "), "\n  df", s.df!.map((v) => v.toPrecision(10)).join(" "), fit.messages);
}
