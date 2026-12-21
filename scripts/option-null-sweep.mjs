// A mechanical sweep for options given as null that silently become their defaults (1.44.3): the pattern the
// reviews found again and again (T4, U2, V6, W5, X5, Y4, GLM). With the TypeScript checker it lists every
// `<options>.key ?? default` (and `const { key = default } = <options>`) where the option's declared type has no null
// (a type with null gives null a meaning of its own, such as "solve for this" in the power functions) and the function
// does not already deal with null for that key (rejectNullOptions, naOptions, naNumber, `=== null`).
// Kinds: "logical" (boolean), "choice" (string literals or string), "number". Numbers of an exported function's options
// are mostly normalised by scripts/na-normalize.mjs (naOptions); those not covered are listed too.
//
//   node scripts/option-null-sweep.mjs            the summary; the list in briefs/debug/null-sweep.json
//   node scripts/option-null-sweep.mjs --verbose  every site
import { writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
// (the repository's TypeScript 7 has no compiler API in JavaScript: a TypeScript 5 given by RSTATS_TS5, a folder with
// node_modules/typescript of version 5)
import { createRequire } from "node:module";
const ts = createRequire(join(process.env.RSTATS_TS5 ?? "", "x.js"))("typescript");

const ROOT = resolve(import.meta.dirname, "..");
const cfg = ts.getParsedCommandLineOfConfigFile(join(ROOT, "tsconfig.json"), {}, { ...ts.sys, onUnRecoverableConfigFileDiagnostic: () => {} });
const program = ts.createProgram({ rootNames: cfg.fileNames.filter((f) => f.includes("/src/")), options: cfg.options });
const checker = program.getTypeChecker();
const OPTION_OBJECT = /^(options|opts|o|control|ctrl|args|opt)$/;

function kindOf(type) {
  // the declared type of the property, without undefined
  const parts = type.isUnion() ? type.types : [type];
  if (parts.some((t) => t.flags & ts.TypeFlags.Null)) return null; // null has a meaning of its own
  const rest = parts.filter((t) => !(t.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Void)));
  if (rest.length === 0) return null;
  if (rest.every((t) => t.flags & ts.TypeFlags.BooleanLike)) return "logical";
  if (rest.every((t) => t.flags & ts.TypeFlags.StringLike)) return "choice";
  if (rest.every((t) => t.flags & ts.TypeFlags.NumberLike)) return "number";
  return null; // arrays, objects, functions, mixed: not swept
}
const enclosingFunction = (n) => { let p = n.parent; while (p && !ts.isFunctionLike(p)) p = p.parent; return p; };
function handled(fn, key, objText) {
  if (!fn?.body) return false;
  const body = fn.body.getText();
  const q = `["']${key}["']`;
  return new RegExp(`rejectNullOptions\\([^)]*${q}`).test(body) || new RegExp(`naOptions\\([^)]*${q}`).test(body) ||
    new RegExp(`${objText.replace(/[.$]/g, "\\$&")}\\.${key}\\s*===?\\s*null`).test(body) || new RegExp(`naNumber\\(\\s*${objText.replace(/[.$]/g, "\\$&")}\\.${key}\\b`).test(body);
}
const sites = [];
for (const sf of program.getSourceFiles()) {
  if (!sf.fileName.includes("/src/") || sf.isDeclarationFile) continue;
  const file = relative(ROOT, sf.fileName);
  const visit = (n) => {
    // options.key ?? default
    if (ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken && ts.isPropertyAccessExpression(n.left)) {
      const obj = n.left.expression.getText(sf), key = n.left.name.text;
      const last = obj.split(".").pop();
      if (OPTION_OBJECT.test(last)) {
        const sym = checker.getSymbolAtLocation(n.left.name);
        const decl = sym?.valueDeclaration ?? sym?.declarations?.[0];
        const kind = decl ? kindOf(checker.getTypeOfSymbolAtLocation(sym, decl)) : null;
        const fn = enclosingFunction(n);
        if (kind && !handled(fn, key, obj)) sites.push({ file, line: sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1, form: "??", obj, key, kind, text: n.getText(sf).slice(0, 100) });
      }
    }
    // const { key = default } = options
    if (ts.isVariableDeclaration(n) && n.initializer && ts.isObjectBindingPattern(n.name)) {
      const obj = n.initializer.getText(sf);
      if (OPTION_OBJECT.test(obj.split(".").pop())) {
        for (const el of n.name.elements) {
          if (!el.initializer) continue;
          const key = (el.propertyName ?? el.name).getText(sf);
          const t = checker.getTypeAtLocation(n.initializer);
          const prop = t.getProperty(key);
          const kind = prop ? kindOf(checker.getTypeOfSymbolAtLocation(prop, n)) : null;
          if (kind && !handled(enclosingFunction(n), key, obj)) sites.push({ file, line: sf.getLineAndCharacterOfPosition(el.getStart(sf)).line + 1, form: "destructure", obj, key, kind, text: el.getText(sf).slice(0, 100) });
        }
      }
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
}
writeFileSync(join(ROOT, "briefs/debug/null-sweep.json"), JSON.stringify({ $comment: "scripts/option-null-sweep.mjs: options whose null silently becomes the default", count: sites.length, sites }, null, 1) + "\n");
const by = (f) => Object.entries(sites.reduce((a, s) => ((a[f(s)] = (a[f(s)] ?? 0) + 1), a), {})).sort((a, b) => b[1] - a[1]);
console.log(`${sites.length} sites`);
console.log("by kind:", by((s) => s.kind).map(([k, v]) => `${k} ${v}`).join(", "));
console.log("by form:", by((s) => s.form).map(([k, v]) => `${k} ${v}`).join(", "));
console.log("by area:", by((s) => s.file.split("/")[1]).map(([k, v]) => `${k} ${v}`).join(", "));
if (process.argv.includes("--verbose")) for (const s of sites) console.log(`${s.file}:${s.line} [${s.kind}] ${s.text}`);
