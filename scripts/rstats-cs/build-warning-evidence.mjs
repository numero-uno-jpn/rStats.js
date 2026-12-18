#!/usr/bin/env node
/**
 * rStats-CS: the evidence of which public function emits which warning (1.47.0 W5), for the contracts'
 * errors.warnings (scaffold.mjs reads it).
 *
 *   node scripts/rstats-cs/build-warning-evidence.mjs [--capture <runtime-capture.jsonl> [--capture-src-tree <hash>]]
 *        [--check] [--why <function>]
 *
 * Output: spec/rstats-cs/warning-evidence.json (committed). Two kinds of evidence, both mapped to the IDs of the
 * warning catalogue (src/format/warningCatalog.ts: its English templates and its patterns, read from the source, not
 * run):
 * - static: the TypeScript program. The warning sites are the string literals, template literals and concatenations
 *   in src/ whose text is a catalogue template (a template literal's substitutions standing for the template's
 *   {placeholders}) or matches a catalogue pattern. The call graph joins the top-level declarations of src/ (an edge
 *   for every identifier in a value position that resolves to another top-level declaration, nested functions and
 *   methods counted with the declaration that holds them). A public function may emit the warnings of the sites its
 *   implementation reaches. It reaches no warning at all (`noWarnings`) when nothing it reaches refers to the warning
 *   machinery of src/internal/warnings.ts, names a `warnings` or `warning` value, or holds a catalogue site. The
 *   audited inventory of 1.47.0 A (experiments/w147/a/*-classification.json and the supplement: file, function and
 *   target IDs) adds the sites the text matching cannot see.
 * - runtime: the capture of `npm run warning:audit` (the full Vitest run and the TSDoc examples; one JSON line
 *   { message, source } per distinct pair, source = the public function that reported it). Each message is mapped to
 *   its catalogue ID(s) (a pattern that wraps another warning gives both); a message the catalogue does not know is
 *   kept as its shape (quoted parts as …, numbers as #). Without --capture the runtime part of the previous evidence
 *   file is kept, so that the static part can be rebuilt quickly.
 * --check writes nothing and exits 1 when the file would change.
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve, relative } from "node:path";
import { execFileSync } from "node:child_process";
import { loadPublicProgram, root } from "./lib/ts-program.mjs";

const argv = process.argv.slice(2);
const CHECK = argv.includes("--check");
const capturePath = argv.includes("--capture") ? argv[argv.indexOf("--capture") + 1] : null;
const outPath = resolve(root, "spec/rstats-cs/warning-evidence.json");
const started = Date.now();

const { ts, program, checker, exportedFunctions } = loadPublicProgram();
const rel = (fileName) => relative(root, fileName).split("\\").join("/");
const sourceFiles = program.getSourceFiles().filter((file) => rel(file.fileName).startsWith("src/") && !file.isDeclarationFile);

// ---------------------------------------------------------------------------------------------------------------
// The catalogue: templates (id -> English text with {placeholders}) and patterns (id, RegExp, placeholder kinds).

const catalogFile = sourceFiles.find((file) => rel(file.fileName) === "src/format/warningCatalog.ts");
if (!catalogFile) throw new Error("src/format/warningCatalog.ts is not in the program");
const templates = new Map();
const patterns = [];
const unwrap = (node) => {
  let out = node;
  while (out && (ts.isAsExpression(out) || ts.isSatisfiesExpression?.(out) || ts.isParenthesizedExpression(out))) out = out.expression;
  return out;
};
const propertyText = (object, name) => object.properties.find((property) =>
  ts.isPropertyAssignment(property) && (property.name.text ?? property.name.getText(catalogFile)) === name)?.initializer;
for (const statement of catalogFile.statements) {
  if (!ts.isVariableStatement(statement)) continue;
  for (const declaration of statement.declarationList.declarations) {
    const name = declaration.name.getText(catalogFile);
    const initializer = unwrap(declaration.initializer);
    if (name === "warningTemplates" && initializer && ts.isObjectLiteralExpression(initializer)) {
      for (const property of initializer.properties) {
        if (!ts.isPropertyAssignment(property)) continue;
        const value = unwrap(property.initializer);
        if (value && (ts.isStringLiteral(value) || ts.isNoSubstitutionTemplateLiteral(value))) templates.set(property.name.text, value.text);
      }
    }
    if (name === "warningPatterns" && initializer && ts.isArrayLiteralExpression(initializer)) {
      for (const element of initializer.elements) {
        if (!ts.isObjectLiteralExpression(element)) continue;
        const id = propertyText(element, "id");
        const expression = propertyText(element, "expression");
        const placeholders = propertyText(element, "placeholders");
        if (!id || !expression || !ts.isRegularExpressionLiteral(expression)) continue;
        const literal = expression.text;
        const slash = literal.lastIndexOf("/");
        const kinds = placeholders && ts.isArrayLiteralExpression(placeholders)
          ? placeholders.elements.map((item) => (ts.isObjectLiteralExpression(item) ? propertyText(item, "kind")?.text : undefined))
          : [];
        patterns.push({ id: id.text, regex: new RegExp(literal.slice(1, slash), literal.slice(slash + 1)), kinds });
      }
    }
  }
}
if (templates.size === 0 || patterns.length === 0) throw new Error("the warning catalogue could not be read");
const idByTemplate = new Map([...templates].map(([id, text]) => [text, id]));
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Each template with placeholders as a regular expression (a template without a pattern still matches its texts). */
const templateRegexes = [...templates].filter(([, text]) => /\{[A-Za-z][A-Za-z0-9]*\}/.test(text)).map(([id, text]) => ({
  id,
  regex: new RegExp("^" + text.split(/\{[A-Za-z][A-Za-z0-9]*\}/).map(escapeRegex).join("([\\s\\S]+?)") + "$"),
  fixed: text.replace(/\{[A-Za-z][A-Za-z0-9]*\}/g, "").length,
}));

