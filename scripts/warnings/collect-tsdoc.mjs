import ts from "@typescript/typescript6";
import { appendFileSync, readdirSync, readFileSync } from "node:fs";
import { relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const root = process.cwd();
const auditPath = process.env.RSTATS_WARNING_AUDIT_PATH;
if (!auditPath) throw new Error("RSTATS_WARNING_AUDIT_PATH is required");
const sourceRoot = resolve(root, "src");

function sourceFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return entry.isFile() && path.endsWith(".ts") && !path.endsWith(".d.ts") ? [path] : [];
  }).sort();
}

const modulePaths = [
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
];
const modules = await Promise.all(modulePaths.map((path) => import(pathToFileURL(resolve(root, path)).href)));
const api = Object.assign(Object.create(null), ...modules);
const warningsModule = await import(pathToFileURL(resolve(root, "dist/internal/warnings.js")).href);
warningsModule.setWarningAuditCollector((message, source) => {
  appendFileSync(`${auditPath}.${process.pid}.jsonl`, JSON.stringify({ message, source }) + "\n", "utf8");
});

const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
const supportedLanguages = new Set(["", "ts", "typescript", "js", "javascript"]);
const failures = [];
let exampleCount = 0;
let codeBlockCount = 0;

function commentText(comment) {
  if (typeof comment === "string") return comment;
  if (!Array.isArray(comment)) return "";
  return comment.map((part) => typeof part === "string" ? part : part.text ?? "").join("");
}

// A js block that the docs show without running it (as test/docExamples.test.ts, which runs the ts blocks only) says
// why on its first line: "// (not run: it needs a file)". It is counted as excluded, not run.
const NOT_RUN = /^\s*\/\/ \(not run: [^)]+\)/;
let notRunCount = 0;

function codeBlocks(comment) {
  const clean = comment.replace(/^\s*\* ?/gm, "");
  const supported = [];
  const unsupported = [];
  let notRun = 0;
  const fence = String.fromCharCode(96).repeat(3);
  const pattern = new RegExp(fence + '([A-Za-z0-9_-]*)[^\\S\\r\\n]*[^\\r\\n]*\\r?\\n([\\s\\S]*?)\\r?\\n[ \\t]*' + fence, "g");
  for (const match of clean.matchAll(pattern)) {
    const language = (match[1] ?? "").toLowerCase();
    if ((language === "js" || language === "javascript") && NOT_RUN.test(match[2] ?? "")) notRun++;
    else if (supportedLanguages.has(language)) supported.push(match[2] ?? "");
    else unsupported.push(language || "(unspecified)");
  }
  return { supported, unsupported, notRun };
}

function importsAndBody(code, file) {
  const parsed = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const scope = Object.assign(Object.create(null), api);
  scope.api = api;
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
          const imported = specifier.propertyName?.text ?? specifier.name.text;
          if (!(imported in api)) throw new Error(`example imports "${imported}", which is not in the public API`);
          scope[specifier.name.text] = api[imported];
        }
      }
    }
    removals.push([statement.getFullStart(), statement.end]);
  }
  let body = code;
  for (const [start, end] of removals.reverse()) body = body.slice(0, start) + body.slice(end);
  return { scope, body };
}

async function runExample(code, file, line) {
  const { scope, body } = importsAndBody(code, file);
  const transpiled = ts.transpileModule(body, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None, strict: false, ignoreDeprecations: "6.0" },
    reportDiagnostics: true,
    fileName: file,
  });
  const errors = (transpiled.diagnostics ?? []).filter((d) => d.category === ts.DiagnosticCategory.Error);
  if (errors.length) {
    const message = errors.map((d) => ts.flattenDiagnosticMessageText(d.messageText, "\n")).join("\n");
    throw new Error(`TypeScript example transpilation failed: ${message}`);
  }
  const previousHandler = typeof api.setWarningHandler === "function" ? api.setWarningHandler(null) : null;
  const log = console.log;
  const warn = console.warn;
  console.log = () => {};
  console.warn = () => {};
  try {
    const execute = new AsyncFunction("scope", `with (scope) {\n${transpiled.outputText}\n}`);
    await execute(scope);
  } finally {
    console.log = log;
    console.warn = warn;
    if (typeof api.setWarningHandler === "function") api.setWarningHandler(previousHandler);
  }
}

for (const file of sourceFiles(sourceRoot)) {
  if (relative(sourceRoot, file).split(/[\\/]/).includes("internal")) continue;
  const source = readFileSync(file, "utf8");
  const parsed = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const visit = async (node) => {
    for (const tag of ts.getJSDocTags(node)) {
      if (tag.tagName.text !== "example") continue;
      const blocks = codeBlocks(commentText(tag.comment));
      const line = parsed.getLineAndCharacterOfPosition(tag.pos).line + 1;
      const label = relative(root, file).replaceAll("\\", "/");
      if (blocks.unsupported.length) failures.push({ file: label, line, message: `Unsupported @example fenced language(s): ${blocks.unsupported.join(", ")}`, excerpt: "" });
      notRunCount += blocks.notRun;
      if (!blocks.supported.length) {
        if (!blocks.notRun) failures.push({ file: label, line, message: "@example has no executable TypeScript/JavaScript fenced block", excerpt: commentText(tag.comment).slice(0, 240) });
        continue;
      }
      exampleCount++;
      const code = blocks.supported.join("\n\n");
      codeBlockCount += blocks.supported.length;
      try {
        await runExample(code, file, line);
      } catch (error) {
        failures.push({
          file: relative(root, file).replaceAll("\\", "/"),
          line,
          message: error instanceof Error ? error.message : String(error),
          excerpt: code.slice(0, 240),
        });
      }
    }
    for (const child of node.getChildren(parsed)) await visit(child);
  };
  await visit(parsed);
}

process.stdout.write(`Executed ${exampleCount} TSDoc examples (${codeBlockCount} code blocks); ${notRunCount} js block(s) marked "(not run: ...)" excluded.\n`);
if (exampleCount === 0) failures.push({ file: "src", line: 1, message: "No executable TSDoc examples were found", excerpt: "" });
if (failures.length) {
  process.stderr.write(JSON.stringify(failures, null, 2) + "\n");
  process.exitCode = 1;
}
