// The inventory of a future R-like `format` (ROADMAP, the user's decision of 2026-12-08): every exported function with
// its R counterpart (docs/r-functions.md), its area, the type it returns (TypeDoc's JSON) and a first guess of the kind
// of text R prints for that counterpart's result, from the returned type's fields:
//
//   htest      a test: a statistic and a p-value (R's print.htest)
//   power      a power or sample-size calculation (R's print.power.htest)
//   pairwise   a matrix of p-values of pairwise comparisons (print.pairwise.htest)
//   model      a fitted model: coefficients (R prints the call and the coefficients; summary() a table)
//   summary    a summary of a fit: a coefficient table with standard errors (print.summary.*)
//   table      a table of rows (an analysis of variance, a data frame, a contingency table)
//   vector     numbers, a matrix or a vector result (R's print of a numeric vector: [1] ...)
//   own        the rest: a result R prints in a layout of its own (meta-analyses, quality control charts, forecasts,
//              grids of marginal means, ...), looked at by hand when the oracles are written
//   none       nothing to print (no result)
//
// The guess is the machine's; the oracles of the text (oracle/print-*.R) settle each function's kind.
//
//   npx --yes typedoc@0.28.20 --json <dir>/api.json --out <dir>/site
//   node scripts/print-inventory.mjs <dir>/api.json      writes briefs/print/inventory.json and inventory.md
//
// Written for rStats.js.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const api = JSON.parse(readFileSync(process.argv[2], "utf8"));

// every reflection by id
const byId = new Map();
const all = [];
(function walk(n) {
  for (const c of n.children ?? []) {
    byId.set(c.id, c);
    all.push(c);
    walk(c);
  }
})(api);

// R's counterpart and the area of each export, from the index
const index = new Map();
let area = "";
for (const line of readFileSync(`${root}docs/r-functions.md`, "utf8").split("\n")) {
  const h = /^## (.+)$/.exec(line);
  if (h) area = h[1];
  const m = /^\| (.+?) \| `([^`]+)` \|/.exec(line);
  if (m && !m[1].startsWith("R function")) index.set(m[2], { r: m[1].replace(/`/g, ""), area });
}

/** The property names of a type (an interface, a type alias of an object, an intersection or union of them) */
function fieldsOf(t, seen = new Set()) {
  if (!t) return [];
  if (t.type === "reference" && t.target !== undefined && byId.has(t.target) && !seen.has(t.target)) {
    seen.add(t.target);
    const r = byId.get(t.target);
    const own = (r.children ?? []).map((c) => c.name);
    return [...own, ...fieldsOf(r.type, seen), ...(r.extendedTypes ?? []).flatMap((e) => fieldsOf(e, seen))];
  }
  if (t.type === "reflection") return (t.declaration?.children ?? []).map((c) => c.name);
  if (t.type === "intersection" || t.type === "union") return t.types.flatMap((x) => fieldsOf(x, seen));
  return [];
}
const typeName = (t) => {
  if (!t) return "void";
  if (t.type === "reference") return t.name + (t.typeArguments ? `<${t.typeArguments.map(typeName).join(", ")}>` : "");
  if (t.type === "intrinsic") return t.name;
  if (t.type === "array") return `${typeName(t.elementType)}[]`;
  if (t.type === "union") return t.types.map(typeName).join(" | ");
  if (t.type === "reflection") return "{...}";
  if (t.type === "literal") return JSON.stringify(t.value);
  return t.type;
};

