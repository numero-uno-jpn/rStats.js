// Classifies the public functions for dataUsage (1.46.0 b) from their types: a test (the result has a p-value), a
// fit (coefficients, naAction or a formula and data frame), a result derived from a fit (a parameter whose type is a
// fit), or other. Output: classify.tsv (name, class, area file, return type) and a count per class and folder.
import ts from "@typescript/typescript6";
import { writeFileSync } from "node:fs";
const program = ts.createProgram(["src/api-reference.ts"], { strict: true, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.NodeNext, moduleResolution: ts.ModuleResolutionKind.NodeNext, noEmit: true });
const checker = program.getTypeChecker();
const entry = checker.getSymbolAtLocation(program.getSourceFile("src/api-reference.ts"));
const props = (t) => {
  const names = new Set();
  const types = t.isUnion() ? t.types : [t];
  for (const u of types) for (const p of checker.getPropertiesOfType(u)) names.add(p.getName());
  return names;
};
const isTestType = (n) => n.has("pValue") || n.has("pValues") || n.has("pValueTable") || (n.has("statistic") && (n.has("parameter") || n.has("method")));
const isFitType = (n) => n.has("coefficients") || n.has("naAction") || n.has("coef") || n.has("beta") && n.has("weights");
const out = [];
const seen = new Set();
for (const sym of checker.getExportsOfModule(entry)) {
  const s = sym.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(sym) : sym;
  if (!(s.flags & ts.SymbolFlags.Function)) continue;
  const decl = s.declarations?.[0];
  const file = decl?.getSourceFile().fileName ?? "";
  const key = file + "#" + s.getName();
  if (seen.has(key)) continue;
  seen.add(key);
  const type = checker.getTypeOfSymbolAtLocation(s, decl);
  const sigs = type.getCallSignatures();
  let cls = "other";
  let ret = "";
  let derived = false, test = false, fit = false, formula = false;
  for (const sig of sigs) {
    const r = checker.getReturnTypeOfSignature(sig);
    ret = checker.typeToString(r).slice(0, 60);
    const n = props(r);
    if (isTestType(n)) test = true;
    if (isFitType(n)) fit = true;
    const params = sig.getParameters();
    const p0 = params[0] ? checker.getTypeOfSymbolAtLocation(params[0], decl) : undefined;
    if (p0 && !(p0.flags & ts.TypeFlags.StringLike) && !(p0.flags & ts.TypeFlags.NumberLike)) {
      const pn = props(p0);
      if (isFitType(pn) || pn.has("naAction") || pn.has("frame") || pn.has("model") && pn.has("call")) derived = true;
    }
    if (p0 && p0.flags & ts.TypeFlags.StringLike && params[1] && checker.typeToString(checker.getTypeOfSymbolAtLocation(params[1], decl)).includes("DataFrame")) formula = true;
  }
  cls = derived ? "derived" : test ? "test" : fit || formula ? "fit" : "other";
  out.push([s.getName(), cls, file.replace(/^.*?src\//, "src/"), ret]);
}
out.sort((a, b) => a[2].localeCompare(b[2]) || a[0].localeCompare(b[0]));
writeFileSync("experiments/levels146/06-datausage/classify.tsv", out.map((r) => r.join("\t")).join("\n") + "\n");
const count = {};
for (const [, c, f] of out) { const k = c + "\t" + f.split("/")[1]; count[k] = (count[k] ?? 0) + 1; }
console.log(out.length, Object.entries(count).sort().map(([k, v]) => `${k}\t${v}`).join("\n"));
