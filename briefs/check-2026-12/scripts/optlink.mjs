import ts from "/Users/umetaninaoyuki/.npm/_npx/dafcb7cdaad6ed61/node_modules/typescript/lib/typescript.js";
import fs from "fs"; import path from "path";
const files = process.argv.slice(2);
const fnSig = {}; // name -> array of {params, ret}
const ifaces = [];
for (const f of files) {
  const sf = ts.createSourceFile(f, fs.readFileSync(f, "utf8"), ts.ScriptTarget.ES2022, true);
  sf.forEachChild(n => {
    if (ts.isFunctionDeclaration(n) && n.name) (fnSig[n.name.text] ??= []).push({ params: n.parameters.map(p => p.type?.getText() ?? "").join(" ; "), ret: n.type?.getText() ?? "", body: n.body?.getText().slice(0, 4000) ?? "" });
    if ((ts.isInterfaceDeclaration(n) || ts.isTypeAliasDeclaration(n)) && n.modifiers?.some(m => m.kind === ts.SyntaxKind.ExportKeyword)) {
      const doc = (n.jsDoc ?? []).map(d => typeof d.comment === "string" ? d.comment : ts.getTextOfJSDocComment(d.comment) ?? "").join(" ");
      ifaces.push({ f, line: sf.getLineAndCharacterOfPosition(n.getStart()).line + 1, name: n.name.text, doc, heritage: n.heritageClauses?.map(h => h.getText()).join(" ") ?? "" });
    }
  });
}
for (const it of ifaces) {
  const m = it.doc.match(/^(Options|Result|Results|The result|The options|Control)\b.*?(\.(\s|$)|$)/s);
  if (!m) continue;
  const links = [...m[0].matchAll(/\{@link (\w+)\}/g)].map(x => x[1]);
  for (const l of links) {
    const sigs = fnSig[l]; if (!sigs) { console.error("nofn", it.name, l); continue; } globalThis.cnt=(globalThis.cnt??0)+1;
    const where = /^(Result|The result)/.test(m[0]) ? "ret" : "params";
    const ok = sigs.some(s => new RegExp(`\\b${it.name}\\b`).test(s[where]) || new RegExp(`\\b${it.name}\\b`).test(s.params + s.ret));
    if (!ok) console.log(`${path.relative(process.cwd(), it.f)}:${it.line} ${it.name} -> ${l} (${where}): ${sigs.map(s => (where==="ret"?s.ret:s.params).slice(0,90)).join(" || ")}`);
  }
}
console.error("checked", globalThis.cnt);
