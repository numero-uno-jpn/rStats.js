// The targets (targets.json) whose declared result type has no field dataUsage (1.46.0 b): the interfaces to extend
import ts from "@typescript/typescript6";
import { readFileSync } from "node:fs";
const targets = new Map(JSON.parse(readFileSync("experiments/levels146/06-datausage/targets.json", "utf8")).map((t) => [t.name, t]));
const program = ts.createProgram(["src/api-reference.ts"], { strict: true, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.NodeNext, moduleResolution: ts.ModuleResolutionKind.NodeNext, noEmit: true });
const checker = program.getTypeChecker();
const entry = checker.getSymbolAtLocation(program.getSourceFile("src/api-reference.ts"));
const missing = new Map();
for (const sym of checker.getExportsOfModule(entry)) {
  const s = sym.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(sym) : sym;
  if (!targets.has(s.getName()) || !(s.flags & ts.SymbolFlags.Function)) continue;
  const decl = s.declarations[0];
  for (const sig of checker.getTypeOfSymbolAtLocation(s, decl).getCallSignatures()) {
    const r = checker.getReturnTypeOfSignature(sig);
    for (const u of r.isUnion() ? r.types : [r]) {
      if (u.flags & (ts.TypeFlags.NumberLike | ts.TypeFlags.StringLike | ts.TypeFlags.BooleanLike)) continue;
      if (checker.isArrayType(u) || checker.isTupleType(u)) continue;
      if (!checker.getPropertyOfType(u, "dataUsage")) {
        const name = u.aliasSymbol?.getName() ?? u.getSymbol()?.getName() ?? checker.typeToString(u).slice(0, 50);
        const where = (u.aliasSymbol ?? u.getSymbol())?.declarations?.[0]?.getSourceFile().fileName.replace(/^.*?src\//, "src/") ?? "?";
        missing.set(name, [...(missing.get(name)?.[0] ?? []), s.getName()].length ? [[...new Set([...(missing.get(name)?.[0] ?? []), s.getName()])], where] : []);
      }
    }
  }
}
console.log(missing.size);
for (const [k, [fns, where]] of missing) console.log(k, where, fns.join(","));
