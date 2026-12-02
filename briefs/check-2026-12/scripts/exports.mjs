import ts from "/Users/umetaninaoyuki/.npm/_npx/dafcb7cdaad6ed61/node_modules/typescript/lib/typescript.js";
import fs from "fs"; import path from "path";
const root = "/Users/umetaninaoyuki/repos/EMUYN/rStats.js";
const entries = fs.readdirSync(root + "/src/entries").map(f => root + "/src/entries/" + f);
const prog = ts.createProgram(entries, { module: ts.ModuleKind.NodeNext, moduleResolution: ts.ModuleResolutionKind.NodeNext, target: ts.ScriptTarget.ES2022, allowJs: false });
const ch = prog.getTypeChecker();
const out = [];
for (const e of entries) {
  const sf = prog.getSourceFile(e); const msym = ch.getSymbolAtLocation(sf);
  for (const s of ch.getExportsOfModule(msym)) {
    let t = s; if (t.flags & ts.SymbolFlags.Alias) t = ch.getAliasedSymbol(t);
    const d = t.declarations?.[0]; if (!d) continue;
    const file = path.relative(root, d.getSourceFile().fileName);
    const line = d.getSourceFile().getLineAndCharacterOfPosition(d.getStart()).line + 1;
    const doc = ts.displayPartsToString(t.getDocumentationComment(ch));
    const kind = ts.SyntaxKind[d.kind];
    out.push({ entry: path.basename(e, ".ts"), name: s.name, file, line, kind, hasDoc: doc.length > 0 || (ts.getJSDocTags(d).length>0) });
  }
}
fs.writeFileSync(process.argv[2], JSON.stringify(out, null, 0));
console.log(out.length, "exports;", out.filter(o => !o.hasDoc).length, "without doc");
for (const o of out.filter(o => !o.hasDoc)) console.log("NODOC", o.entry, o.name, o.file + ":" + o.line, o.kind);
