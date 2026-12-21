import ts from "/Users/umetaninaoyuki/.npm/_npx/dafcb7cdaad6ed61/node_modules/typescript/lib/typescript.js";
import fs from "fs"; import path from "path";
const files = process.argv.slice(2);
const ifaceProps = {}; // name -> {props:Set, ext:[]}
const fns = [];
for (const f of files) {
  const sf = ts.createSourceFile(f, fs.readFileSync(f, "utf8"), ts.ScriptTarget.ES2022, true);
  sf.forEachChild(n => {
    if (ts.isInterfaceDeclaration(n)) ifaceProps[n.name.text] = { props: new Set(n.members.map(m => m.name?.getText().replace(/"/g, "")).filter(Boolean)), ext: n.heritageClauses?.flatMap(h => h.types.map(t => t.expression.getText())) ?? [], omit: n.heritageClauses?.flatMap(h => h.types.map(t => t.getText())) ?? [] };
    if (ts.isFunctionDeclaration(n) && n.name) fns.push({ f, sf, n });
  });
}
const all = (name, seen = new Set()) => { const it = ifaceProps[name]; if (!it || seen.has(name)) return new Set(); seen.add(name); const s = new Set(it.props); for (const e of it.ext) for (const p of all(e, seen)) s.add(p); for (const o of it.omit) { const m = o.match(/Omit<(\w+)/); if (m) for (const p of all(m[1], seen)) s.add(p); } return s; };
for (const { f, sf, n } of fns) {
  const tags = ts.getJSDocTags(n).filter(t => ts.isJSDocParameterTag(t));
  for (const t of tags) {
    const pname = t.name.getText();
    const c = (typeof t.comment === "string" ? t.comment : ts.getTextOfJSDocComment(t.comment)) ?? "";
    const names = [...c.matchAll(/`([A-Za-z_$][\w$]*)`/g)].map(m => m[1]);
    if (!names.length) continue;
    const p = n.parameters.find(q => q.name.getText() === pname); if (!p?.type) continue;
    const tn = p.type.getText().match(/^(?:Omit<)?(\w+)/)?.[1]; if (!tn || !ifaceProps[tn]) continue;
    const props = all(tn);
    const bad = names.filter(x => !props.has(x));
    if (bad.length) console.log(`${path.relative(process.cwd(), f)}:${sf.getLineAndCharacterOfPosition(n.getStart()).line + 1} ${n.name.text} @param ${pname} (${tn}): ${bad.join(", ")}`);
  }
}
