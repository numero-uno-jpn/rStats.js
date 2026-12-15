/**
 * The lines of a function's implementation that validate its inputs, for the LLM prompt of llm-fill.mjs (A3).
 *
 * Heuristic (syntax only, no type checker):
 * 1. The function's declarations named `symbol` in its source file (a function declaration or a `const` arrow) with
 *    a body.
 * 2. From a body: every `throw` (as `if (<condition>) throw <value>` when its nearest enclosing statement is an `if`
 *    whose branch throws), and every call of a "check helper": a callee whose name starts with check / validate /
 *    assert / require / ensure / reject / expect / stop / match / naNumber / argMatch / need, or contains Check / Valid.
 * 3. Followed into (depth 2): those check helpers (except checkOptions / naNumber(s) / rejectNullOptions, whose
 *    rules the prompt states once), the callees named after the function (emmeans1, tTestFormula), and the delegate of a body that only returns (or is) one call
 *    (`return impl(...)`), found in the same file or through its relative imports. Each followed function's lines are
 *    headed by `// in <name> (<file>)`.
 * Lines are whitespace-collapsed and cut at 240 characters; at most `maxLines` lines in all.
 */
import ts from "@typescript/typescript6";
import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname, relative } from "node:path";

const CHECK = /^(check|validate|assert|require|ensure|reject|expect|stop|match|naNumber|argMatch|need)|Check|Valid/;
// helpers whose lines are the same for every function (the prompt states their rules once)
const COMMON = new Set(["checkOptions", "naNumber", "naNumbers", "rejectNullOptions"]);
const files = new Map();

function parse(path) {
  if (!files.has(path)) {
    const text = readFileSync(path, "utf8");
    files.set(path, ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true));
  }
  return files.get(path);
}

/** Declarations with a body named `name` in a file: function declarations and const arrow/function expressions. */
function declarations(sf, name) {
  const out = [];
  for (const st of sf.statements) {
    if (ts.isFunctionDeclaration(st) && st.name?.text === name && st.body) out.push(st);
    if (ts.isVariableStatement(st)) {
      for (const d of st.declarationList.declarations) {
        if (ts.isIdentifier(d.name) && d.name.text === name && d.initializer && (ts.isArrowFunction(d.initializer) || ts.isFunctionExpression(d.initializer))) out.push(d.initializer);
      }
    }
  }
  return out;
}

/** Where an imported name comes from (relative imports only). */
function importedFrom(sf, name) {
  for (const st of sf.statements) {
    if (!ts.isImportDeclaration(st) || !st.importClause?.namedBindings || !ts.isNamedImports(st.importClause.namedBindings)) continue;
    const spec = st.moduleSpecifier.text;
    if (!spec.startsWith(".")) continue;
    for (const el of st.importClause.namedBindings.elements) {
      if (el.name.text !== name) continue;
      const path = resolve(dirname(sf.fileName), spec.replace(/\.js$/, ".ts"));
      if (existsSync(path)) return { path, name: el.propertyName?.text ?? el.name.text };
    }
  }
  return undefined;
}

const squash = (s) => s.replace(/\s+/g, " ").trim().slice(0, 240);

function linesOf(fn, sf, symbol) {
  const lines = [];
  const follow = new Set();
  const body = fn.body;
  // delegation: a body that only returns one call, or an arrow whose body is a call
  const single = ts.isBlock(body) ? (body.statements.length === 1 && ts.isReturnStatement(body.statements[0]) ? body.statements[0].expression : undefined) : body;
  if (single && ts.isCallExpression(single) && ts.isIdentifier(single.expression)) follow.add(single.expression.text);
  const visit = (node) => {
    if (node !== fn && (ts.isFunctionDeclaration(node) || ts.isFunctionExpression(node) || ts.isArrowFunction(node)) && !ts.isCallExpression(node.parent)) {
      return; // nested function definitions (callbacks passed to calls are kept)
    }
    if (ts.isThrowStatement(node)) {
      let p = node.parent;
      if (ts.isBlock(p) && p.statements.length === 1) p = p.parent;
      if (ts.isIfStatement(p)) lines.push(squash(`if (${p.expression.getText(sf)}) throw ${node.expression.getText(sf)}`));
      else lines.push(squash(`throw ${node.expression.getText(sf)}`));
    } else if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && CHECK.test(node.expression.text)) {
      const st = ts.findAncestor(node, (n) => ts.isExpressionStatement(n) || ts.isVariableStatement(n) || ts.isReturnStatement(n) || ts.isIfStatement(n));
      lines.push(squash(st && !ts.isIfStatement(st) ? st.getText(sf) : node.getText(sf)));
      follow.add(node.expression.text);
    } else if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text.toLowerCase().includes(symbol.toLowerCase())) {
      follow.add(node.expression.text); // a helper named after the function (emmeans1, tTestFormula)
    }
    ts.forEachChild(node, visit);
  };
  ts.forEachChild(body, visit);
  return { lines: [...new Set(lines)], follow };
}

export function validationLines(root, sourcePath, symbol, { maxLines = 150, depth = 2 } = {}) {
  const out = [];
  const seen = new Set();
  const queue = [{ path: resolve(root, sourcePath), name: symbol, level: 0 }];
  while (queue.length > 0 && out.length < maxLines) {
    const { path, name, level } = queue.shift();
    const key = `${path}#${name}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const sf = parse(path);
    const fns = declarations(sf, name);
    if (fns.length === 0) {
      const from = importedFrom(sf, name);
      if (from) queue.unshift({ ...from, level });
      continue;
    }
    const collected = [];
    const follow = new Set();
    for (const fn of fns) {
      const r = linesOf(fn, sf, symbol);
      collected.push(...r.lines);
      r.follow.forEach((f) => follow.add(f));
    }
    if (level > 0 && collected.length > 0) out.push(`// in ${name} (${relative(root, path)})`);
    for (const l of new Set(collected)) if (out.length < maxLines) out.push(l);
    if (level < depth) for (const f of follow) if (f !== name && !COMMON.has(f)) queue.push({ path, name: f, level: level + 1 });
  }
  return out;
}
