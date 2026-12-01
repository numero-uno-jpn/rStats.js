const path = require("path");
const ROOT = "/Users/umetaninaoyuki/repos/EMUYN/rStats.js";
const ts = require(ROOT + "/node_modules/typescript");
const entries = ["special","distributions","tests","linalg","descriptive","numerics","mixed","regression","multivariate","timeseries","smoothing","causal","plot","emmeans"];
const files = entries.map(e => path.join(ROOT, "src/entries", e + ".ts"));
const program = ts.createProgram(files, { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.NodeNext, moduleResolution: ts.ModuleResolutionKind.NodeNext, allowJs: false, noEmit: true });
const checker = program.getTypeChecker();
const out = [];
for (let i = 0; i < files.length; i++) {
  const sf = program.getSourceFile(files[i]);
  const sym = checker.getSymbolAtLocation(sf);
  for (const ex of checker.getExportsOfModule(sym)) {
    let s = ex; if (s.flags & ts.SymbolFlags.Alias) s = checker.getAliasedSymbol(s);
    if (!(s.flags & ts.SymbolFlags.Value)) continue;
    const decl = s.declarations && s.declarations[0];
    const src = decl ? path.relative(ROOT, decl.getSourceFile().fileName) : "";
    const kind = s.flags & ts.SymbolFlags.Function ? "function" : s.flags & ts.SymbolFlags.Class ? "class" : "value";
    out.push({ entry: entries[i], name: ex.name, src, kind });
  }
}
require("fs").writeFileSync(path.join(__dirname, "exports.json"), JSON.stringify(out, null, 1));
const c = {}; for (const o of out) c[o.entry] = (c[o.entry]||0)+1; console.log(out.length, c);
