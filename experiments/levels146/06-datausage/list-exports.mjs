// Lists the public functions (unique by declaration) with category, source and return types, from the API inventory
// (npm run spec:inventory). Output: experiments/levels146/06-datausage/exports.tsv. Written for 1.46.0 (b).
import { readFileSync, writeFileSync } from "node:fs";
const inv = JSON.parse(readFileSync("spec/rstats-cs/generated/public-api-inventory.json", "utf8"));
const seen = new Map();
for (const e of inv.exports) {
  if (e.kind !== "function" || !e.valueExport) continue;
  const key = e.symbolKey;
  if (seen.has(key)) { seen.get(key).subpaths.add(e.subpath); continue; }
  const cat = (e.documentationTags ?? []).find((t) => t.name === "category")?.text?.trim() ?? "";
  const rets = [...new Set((e.overloads ?? []).map((o) => String(o.returnType ?? "").replace(/\s+/g, " ")))];
  seen.set(key, { name: e.exportName, cat, src: e.declarations?.[0]?.source ?? "", rets, subpaths: new Set([e.subpath]) });
}
const rows = [...seen.values()].sort((a, b) => a.src.localeCompare(b.src) || a.name.localeCompare(b.name));
writeFileSync("experiments/levels146/06-datausage/exports.tsv", rows.map((r) => [r.name, r.cat, r.src, [...r.subpaths].join(","), r.rets.join(" | ")].join("\t")).join("\n") + "\n");
console.log(rows.length);
