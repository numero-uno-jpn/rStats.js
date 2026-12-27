import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import ts from "@typescript/typescript6";

const auditPath = process.env.RSTATS_WARNING_AUDIT_PATH;
const root = process.cwd();
const sourceRoot = resolve(root, "src");

const worker = String.raw`
import ts from "@typescript/typescript6";
import { appendFileSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const { code, file, auditPath } = JSON.parse(readFileSync(0, "utf8"));
const modules = await Promise.all([
  "dist/index.js",
  "dist/entries/mixed.js",
  "dist/entries/regression.js",
  "dist/entries/multivariate.js",
  "dist/entries/timeseries.js",
  "dist/entries/smoothing.js",
  "dist/entries/causal.js",
  "dist/entries/plot.js",
  "dist/entries/emmeans.js",
  "dist/entries/io.js",
  "dist/entries/format.js",
  "dist/entries/locales.js",
  "dist/entries/r-code.js",
].map((path) => import(pathToFileURL(resolve(process.cwd(), path)).href)));
const api = Object.assign(Object.create(null), ...modules);
api.api = api;
const warnings = await import(pathToFileURL(resolve(process.cwd(), "dist/internal/warnings.js")).href);
warnings.setWarningAuditCollector((message, source) => {
  appendFileSync(auditPath + "." + process.pid + ".jsonl", JSON.stringify({ message, source }) + "\n", "utf8");
});

const parsed = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
const scope = Object.assign(Object.create(null), api);
const removals = [];
for (const statement of parsed.statements) {
  if (!ts.isImportDeclaration(statement)) continue;
  const clause = statement.importClause;
  if (clause && !clause.isTypeOnly) {
    if (clause.name) scope[clause.name.text] = api.default ?? api;
    const bindings = clause.namedBindings;
    if (bindings && ts.isNamespaceImport(bindings)) {
      scope[bindings.name.text] = api;
    } else if (bindings && ts.isNamedImports(bindings)) {
      for (const specifier of bindings.elements) {
        if (specifier.isTypeOnly) continue;
        const imported = specifier.propertyName?.text ?? specifier.name.text;
        if (!(imported in api)) throw new Error('example imports "' + imported + '", which is not in the public API');
        scope[specifier.name.text] = api[imported];
      }
    }
  }
  removals.push([statement.getFullStart(), statement.end]);
}
let body = code;
for (const [start, end] of removals.reverse()) body = body.slice(0, start) + body.slice(end);
const transpiled = ts.transpileModule(body, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None, strict: false, ignoreDeprecations: "6.0" },
  reportDiagnostics: true,
  fileName: file,
});
const errors = (transpiled.diagnostics ?? []).filter((d) => d.category === ts.DiagnosticCategory.Error);
if (errors.length) {
  throw new Error(errors.map((d) => ts.flattenDiagnosticMessageText(d.messageText, "\n")).join("\n"));
}
const previousHandler = typeof api.setWarningHandler === "function" ? api.setWarningHandler(null) : null;
const log = console.log;
const warn = console.warn;
console.log = () => {};
console.warn = () => {};
try {
  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
  await new AsyncFunction("scope", "with (scope) {\n" + transpiled.outputText + "\n}")(scope);
} finally {
  console.log = log;
  console.warn = warn;
  if (typeof api.setWarningHandler === "function") api.setWarningHandler(previousHandler);
}
`;

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return entry.isFile() && path.endsWith(".ts") && !path.endsWith(".d.ts") ? [path] : [];
  }).sort();
}

function commentText(comment: unknown): string {
  if (typeof comment === "string") return comment;
  if (!Array.isArray(comment)) return "";
  return comment.map((part: unknown) => typeof part === "string" ? part : (part as { text?: string }).text ?? "").join("");
}

/** A ```js block that the docs show without running it (as test/docExamples.test.ts, which runs the ```ts blocks only)
 * must say why on its first line: `// (not run: it needs a file)` */
const NOT_RUN = /^\s*\/\/ \(not run: [^)]+\)/;

function codeBlocks(comment: string): { supported: string[]; unsupported: string[]; notRun: number } {
  const clean = comment.replace(/^\s*\* ?/gm, "");
  const supportedLanguages = new Set(["", "ts", "typescript", "js", "javascript"]);
  const supported: string[] = [];
  const unsupported: string[] = [];
  let notRun = 0;
  const pattern = /```([A-Za-z0-9_-]*)[^\S\r\n]*[^\r\n]*\r?\n([\s\S]*?)\r?\n[ \t]*```/g;
  for (const match of clean.matchAll(pattern)) {
    const language = (match[1] ?? "").toLowerCase();
    if ((language === "js" || language === "javascript") && NOT_RUN.test(match[2] ?? "")) notRun++;
    else if (supportedLanguages.has(language)) supported.push(match[2] ?? "");
    else unsupported.push(language || "(unspecified)");
  }
  return { supported, unsupported, notRun };
}

describe("TSDoc warning coverage (one isolated Node process per example)", () => {
  it.skipIf(auditPath === undefined)("executes every supported @example block and captures its warnings", () => {
    const failures: string[] = [];
    let exampleCount = 0;
    let blockCount = 0;
    for (const file of sourceFiles(sourceRoot)) {
      if (relative(sourceRoot, file).split(/[\\/]/).includes("internal")) continue;
      const source = readFileSync(file, "utf8");
      const parsed = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
      const visit = (node: ts.Node): void => {
        for (const tag of ts.getJSDocTags(node)) {
          if (tag.tagName.text !== "example") continue;
          const code = codeBlocks(commentText(tag.comment));
          const line = parsed.getLineAndCharacterOfPosition(tag.pos).line + 1;
          const label = `${relative(root, file).replaceAll("\\", "/")}:${line}`;
          if (code.unsupported.length > 0) {
            failures.push(`${label}: unsupported fenced language(s): ${code.unsupported.join(", ")}`);
          }
          if (code.supported.length === 0) {
            if (code.notRun === 0) failures.push(`${label}: @example has no executable TypeScript/JavaScript fenced block`);
            continue;
          }
          exampleCount++;
          blockCount += code.supported.length;
          for (let blockIndex = 0; blockIndex < code.supported.length; blockIndex++) {
            const result = spawnSync(process.execPath, ["--input-type=module", "-e", worker], {
              cwd: root,
              env: process.env,
              input: JSON.stringify({
                code: code.supported[blockIndex],
                file,
                auditPath,
              }),
              encoding: "utf8",
              maxBuffer: 8 * 1024 * 1024,
              timeout: 60_000,
            });
            if (result.error || result.status !== 0) {
              failures.push(`${label} example ${blockIndex + 1}: ${result.error?.message ?? (result.stderr || result.stdout || `exit ${result.status}`)}`);
            }
          }
        }
        for (const child of node.getChildren(parsed)) visit(child);
      };
      visit(parsed);
    }
    expect(exampleCount).toBeGreaterThan(0);
    expect(blockCount).toBeGreaterThanOrEqual(exampleCount);
    expect(failures).toEqual([]);
  }, 600_000);
});
