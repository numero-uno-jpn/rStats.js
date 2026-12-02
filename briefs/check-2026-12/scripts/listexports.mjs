import { writeFileSync } from "node:fs";
const entries = ["special","distributions","tests","linalg","descriptive","numerics","mixed","regression","multivariate","timeseries","smoothing","causal","plot","emmeans"];
const out = [];
for (const e of entries) {
  const m = await import(`./bundle/${e}.mjs`);
  for (const [k, v] of Object.entries(m)) out.push({ entry: e, name: k, kind: typeof v });
}
writeFileSync("exports.json", JSON.stringify(out));
const c = {}; for (const o of out) c[o.entry] = (c[o.entry]||0)+1;
console.log(out.length, c, out.filter(o=>o.kind!=="function").map(o=>o.entry+":"+o.name+":"+o.kind).join(" "));
