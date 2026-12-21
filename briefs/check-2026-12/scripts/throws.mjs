import ts from "/Users/umetaninaoyuki/.npm/_npx/dafcb7cdaad6ed61/node_modules/typescript/lib/typescript.js";
import fs from "fs"; import path from "path";
const root = "/Users/umetaninaoyuki/repos/EMUYN/rStats.js";
const ex = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const seen = new Set();
for (const e of ex) {
  if (e.kind !== "FunctionDeclaration") continue;
  const key = e.file + e.name; if (seen.has(key)) continue; seen.add(key);
  const src = fs.readFileSync(path.join(root, e.file), "utf8");
  const sf = ts.createSourceFile(e.file, src, ts.ScriptTarget.ES2022, true);
  const decls = [];
  sf.forEachChild(function v(n) { if (ts.isFunctionDeclaration(n) && n.name?.text === e.name) decls.push(n); });
  const impl = decls.find(d => d.body); if (!impl) continue;
  const docs = decls.flatMap(d => ts.getJSDocTags(d)).filter(t => t.tagName.text === "throws").map(t => typeof t.comment === "string" ? t.comment : ts.getTextOfJSDocComment(t.comment) ?? "");
  if (!docs.length) continue;
  const docTypes = new Set(docs.join(" ").match(/\b(RangeError|TypeError|SyntaxError|Error)\b/g) ?? []);
  const body = impl.body.getText();
  const bodyTypes = new Set([...body.matchAll(/throw new (\w+)/g)].map(m => m[1]));
  const missing = [...docTypes].filter(t => t !== "Error" && bodyTypes.size && !bodyTypes.has(t));
  const undocumented = [...bodyTypes].filter(t => !docTypes.has(t) && !(t==="Error" && docTypes.size===0));
  if (missing.length || undocumented.length) console.log(`${e.file}:${e.line} ${e.name} doc=[${[...docTypes]}] body=[${[...bodyTypes]}]`);
}
