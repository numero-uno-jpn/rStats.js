// Writes demo/examples-display.json: for each example of demo/examples.json, the code as a user would write it (the
// statements up to the result) and the expression of the values compared with R, both derived from its `js` (which
// stays the one source of the comparison) by parsing it:
//   (() => { S; return X; })()     -> code S,                      values X
//   (r => X)(A)                    -> code `const r = A;`,         values X
//   (S0, E)                        -> code `S0;` and that of E,   values those of E
//   f(...).p                       -> code `const r = f(...);`,    values `r.p`
//   E (anything else)              -> code `E;`,                   values null (the expression itself)
// A code that ends by declaring its result (`const r = ...;`) ends with `r;` too: running it then shows the result.
// An example may give its own { code, values } as `show` (when its comparison values are contrived, as format's).
// An example of a sample dataset (`data`, an id of datasets/catalog.json) is evaluated with its columns as `d`: its code
// starts with the line that loads them from the published file, and its entry has the R code with R's reading too (`r`).
// test/demo.test.ts checks that this file is up to date and that code + values give the same numbers as js.
//
//   node scripts/demo-display.mjs           (writes the file)
//   node scripts/demo-display.mjs --check   (exits 1 when the file is not up to date)
import { readFileSync, writeFileSync } from "node:fs";
import * as babel from "prettier/plugins/babel";
import { jsLoadLine, rLoadLine } from "../demo/datasetSource.js";
import { datasetFile } from "./demo-examples.mjs";

// (the parser is Prettier's Babel, a dependency of the repository already; its nodes are ESTree's with start and end)
const root = new URL("../", import.meta.url);
const examples = JSON.parse(readFileSync(new URL("demo/examples.json", root), "utf8")).examples;

/** { code: string[] (statements), values: string | null } of an expression */
function split(e, src) {
  const text = (n) => src.slice(n.start, n.end);
  // (S0, E): the left parts run first (setSeed), the last is the example
  if (e.type === "SequenceExpression") {
    const last = split(e.expressions[e.expressions.length - 1], src);
    return { code: [...e.expressions.slice(0, -1).map((x) => `${text(x)};`), ...last.code], values: last.values };
  }
  if (e.type === "CallExpression" && (e.callee.type === "ArrowFunctionExpression" || e.callee.type === "FunctionExpression")) {
    const f = e.callee;
    // (() => { S; return X; })()
    if (f.params.length === 0 && e.arguments.length === 0 && f.body.type === "BlockStatement") {
      const stmts = f.body.body;
      const last = stmts[stmts.length - 1];
      if (last?.type === "ReturnStatement" && last.argument) return { code: stmts.slice(0, -1).map(text), values: text(last.argument) };
    }
    // (r => X)(A)
    if (f.params.length === 1 && f.params[0].type === "Identifier" && e.arguments.length === 1 && f.body.type !== "BlockStatement") {
      return { code: [`const ${f.params[0].name} = ${text(e.arguments[0])};`], values: text(f.body) };
    }
  }
  // f(...).p -> const r = f(...); and r.p
  if (e.type === "MemberExpression" && !e.computed && e.object.type === "CallExpression" && e.object.callee.type === "Identifier") {
    return { code: [`const r = ${text(e.object)};`], values: `r.${e.property.name}` };
  }
  return { code: [`${text(e)};`], values: null };
}

const out = {};
for (const ex of examples) {
  if (ex.show) {
    out[ex.id] = { code: ex.show.code, values: ex.show.values ?? null };
    continue;
  }
  const src = `(${ex.js})`;
  const stmt = (await babel.parsers.babel.parse(src, {})).program.body[0];
  const { code, values } = stmt?.type === "ExpressionStatement" ? split(stmt.expression, src) : { code: [`${ex.js};`], values: null };
  // a code that ends with `const r = ...;` ends with `r;` too, so that running it shows the result (its last value)
  const decl = /^(?:const|let)\s+([A-Za-z_$][\w$]*)\s*=/.exec(code[code.length - 1] ?? "");
  if (decl && values !== null) code.push(`${decl[1]};`);
  if (ex.data) {
    const file = datasetFile(ex.data);
    out[ex.id] = { code: [jsLoadLine(ex.data, file), ...code].join("\n"), values, r: `${rLoadLine(ex.data, file)}\n${ex.r}` };
  } else out[ex.id] = { code: code.join("\n"), values };
}
const text = `${JSON.stringify(out, null, 1)}\n`;
const path = new URL("demo/examples-display.json", root);
if (process.argv.includes("--check")) {
  let old = "";
  try {
    old = readFileSync(path, "utf8");
  } catch {
    // no file yet
  }
  if (old !== text) {
    console.error("demo/examples-display.json is not up to date: node scripts/demo-display.mjs");
    process.exit(1);
  }
} else {
  writeFileSync(path, text);
  const kinds = Object.values(out).reduce((a, d) => ((a[d.values === null ? "plain" : "split"] += 1), a), { split: 0, plain: 0 });
  console.log(`demo/examples-display.json: ${examples.length} examples (${kinds.split} split into code and values, ${kinds.plain} plain)`);
}
