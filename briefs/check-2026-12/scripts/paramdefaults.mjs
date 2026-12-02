import ts from "/Users/umetaninaoyuki/.npm/_npx/dafcb7cdaad6ed61/node_modules/typescript/lib/typescript.js";
import fs from "fs"; import path from "path";
for (const f of process.argv.slice(2)) {
  const sf = ts.createSourceFile(f, fs.readFileSync(f, "utf8"), ts.ScriptTarget.ES2022, true);
  const fns = {};
  sf.forEachChild(n => { if (ts.isFunctionDeclaration(n) && n.name && n.modifiers?.some(m => m.kind === ts.SyntaxKind.ExportKeyword)) (fns[n.name.text] ??= []).push(n); });
  for (const [name, decls] of Object.entries(fns)) {
    const impl = decls.find(d => d.body); if (!impl) continue;
    const tags = decls.flatMap(d => ts.getJSDocTags(d)).filter(t => ts.isJSDocParameterTag(t));
    for (const p of impl.parameters) {
      if (!p.initializer || !ts.isIdentifier(p.name)) continue;
      const init = p.initializer.getText().replace(/\s+/g, "");
      if (init === "{}") continue;
      for (const t of tags) {
        if (t.name.getText() !== p.name.text) continue;
        const c = (typeof t.comment === "string" ? t.comment : ts.getTextOfJSDocComment(t.comment)) ?? "";
        const m = c.match(/[Dd]efault(?:s to|:)?\s*\(?(`[^`]+`|[-\w.+"']+)/);
        if (!m) continue;
        const d = m[1].replace(/[`.]$/g, "").replace(/^`|`$/g, "").replace(/\s+/g, "");
        if (d !== init && !d.includes(init) && !init.includes(d)) console.log(`${f}:${sf.getLineAndCharacterOfPosition(p.getStart()).line + 1} ${name}(${p.name.text}): doc=${d} code=${init}`);
      }
    }
  }
}
