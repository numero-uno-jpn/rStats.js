// For each public function classified "derived" (its first parameter is a fit) whose result is an object (not an
// array or a number), whether its body passes a parameter to reported(...) or inheritUsage / attachUsage (so that
// the result gets the fit's dataUsage). A rough static check (1.46.0 b): prints the ones without either.
import { readFileSync } from "node:fs";
const rows = readFileSync("experiments/levels146/06-datausage/classify.tsv", "utf8").trim().split("\n").map((l) => l.split("\t"));
const out = [];
for (const [name, cls, file, ret] of rows) {
  if (cls !== "derived") continue;
  if (/^(number|boolean|string)(\[\])*( \||$)/.test(ret) || /^\(?number\[\]/.test(ret) || /^number\[\]\[\]/.test(ret) || /^Record<string, number>$/.test(ret)) continue;
  const src = readFileSync(file, "utf8");
  const i = src.search(new RegExp(`export function ${name}\\b[^;]*?\\{\\n`));
  if (i < 0) { out.push(`${name}\t${file}\t?`); continue; }
  const j = src.indexOf("\n}\n", i);
  const body = src.slice(i, j);
  const ok = /reported\("[^"]+",[\s\S]*?,\s*\w+[\s\S]*?\)/.test(body) && /reported\([^;]*,\s*(fit|object|model|given|x|curve|m|fits|f|g|grid|emm|object1)\b/.test(body);
  const ok2 = /inheritUsage|attachUsage|withLayoutUsage|usageFromGiven/.test(body);
  if (!ok && !ok2) out.push(`${name}\t${file}\t${ret.slice(0, 40)}`);
}
console.log(out.length);
console.log(out.join("\n"));