function kindOf(name, t, fields) {
  const f = new Set(fields);
  const tn = typeName(t);
  if (tn === "void") return "none";
  // numbers, vectors and matrices of numbers (also a union of them), typed arrays, tuples, named numbers, the values of
  // the self-starting models (numbers with their gradient), spline bases (matrices)
  const numeric = /^((number|boolean|string|bigint)(\[\])*|null|Int32Array|Float64Array|tuple|Record<string, number>)$/;
  if (tn.split(" | ").every((p) => numeric.test(p)) || /^(VectorResult|Matrix|number\[\]\[\]|SelfStartValue|SplineBasis)/.test(tn)) return "vector";
  if (f.has("power") && (f.has("n") || f.has("sampleSize"))) return "power";
  if (/^pairwise/.test(name) && (f.has("pValue") || f.has("pValues"))) return "pairwise";
  if ((f.has("statistic") || f.has("statistics")) && (f.has("pValue") || f.has("p") || f.has("pvalue"))) return "htest";
  if (f.has("coefficients") && (f.has("stdErrors") || f.has("standardErrors") || f.has("table") || /Summary/.test(tn))) return "summary";
  if (f.has("coefficients") || f.has("coef") || /Fit\b|Fit</.test(tn)) return "model";
  if (f.has("rows") || f.has("columns") || /Table|Anova|Frame/.test(tn)) return "table";
  if (f.size > 0 && [...f].every((k) => k === "values" || k === "warnings")) return "vector";
  return "own";
}

// the cases R's printed text was recorded for (test/fixtures/print-*.json), per export
const cases = new Map();
for (const f of readdirSync(`${root}test/fixtures`).filter((x) => /^print-.*\.json$/.test(x))) {
  for (const c of JSON.parse(readFileSync(`${root}test/fixtures/${f}`, "utf8")).cases) cases.set(c.export, (cases.get(c.export) ?? 0) + 1);
}
const rows = [];
for (const r of all) {
  if (r.kind !== 64 || !index.has(r.name)) continue;
  const { r: rName, area: a } = index.get(r.name);
  if (rName.startsWith("(not in R)")) continue;
  const t = r.signatures?.[0]?.type;
  rows.push({ area: a, export: r.name, r: rName, returns: typeName(t), kind: kindOf(r.name, t, fieldsOf(t)), cases: cases.get(r.name) ?? 0 });
}
rows.sort((x, y) => x.area.localeCompare(y.area) || x.export.localeCompare(y.export));

const kinds = ["htest", "power", "pairwise", "summary", "model", "table", "own", "vector", "none"];
const count = (pred) => rows.filter(pred).length;
const areas = [...new Set(rows.map((r) => r.area))];
const out = `${root}briefs/print`;
mkdirSync(out, { recursive: true });
writeFileSync(`${out}/inventory.json`, `${JSON.stringify({ generated: "node scripts/print-inventory.mjs", rows }, null, 1)}\n`);
const md = [
  "# The inventory of R-like printing (generated by scripts/print-inventory.mjs; do not edit)",
  "",
  "Every exported function with an R counterpart, by area and by the machine's guess of the kind of text R prints (the",
  "kinds are described in the script). The oracles of the text (oracle/print-*.R) settle each function's kind.",
  "",
  `| Area | ${kinds.join(" | ")} | all |`,
  `|---|${kinds.map(() => "---:").join("|")}|---:|`,
  ...areas.map((a) => `| ${a} | ${kinds.map((k) => count((r) => r.area === a && r.kind === k)).join(" | ")} | ${count((r) => r.area === a)} |`),
  `| **all** | ${kinds.map((k) => `**${count((r) => r.kind === k)}**`).join(" | ")} | **${rows.length}** |`,
  "",
  `Recorded so far (test/fixtures/print-*.json): ${count((r) => r.cases > 0)} functions, ${rows.reduce((s, r) => s + r.cases, 0)} cases; by kind: ${kinds.map((k) => `${k} ${count((r) => r.kind === k && r.cases > 0)}/${count((r) => r.kind === k)}`).join(", ")}.`,
  "",
  ...kinds.flatMap((k) => [`## ${k} (${count((r) => r.kind === k)})`, "", ...rows.filter((r) => r.kind === k).map((r) => `- [${r.cases > 0 ? "x" : " "}] \`${r.export}\` (${r.r}; ${r.area}): ${r.returns}${r.cases > 0 ? ` (${r.cases} cases)` : ""}`), ""]),
].join("\n");
writeFileSync(`${out}/inventory.md`, md);
console.log(md.split("\n").slice(0, 8 + areas.length + 1).join("\n"));
