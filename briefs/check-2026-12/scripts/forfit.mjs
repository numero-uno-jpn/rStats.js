import ts from "/Users/umetaninaoyuki/.npm/_npx/dafcb7cdaad6ed61/node_modules/typescript/lib/typescript.js";
import fs from "fs"; import path from "path";
for (const f of process.argv.slice(2)) {
  const sf = ts.createSourceFile(f, fs.readFileSync(f, "utf8"), ts.ScriptTarget.ES2022, true);
  sf.forEachChild(n => {
    if (!ts.isFunctionDeclaration(n) || !n.name || !n.modifiers?.some(m => m.kind === ts.SyntaxKind.ExportKeyword)) return;
    const doc = (n.jsDoc ?? []).map(d => typeof d.comment === "string" ? d.comment : ts.getTextOfJSDocComment(d.comment) ?? "").join(" ");
    const m = doc.match(/For (?:an? |the )?`?([A-Za-z.]+)`? (?:fits?|objects?|results?)\b[^.]*\./g);
    if (!m) return;
    const p0 = n.parameters[0]?.type?.getText() ?? "";
    console.log(`${path.relative(process.cwd(), f)}:${sf.getLineAndCharacterOfPosition(n.getStart()).line + 1} ${n.name.text}(${p0.slice(0, 60)}) :: ${m.join(" | ").slice(0, 160)}`);
  });
}