/** The catalogue IDs of a complete warning text: exact, else one pattern (and the warning it wraps), else templates. */
function messageIds(message, depth = 0) {
  if (depth > 3) return [];
  const exact = idByTemplate.get(message);
  if (exact) return [exact];
  const byPattern = patterns.filter((pattern) => pattern.regex.test(message));
  if (byPattern.length === 1) {
    const [pattern] = byPattern;
    const match = pattern.regex.exec(message);
    const wraps = pattern.kinds.some((kind) => kind === "warning");
    const inner = pattern.kinds.flatMap((kind, index) => (kind === "warning" && match[index + 1] ? messageIds(match[index + 1], depth + 1) : []));
    // a pattern that wraps another warning ("{variable}: {message}") names one only with a catalogued inner warning,
    // as translateWarning translates it only then
    if (wraps && inner.length === 0) return [];
    return [pattern.id, ...inner];
  }
  const byTemplate = templateRegexes.filter((item) => item.regex.test(message));
  if (byTemplate.length === 0) return [];
  const best = Math.max(...byTemplate.map((item) => item.fixed));
  return byTemplate.filter((item) => item.fixed === best).map((item) => item.id);
}

/** The shape of an uncatalogued message: quoted parts as …, numbers as # (as experiments/w147/a/audit-untranslated). */
const shapeOf = (message) => message
  .replace(/‘[^’]*’|'[^']*'|"[^"]*"/g, (quoted) => quoted[0] + "…" + quoted.at(-1))
  .replace(/[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?/g, "#");

// ---------------------------------------------------------------------------------------------------------------
// Static: the top-level declarations of src/, their warning sites and markers, and the call graph.

/** The top-level statement that holds a node (its file's direct child). */
function topLevel(node) {
  let current = node;
  while (current.parent && !ts.isSourceFile(current.parent)) current = current.parent;
  return current.parent ? current : null;
}
const nodeKey = (statement) => {
  const file = rel(statement.getSourceFile().fileName);
  return `${file}:${statement.getStart()}`;
};
const isTypeOnly = (statement) => ts.isInterfaceDeclaration(statement) || ts.isTypeAliasDeclaration(statement) ||
  ts.isImportDeclaration(statement) || (ts.isExportDeclaration(statement));
const WARNING_SOURCE = "src/internal/warnings.ts";
const SAMPLES = ["1", "x", "1.5", "a b"];

/**
 * The texts a string expression can have, each as parts (a literal string, or null for any text), or null when it
 * is not a string expression. A substitution `cond ? "a" : "b"` (a singular and a plural) gives both texts.
 */
function stringAlternatives(node, limit = 32) {
  const expression = unwrap(node);
  if (!expression) return null;
  if (ts.isStringLiteral(expression) || ts.isNoSubstitutionTemplateLiteral(expression)) return [[expression.text]];
  const join = (lists) => lists.reduce((acc, list) => acc.flatMap((head) => list.map((tail) => [...head, ...tail])).slice(0, limit), [[]]);
  const piece = (child) => {
    const inner = unwrap(child);
    if (inner && ts.isConditionalExpression(inner)) {
      const branches = [stringAlternatives(inner.whenTrue, limit), stringAlternatives(inner.whenFalse, limit)];
      if (branches.every(Boolean)) return [...branches[0], ...branches[1]].slice(0, limit);
    }
    return stringAlternatives(child, limit) ?? [[null]];
  };
  if (ts.isTemplateExpression(expression)) {
    const lists = [[[expression.head.text]]];
    for (const span of expression.templateSpans) lists.push(piece(span.expression), [[span.literal.text]]);
    return join(lists);
  }
  if (ts.isBinaryExpression(expression) && expression.operatorToken.kind === ts.SyntaxKind.PlusToken) {
    const left = stringAlternatives(expression.left, limit);
    const right = stringAlternatives(expression.right, limit);
    if (!left && !right) return null;
    return join([left ?? [[null]], right ?? [[null]]]);
  }
  return null;
}
/** Whether a string expression is (part of) an error's message: a throw, an Error constructed, a check helper. */
function inErrorContext(node) {
  for (let current = node.parent; current && !ts.isBlock(current) && !ts.isSourceFile(current); current = current.parent) {
    if (ts.isThrowStatement(current)) return true;
    if ((ts.isNewExpression(current) || ts.isCallExpression(current)) && /Error$/.test(current.expression.getText())) return true;
    if (ts.isCallExpression(current) && /^(?:check|fail|stop|assert)\w*$/.test(current.expression.getText())) return true;
    if (ts.isFunctionLike(current)) return false;
  }
  return false;
}

/** The catalogue IDs a string expression can produce (its literal parts fixed, the others any text). */
function siteIds(parts) {
  if (parts.every((part) => part !== null)) return messageIds(parts.join(""));
  const literal = parts.filter((part) => part !== null).join("");
  if (literal.trim().length < 8) return []; // too little fixed text to name a warning
  const placeholderText = parts.map((part) => (part === null ? "{x}" : part)).join("");
  const normalized = (text) => text.replace(/\{[A-Za-z][A-Za-z0-9]*\}/g, "{x}");
  const ids = [...templates].filter(([, text]) => /\{/.test(text) && normalized(text) === placeholderText).map(([id]) => id);
  if (ids.length > 0) return ids;
  for (const sample of SAMPLES) {
    const found = messageIds(parts.map((part) => (part === null ? sample : part)).join(""));
    if (found.length > 0) return found;
  }
  return [];
}

// The catalogue and its translations hold every template as text: they are not warning sites (translateWarning
// reaches them without emitting anything).
const CATALOGUE_FILES = (file) => file === "src/format/warningCatalog.ts" || file.startsWith("src/format/warnings/");
const nodes = new Map(); // key -> { statement, edges: Set(key), ids: Set, marker: bool }
for (const file of sourceFiles) {
  if (CATALOGUE_FILES(rel(file.fileName))) continue;
  for (const statement of file.statements) {
    if (isTypeOnly(statement)) continue;
    nodes.set(nodeKey(statement), { statement, edges: new Set(), ids: new Set(), marker: false, reasons: new Set() });
  }
}
const declarationKey = new Map(); // declaration node -> top-level key (memo)
function keyOfDeclaration(declaration) {
  if (declarationKey.has(declaration)) return declarationKey.get(declaration);
  let key = null;
  const file = declaration.getSourceFile();
  if (rel(file.fileName).startsWith("src/") && !file.isDeclarationFile) {
    const statement = topLevel(declaration);
    if (statement && !isTypeOnly(statement)) key = nodeKey(statement);
  }
  declarationKey.set(declaration, key);
  return key;
}
const WARNING_NAMES = new Set(["warnings", "warning"]);
/**
 * Whether a reference to src/internal/warnings.ts is warning machinery: `unreported` (it silences) is not, nor is
 * `reported(source, result)` on a result whose type has no `warnings` (it reports that list, none then).
 */
function warningUse(identifier, symbol) {
  const name = symbol.getName();
  if (name === "unreported") return false;
  if (name !== "reported") return true;
  const call = identifier.parent;
  if (!call || !ts.isCallExpression(call) || call.expression !== identifier || call.arguments.length < 2) return true;
  const type = checker.getTypeAtLocation(call.arguments[1]);
  const members = (type.flags & ts.TypeFlags.Union) !== 0 ? type.types : [type];
  return members.some((member) => checker.getPropertyOfType(checker.getApparentType(member), "warnings") !== undefined);
}
for (const [key, node] of nodes) {
  // the machinery itself only passes on the lists it is given: its own references are not warnings
  const inWarningSource = rel(node.statement.getSourceFile().fileName) === WARNING_SOURCE;
  const visit = (child) => {
    if (ts.isTypeNode(child) || ts.isInterfaceDeclaration(child) || ts.isTypeAliasDeclaration(child)) return;
    if (ts.isStringLiteral(child) || ts.isNoSubstitutionTemplateLiteral(child) || ts.isTemplateExpression(child) ||
        (ts.isBinaryExpression(child) && child.operatorToken.kind === ts.SyntaxKind.PlusToken)) {
      const parent = child.parent;
      const inner = parent && ts.isBinaryExpression(parent) && parent.operatorToken.kind === ts.SyntaxKind.PlusToken;
      if (!inner && !ts.isImportDeclaration(parent) && !ts.isExportDeclaration(parent)) {
        const alternatives = inErrorContext(child) ? null : stringAlternatives(child);
        for (const parts of alternatives ?? []) {
          // adjacent literal parts joined (a branch's text next to the template's)
          const merged = parts.reduce((out, part) => {
            if (part !== null && typeof out.at(-1) === "string") out[out.length - 1] += part; else out.push(part);
            return out;
          }, []);
          for (const id of siteIds(merged)) { node.ids.add(id); node.marker = true; node.reasons.add(`site ${id}`); }
        }
      }
    }
    if (ts.isIdentifier(child) || ts.isPrivateIdentifier(child)) {
      // (`warnings: []`, an always empty list, is no warning machinery)
      const emptyList = ts.isPropertyAssignment(child.parent) && child.parent.name === child &&
        ts.isArrayLiteralExpression(unwrap(child.parent.initializer)) && unwrap(child.parent.initializer).elements.length === 0;
      if (WARNING_NAMES.has(child.text) && !emptyList && !inWarningSource) { node.marker = true; node.reasons.add(`name ${child.text}`); }
      let symbol = checker.getSymbolAtLocation(child);
      if (symbol && (symbol.flags & ts.SymbolFlags.Alias) !== 0) {
        try { symbol = checker.getAliasedSymbol(symbol); } catch {}
      }
      for (const declaration of symbol?.declarations ?? []) {
        const file = rel(declaration.getSourceFile().fileName);
        if (file === WARNING_SOURCE && !inWarningSource && warningUse(child, symbol)) {
          node.marker = true;
          node.reasons.add(`uses ${symbol.getName()}`);
        }
        const target = keyOfDeclaration(declaration);
        if (target && target !== key) node.edges.add(target);
      }
    }
    ts.forEachChild(child, visit);
  };
  visit(node.statement);
}

// The audited inventory of warning sites (1.47.0 A: experiments/w147/warnings-inventory.json, classified with target
// IDs in experiments/w147/a/): sites the text matching above cannot see (a warning built from parts, a constant
// passed on). Each record is placed by its file and the function that holds it (the top-level declaration of that
// name, or the one with a nested function of that name; else the declaration at its line).
const INVENTORY = ["experiments/w147/a/warning-source-classification.json", "experiments/w147/a/warning-catalog-supplement.json"];
const INVENTORY_KINDS = new Set(["catalogued-literal", "typed-template", "constant-warning-reference", "concatenated-source-fragment",
  "variable-held-fixed-warning", "dynamic-warning-reference"]);
const inventoryUsed = [];
{
  const byFile = new Map();
  for (const [key, node] of nodes) {
    const file = rel(node.statement.getSourceFile().fileName);
    const names = new Set();
    const collect = (child) => {
      if ((ts.isFunctionDeclaration(child) || ts.isClassDeclaration(child) || ts.isMethodDeclaration(child)) && child.name) names.add(child.name.getText());
      if (ts.isVariableDeclaration(child) && ts.isIdentifier(child.name)) names.add(child.name.text);
      ts.forEachChild(child, collect);
    };
    collect(node.statement);
    const file_ = node.statement.getSourceFile();
    const lines = [file_.getLineAndCharacterOfPosition(node.statement.getStart()).line + 1, file_.getLineAndCharacterOfPosition(node.statement.end).line + 1];
    byFile.set(file, [...(byFile.get(file) ?? []), { key, names, lines, own: node.statement.name?.getText?.() }]);
  }
  for (const path of INVENTORY) {
    if (!existsSync(resolve(root, path))) continue;
    inventoryUsed.push(path);
    for (const record of JSON.parse(readFileSync(resolve(root, path), "utf8")).records ?? []) {
      if (!INVENTORY_KINDS.has(record.classification) || !(record.targetWarningIds?.length > 0)) continue;
      const candidates = byFile.get(record.file) ?? [];
      const target = candidates.find((item) => item.own === record.function) ??
        candidates.find((item) => item.names.has(record.function)) ??
        candidates.find((item) => item.lines[0] <= record.line && record.line <= item.lines[1]);
      if (!target) continue;
      const node = nodes.get(target.key);
      for (const id of record.targetWarningIds) {
        if (!templates.has(id)) continue;
        node.ids.add(id);
        node.marker = true;
        node.reasons.add(`inventory ${id}`);
      }
    }
  }
}

/** The keys a public function's implementation reaches (its own declaration included). */
function closure(start) {
  const seen = new Set(start);
  const queue = [...start];
  while (queue.length > 0) {
    const key = queue.pop();
    for (const next of nodes.get(key)?.edges ?? []) if (!seen.has(next)) { seen.add(next); queue.push(next); }
  }
  return seen;
}

// ---------------------------------------------------------------------------------------------------------------
// Runtime: the capture (or the previous evidence's runtime part).

const previous = existsSync(outPath) ? JSON.parse(readFileSync(outPath, "utf8")) : null;
let runtime = { capture: null, bySource: {} };
if (capturePath) {
  const lines = readFileSync(resolve(capturePath), "utf8").split(/\r?\n/).filter(Boolean).map((line) => JSON.parse(line));
  const bySource = {};
  for (const { message, source } of lines) {
    const entry = (bySource[source] ??= { ids: new Set(), uncatalogued: new Set() });
    const ids = messageIds(message);
    if (ids.length > 0) for (const id of ids) entry.ids.add(id);
    else entry.uncatalogued.add(shapeOf(message));
  }
  // the src/ the capture is taken to describe: the git tree of src/ at HEAD (--capture-src-tree <hash> when the capture
  // was taken from another checkout)
  let srcTree = argv.includes("--capture-src-tree") ? argv[argv.indexOf("--capture-src-tree") + 1] : null;
  try { srcTree ??= execFileSync("git", ["-C", root, "rev-parse", "--short=12", "HEAD:src"], { encoding: "utf8" }).trim(); } catch {}
  runtime = {
    capture: { pairs: lines.length, sources: Object.keys(bySource).length, srcTree },
    bySource: Object.fromEntries(Object.entries(bySource).sort(([a], [b]) => a.localeCompare(b)).map(([source, entry]) => [source, {
      ids: [...entry.ids].sort(),
      ...(entry.uncatalogued.size > 0 ? { uncatalogued: [...entry.uncatalogued].sort() } : {}),
    }])),
  };
} else if (previous?.runtime) {
  runtime = previous.runtime;
}

// ---------------------------------------------------------------------------------------------------------------
// Per public function.

const functions = {};
const staticMisses = [];
const counts = { functions: 0, noWarnings: 0, withIds: 0, unknown: 0 };
for (const [name, { symbol }] of [...exportedFunctions].sort(([a], [b]) => a.localeCompare(b))) {
  const declarations = symbol.declarations ?? [];
  const isFunction = declarations.some((item) => ts.isFunctionDeclaration(item) || ts.isVariableDeclaration(item));
  if (!isFunction || checker.getTypeOfSymbolAtLocation(symbol, symbol.valueDeclaration ?? declarations[0]).getCallSignatures().length === 0) continue;
  const start = [...new Set(declarations.map(keyOfDeclaration).filter(Boolean))];
  const reached = closure(start);
  const staticIds = new Set();
  let marker = false;
  for (const key of reached) {
    const node = nodes.get(key);
    if (!node) continue;
    for (const id of node.ids) staticIds.add(id);
    if (node.marker) marker = true;
  }
  const observed = runtime.bySource[name];
  const entry = {
    static: [...staticIds].sort(),
    runtime: observed?.ids ?? [],
    ...(observed?.uncatalogued ? { uncatalogued: observed.uncatalogued } : {}),
    noWarnings: !marker && staticIds.size === 0 && !observed,
  };
  if (!marker && staticIds.size === 0 && observed) staticMisses.push(name); // the static marker missed a warning
  functions[name] = entry;
  counts.functions += 1;
  if (entry.noWarnings) counts.noWarnings += 1;
  else if (entry.static.length + entry.runtime.length + (entry.uncatalogued?.length ?? 0) > 0) counts.withIds += 1;
  else counts.unknown += 1;
}
// --why <name>: the reached declarations that hold warning machinery, and why (to review an "unknown" function)
if (argv.includes("--why")) {
  const name = argv[argv.indexOf("--why") + 1];
  const { symbol } = exportedFunctions.get(name);
  for (const key of closure([...new Set((symbol.declarations ?? []).map(keyOfDeclaration).filter(Boolean))])) {
    const node = nodes.get(key);
    if (node?.marker) console.log(`${key} ${node.statement.name?.getText?.() ?? ts.SyntaxKind[node.statement.kind]}: ${[...node.reasons].join(", ")}`);
  }
}
const unknownSources = Object.keys(runtime.bySource).filter((source) => !Object.hasOwn(functions, source)).sort();

const evidence = {
  $comment: "Generated by scripts/rstats-cs/build-warning-evidence.mjs; read by scripts/rstats-cs/scaffold.mjs (errors.warnings). static: the catalogue IDs whose sites the implementation reaches in the call graph of src/ (may emit); runtime: the IDs (and the shapes of uncatalogued messages) the warning audit captured with this function as the source; noWarnings: the implementation reaches no warning machinery at all.",
  inventory: inventoryUsed,
  catalogue: Object.fromEntries([...templates].sort(([a], [b]) => a.localeCompare(b))),
  runtime,
  ...(unknownSources.length > 0 ? { runtimeSourcesNotPublic: unknownSources } : {}),
  functions,
};
const text = JSON.stringify(evidence, null, 2) + "\n";
const changed = !existsSync(outPath) || readFileSync(outPath, "utf8") !== text;
if (!CHECK && changed) writeFileSync(outPath, text);
console.log(`rStats-CS warning evidence: ${templates.size} catalogue templates, ${patterns.length} patterns; ${counts.functions} public functions: ${counts.withIds} with warnings, ${counts.noWarnings} with none (no warning machinery reached), ${counts.unknown} unknown; runtime capture ${runtime.capture ? `${runtime.capture.pairs} pairs from ${runtime.capture.sources} sources` : "none"}${unknownSources.length ? `, ${unknownSources.length} source(s) not a public function` : ""} (${Date.now() - started} ms)${CHECK && changed ? "; would change" : ""}`);
if (CHECK && changed) process.exitCode = 1;
if (staticMisses.length > 0) {
  console.error(`static evidence found no warning machinery in ${staticMisses.length} function(s) the runtime capture saw warn: ${staticMisses.join(", ")}`);
}
