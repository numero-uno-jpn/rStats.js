// The exported functions with an optional positional parameter of a scalar type (not an options object): a null
// given there passes checkOptions, which sees only option objects, and could become the default silently (1.44.4:
// cohenES("r", null), seq(null, 5) and glmResiduals(fit, null) did; experiments/review1444-log.md 3).
//
//   RSTATS_TS5=<folder with node_modules/typescript 5> node scripts/positional-null-sweep.mjs
//
// Prints one line per parameter: function, index, name, type, "null-ok" when the type allows null, file.
// (the repository's TypeScript 7 has no compiler API in JavaScript, as scripts/option-null-sweep.mjs)
import { createRequire } from "node:module";
import { join, relative, resolve } from "node:path";
import { readdirSync } from "node:fs";
const ts = createRequire(join(process.env.RSTATS_TS5 ?? "", "x.js"))("typescript");

const ROOT = resolve(import.meta.dirname, "..");
const cfg = ts.getParsedCommandLineOfConfigFile(join(ROOT, "tsconfig.json"), {}, { ...ts.sys, onUnRecoverableConfigFileDiagnostic: () => {} });
const entries = readdirSync(join(ROOT, "src/entries")).filter((f) => f.endsWith(".ts")).map((f) => join(ROOT, "src/entries", f));
const program = ts.createProgram({ rootNames: entries, options: cfg.options });
const checker = program.getTypeChecker();
const SCALAR = ts.TypeFlags.StringLike | ts.TypeFlags.NumberLike | ts.TypeFlags.BooleanLike | ts.TypeFlags.Undefined | ts.TypeFlags.Null;
const out = new Map();
for (const e of entries) {
  const sf = program.getSourceFile(e);
  const mod = checker.getSymbolAtLocation(sf);
  if (mod === undefined) continue;
  for (const ex of checker.getExportsOfModule(mod)) {
    const s = ex.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(ex) : ex;
    if (!(s.flags & ts.SymbolFlags.Function)) continue;
    for (const sig of checker.getTypeOfSymbolAtLocation(s, sf).getCallSignatures()) {
      sig.getParameters().forEach((p, i) => {
        const decl = p.valueDeclaration;
        if (decl === undefined || !ts.isParameter(decl) || decl.dotDotDotToken || !(decl.questionToken || decl.initializer)) return;
        const pt = checker.getTypeOfSymbolAtLocation(p, decl);
        const parts = pt.isUnion() ? pt.types : [pt];
        // (string & {}, the open string of a list of names, counts as a string)
        const scalar = (x) => (x.flags & SCALAR) !== 0 || (x.isIntersection() && x.types.some((y) => y.flags & ts.TypeFlags.StringLike));
        if (!parts.every(scalar)) return;
        const nullOk = parts.some((x) => x.flags & ts.TypeFlags.Null) ? "null-ok" : "";
        out.set(`${s.name}/${i}`, [s.name, i, p.name, checker.typeToString(pt), nullOk, relative(ROOT, decl.getSourceFile().fileName)].join("\t"));
      });
    }
  }
}
for (const v of [...out.values()].sort()) console.log(v);
