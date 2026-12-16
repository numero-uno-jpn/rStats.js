#!/usr/bin/env node
/**
 * rStats-CS A3: fill the pending judgement fields of function contracts with an LLM (OpenRouter).
 *
 *   node scripts/rstats-cs/llm-fill.mjs --model <id> (--functions a,b | --sample <file>) [--out-dir <dir>]
 *        [--dry-run [--print]] [--reapply] [--concurrency 4] [--budget 2] [--ledger <file>] [--controls a,b]
 *
 * One prompt per function. The material is only this repository's own text: the TSDoc (summary, argument and option
 * descriptions, @throws, @example), the TypeScript types, the Japanese translations of docs/ja/api, and the lines of
 * the implementation that validate inputs (lib/validation-lines.mjs). Clean room: the system prompt forbids using or
 * recalling the source code of R or any R package.
 *
 * The model writes (only fields still pending; human, llm and verified values are never overwritten):
 * - interface.controls, one per argument and option field (the `options` container itself excluded): `label` (en) and
 *   `localized.ja.label`, the descriptions of choice values (`choices[].help`, `choices[].localized.ja.help`). The
 *   control's `help` (TSDoc) and `localized.ja.help` (docs/ja/api, matched by the English text) and the `widget`
 *   (generated/ui-api-metadata.json, else from the type) are mechanical. A list the model wrote before gains only the
 *   controls it lacks (an option added since), appended with the next `order`; its other entries are left as they are.
 * - option `conditional`: "always" or an applicability expression (lib/expressions.mjs validateApplicability).
 * - argument / option `constraints`: from a value constraint {min, minInclusive, max, maxInclusive, integer, allowed}
 *   (an empty list means "no constraint stated").
 * - semantics.details, errors.conditions (each with a trigger call, `trigger.arguments`).
 * With --controls (control paths such as options.levels), only those controls are asked for and written (their
 * pending applicability and constraints, and their labels where a model-written list lacks them); details, errors and a
 * pending list are left for a run without it.
 * Every value it writes gets provenance `llm` and the object gets `llmModel`. The raw answers, with their usage, go to
 * <out-dir>/answers/<name>.json; with --out-dir the contracts are written into <out-dir>/functions/... (copies), else
 * into spec/rstats-cs/functions.
 *
 * Answer schema (strict JSON): see ANSWER in SYSTEM below. Answers that fail validation item by item lose the item
 * (reported in answers/<name>.json `rejected`), never the whole function.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from "node:fs";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { validationLines } from "./lib/validation-lines.mjs";
import { validateApplicability, ALWAYS } from "./lib/expressions.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const SPEC = join(ROOT, "spec/rstats-cs");
const argv = process.argv.slice(2);
const flag = (name, dflt) => { const i = argv.indexOf(`--${name}`); return i < 0 ? dflt : argv[i + 1]; };
const has = (name) => argv.includes(`--${name}`);

// ---------------------------------------------------------------------------------------------------------------
// The system prompt (identical for every call, so providers can cache it).

export const SYSTEM = `You write parts of rStats-CS, a language-neutral machine-readable specification of the public functions of
rStats.js (an MIT-licensed TypeScript statistics library whose results match R). For ONE function you get its TSDoc
text, TypeScript types, Japanese translations of its documentation, and the lines of its implementation that check
inputs. You answer with strict JSON only.

Clean room (mandatory): your only material is the rStats.js text given in the message. Do not use, quote or recall
the source code of R or of any R package (GPL); do not reproduce R documentation. Where the material does not
settle something, say less rather than guess.

Common rules of every rStats.js function (do not repeat them as error conditions unless the function adds to them):
- an unknown option name throws RangeError "unknown option 'x' for f (known: ...)";
- an option given as null (R's NA) throws unless documented as nullable; an option given as NaN throws likewise;
- undefined means the default.

ANSWER (JSON object; omit a key whose task is not requested in "Tasks"):
{
  "controls": [ {
    "path": "the control path exactly as listed (an argument id, or options.<field>, options.<field>.<sub>)",
    "label": { "en": "short UI label, 1-5 words, sentence case", "ja": "短い日本語のラベル" },
    "applies": "always" | "<applicability expression>",      // only for option fields marked [applies]
    "constraint": null | { "min": number|null, "minInclusive": bool, "max": number|null, "maxInclusive": bool,
                          "integer": bool, "allowed": [values]|null },   // only for controls marked [constraint]
    "testValue": <a valid, non-default JSON value of this option>,      // only for option fields marked [applies]
    "choices": [ { "value": "<one listed choice>", "en": "what it does, <= 12 words", "ja": "日本語の短い説明" } ]
                                                                          // only for controls marked [choices]
  } ],
  "details": [ "1-5 sentences on behaviour not already in the summary: conventions, defaults, edge cases" ],
  "errors": [ { "when": "condition in plain English", "message": "a fragment of the thrown message (from the code)",
                "kind": "RangeError" | "TypeError" | "Error", "call": [ <positional arguments as JSON> ] } ]
}

Applicability expression: when an option is meaningful. Grammar: identifiers, string/number/true/false/null literals,
== != < <= > >=, and, or, not, parentheses; no dots, no function calls. Identifiers: overload (compared with an
overload id, only when the ids are plain words such as formula; ids such as sig-02 cannot be written), fitClass (the name of the rStats.js function that produced the fitted-model argument, e.g. fitClass == "clm"),
and the ids of the function's arguments and option fields (e.g. method == "exact", paired == true). Use "always"
when the option applies in every call (the usual case). Do not invent conditions the text does not state.

Constraint: only bounds, integrality and allowed sets that the descriptions or the validation lines state; null when
none is stated. For a vector, the constraint is on each element. Do not restate the TypeScript type.

Error conditions: those the validation lines or the TSDoc state (at most 8, the most important first). Each "call" must
be a concrete call of THIS function that triggers exactly that condition, as a JSON array of the positional
arguments. Encodings: {"$num":"NaN"|"Infinity"|"-Infinity"} for non-finite numbers, {"$undefined":true} for a
skipped position, {"$call":"lm","args":["y ~ x", {"y":[1,2,3,4],"x":[1,3,2,5]}]} for the result of another public
rStats.js function (e.g. a fitted model). Keep data small but valid apart from the condition.

Labels: concise, as on a statistics GUI (e.g. "Confidence level" / "信頼水準"). Japanese in natural Japanese technical
terms, no trailing 。; keep code identifiers in Latin letters. Never leave placeholders.`;

// ---------------------------------------------------------------------------------------------------------------
// Material.

const norm = (s) => String(s ?? "").replace(/\{@link\s+([^}\s]+)\s*\}/g, "{@link $1}").replace(/\s+/g, " ").trim();
let jaMap;
function japanese() {
  if (jaMap) return jaMap;
  jaMap = new Map();
  const dir = join(ROOT, "docs/ja/api");
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".json"))) {
    for (const v of Object.values(JSON.parse(readFileSync(join(dir, f), "utf8")))) {
      if (v?.en && v?.ja && !jaMap.has(norm(v.en))) jaMap.set(norm(v.en), v.ja);
    }
  }
  return jaMap;
}
export const ja = (en) => (en ? japanese().get(norm(en)) : undefined);

let widgetMap;
function widgets() {
  if (widgetMap) return widgetMap;
  widgetMap = new Map();
  const p = join(SPEC, "generated/ui-api-metadata.json");
  if (existsSync(p)) {
    for (const f of JSON.parse(readFileSync(p, "utf8")).functions) {
      for (const o of f.overloads ?? []) for (const c of o.controls ?? []) if (!widgetMap.has(`${f.name}|${c.path}`)) widgetMap.set(`${f.name}|${c.path}`, c.widget);
    }
  }
  return widgetMap;
}
const widgetOf = (fn, path, node) => widgets().get(`${fn}|${path}`) ??
  (/^boolean( \| undefined)?$/.test(node.tsType ?? "") ? "checkbox" : choicesOf(node) ? "select" : /^number( \| undefined)?$/.test(node.tsType ?? "") ? "number-input" : "union-input");

/** The finite choice values of a node: acceptedValues, else the string literals of a type made only of literals. */
export function choicesOf(node) {
  if (Array.isArray(node.acceptedValues) && node.acceptedValues.length > 0) return node.acceptedValues;
  const t = (node.tsType ?? "").replace(/\| undefined/g, "").trim();
  const parts = t.split("|").map((s) => s.trim()).filter(Boolean);
  if (parts.length >= 2 && parts.every((p) => /^"[^"]*"$/.test(p))) return parts.map((p) => p.slice(1, -1));
  return undefined;
}

/** Every control of a spec: { path, node (first occurrence), kind: "argument" | "option", overloads }. */
export function controlsOf(spec) {
  const out = new Map();
  const add = (path, node, kind, ov) => {
    if (!out.has(path)) out.set(path, { path, node, kind, nodes: [], overloads: [] });
    const c = out.get(path);
    c.nodes.push(node);
    if (!c.overloads.includes(ov)) c.overloads.push(ov);
  };
  const walk = (options, prefix, ov) => {
    for (const o of options ?? []) {
      add(`${prefix}.${o.id}`, o, "option", ov);
      walk(o.options, `${prefix}.${o.id}`, ov);
    }
  };
  for (const ov of spec.contract.overloads) {
    // an argument that takes either data or the options (zTest's y, rma's viOrOptions) lists the options too; its
    // controls would repeat those of the last options-bearing argument, so only that one is expanded
    const withOptions = (ov.arguments ?? []).filter((a) => Array.isArray(a.options) && a.options.length > 0);
    const expanded = withOptions.at(-1);
    for (const a of ov.arguments ?? []) {
      if (a === expanded) walk(a.options, a.id, ov.id);
      else add(a.id, a, "argument", ov.id);
    }
  }
  return [...out.values()];
}

const pendingOf = (node, field) => (node.pending ?? []).includes(field);

/**
 * The paths of controls without an entry in an interface.controls list that the model wrote (an option added to the
 * function since, such as 1.46.0's levels): they are labelled like a pending list's controls and appended, the entries
 * already there left as they are. A pending list is written whole instead; a hand-written list is never extended.
 */
export function missingControls(spec, controls) {
  const list = spec.interface?.controls;
  if (!spec.interface || pendingOf(spec.interface, "controls") || !Array.isArray(list) || spec.interface.provenance?.controls !== "llm") return new Set();
  const have = new Set(list.map((c) => c.argument));
  return new Set(controls.filter((c) => !have.has(c.path)).map((c) => c.path));
}

let producerMap;
/**
 * Public functions that return a named type (the last `): Type` of an overload signature), for the hint of how to
 * build an argument of that type in a trigger call: { Type: [{ name, signature, example }] }.
 */
function producers() {
  if (producerMap) return producerMap;
  producerMap = new Map();
  for (const e of JSON.parse(readFileSync(join(SPEC, "catalog.json"), "utf8")).catalog) {
    const s = JSON.parse(readFileSync(join(SPEC, e.spec), "utf8"));
    for (const ov of s.contract.overloads) {
      const m = /\):\s*([A-Z][A-Za-z0-9]*)\s*$/.exec(ov.tsSignature ?? "");
      if (!m) continue;
      const list = producerMap.get(m[1]) ?? [];
      if (!list.some((p) => p.name === e.name)) list.push({ name: e.name, signature: `${e.name}${ov.tsSignature}`, example: s.documentation?.tsdoc?.examples?.[0] });
      producerMap.set(m[1], list);
    }
  }
  return producerMap;
}
const SKIP_TYPES = new Set(["Record", "Readonly", "ReadonlyArray", "Array", "Partial", "Map", "Set", "Date"]);

/** Hints for the argument types made by other public functions (signature and first example of up to 2 each). */
function producerHints(spec, controls) {
  const types = new Set();
  for (const c of controls) {
    if (c.kind !== "argument") continue;
    for (const t of (c.node.tsType ?? "").match(/\b[A-Z][A-Za-z0-9]*\b/g) ?? []) if (!SKIP_TYPES.has(t) && !/Options$/.test(t)) types.add(t);
  }
  const out = [];
  for (const t of types) {
    for (const p of (producers().get(t) ?? []).filter((p) => p.name !== spec.function.name).slice(0, 2)) {
      out.push(`  ${t} from ${p.signature}`);
      if (p.example) out.push(`    e.g. ${p.example.replace(/```(ts)?/g, "").trim().replace(/\n/g, "\n    ").slice(0, 600)}`);
    }
  }
  return out.slice(0, 30);
}

export function buildPrompt(spec, scope) {
  const name = spec.function.name;
  const impl = spec.implementations.typescript;
  const controls = controlsOf(spec);
  const wantControls = !scope && pendingOf(spec.interface, "controls");
  const missing = missingControls(spec, controls);
  const inScope = (c) => !scope || scope.has(c.path);
  const tasks = [];
  const lines = [`Function: ${name} (area ${spec.function.area})`, `Summary: ${norm(spec.semantics.summary)}`];
  const jaSummary = ja(spec.semantics.summary);
  if (jaSummary) lines.push(`Japanese summary: ${norm(jaSummary)}`);
  lines.push("", "Overloads:");
  for (const ov of spec.contract.overloads) lines.push(`  ${ov.id}: ${name}${ov.tsSignature ?? ""}${ov.description ? ` — ${norm(ov.description)}` : ""}`);
  lines.push("", "Controls (path | type | required | default | marks | description | Japanese description):");
  let marked = 0;
  for (const c of controls) {
    const n = c.node;
    const marks = [];
    const label = inScope(c) && (wantControls || missing.has(c.path));
    if (label) marks.push("label");
    if (inScope(c) && c.kind === "option" && c.nodes.some((x) => pendingOf(x, "conditional"))) marks.push("applies");
    if (inScope(c) && c.nodes.some((x) => pendingOf(x, "constraints"))) marks.push("constraint");
    const choices = choicesOf(n);
    if (label && choices) marks.push(`choices: ${choices.map((v) => JSON.stringify(v)).join(", ")}`);
    if (marks.length > 0) marked += 1;
    const def = n.default !== undefined ? JSON.stringify(n.default) : n.defaultExpression ? norm(n.defaultExpression) : "-";
    lines.push(`- ${c.path} | ${n.tsType ?? n.type} | ${n.required ? "required" : "optional"} | ${def} | [${marks.join("] [")}] | ${norm(n.description) || "-"} | ${norm(ja(n.description)) || "-"}`);
  }
  if (marked > 0) tasks.push("controls: one entry per control with marks, filling exactly the marked items");
  if (!scope && pendingOf(spec.semantics, "details")) tasks.push("details");
  if (!scope && pendingOf(spec.errors, "conditions")) tasks.push("errors");
  const tsdoc = spec.documentation?.tsdoc ?? {};
  if (tsdoc.throws?.length) lines.push("", "@throws:", ...tsdoc.throws.map((t) => `  ${norm(t)}`));
  if (tsdoc.returns?.length) lines.push("", `@returns: ${norm(tsdoc.returns.join(" "))}`);
  if (tsdoc.examples?.length) lines.push("", "Examples:", ...tsdoc.examples.slice(0, 3).map((e) => e.replace(/```(ts)?/g, "").trim()));
  const hints = producerHints(spec, controls);
  if (hints.length) lines.push("", "Argument types made by other public functions (for $call in trigger calls):", ...hints);
  let vlines = [];
  try { vlines = validationLines(ROOT, impl.source, impl.symbol); } catch (e) { vlines = [`(could not read: ${e.message})`]; }
  lines.push("", `Validation lines (from ${impl.source}):`, ...(vlines.length ? vlines : ["(none found)"]));
  lines.push("", `Tasks: ${tasks.join("; ") || "(nothing pending)"}`);
  return { user: lines.join("\n"), tasks, controls };
}

// ---------------------------------------------------------------------------------------------------------------
// Answer → contract.

const decodeCheck = (v) => {
  if (Array.isArray(v)) return v.every(decodeCheck);
  if (v && typeof v === "object") {
    if ("$call" in v) return typeof v.$call === "string" && Array.isArray(v.args) && v.args.every(decodeCheck);
    return Object.values(v).every(decodeCheck);
  }
  return true;
};
const hasJapanese = (s) => /[぀-ヿ㐀-鿿]/.test(s);

function constraintItems(c, path, choices, tsType) {
  if (c === null) return [];
  const items = [];
  const num = (x) => typeof x === "number" && Number.isFinite(x);
  const parts = [], words = [];
  if (num(c.min)) { parts.push(`value ${c.minInclusive === false ? ">" : ">="} ${c.min}`); words.push(`${c.minInclusive === false ? ">" : ">="} ${c.min}`); }
  if (num(c.max)) { parts.push(`value ${c.maxInclusive === false ? "<" : "<="} ${c.max}`); words.push(`${c.maxInclusive === false ? "<" : "<="} ${c.max}`); }
  if (parts.length) items.push({ kind: "range", expression: parts.join(" and "), message: `${path} must be ${words.join(" and ")}` });
  if (c.integer === true) items.push({ kind: "domain", expression: "isInteger(value)", message: `${path} must be an integer` });
  // an allowed set that only restates the type (its literal choices, or true/false of a boolean) is dropped
  const restated = Array.isArray(c.allowed) && ((choices && c.allowed.length === choices.length && c.allowed.every((v) => choices.includes(v)))
    || (/^boolean( \| undefined)?$/.test(tsType ?? "") && c.allowed.every((v) => typeof v === "boolean")));
  if (!restated && Array.isArray(c.allowed) && c.allowed.length > 0 && c.allowed.every((v) => ["string", "number", "boolean"].includes(typeof v))) {
    items.push({ kind: "enum", expression: c.allowed.map((v) => `value == ${JSON.stringify(v)}`).join(" or "), message: `${path} must be one of ${c.allowed.map((v) => JSON.stringify(v)).join(", ")}` });
  }
  return items;
}

/** Mark a field as written by the model; provenance and pending stay the last keys (as scaffold.mjs writes them). */
const settle = (node, field, model) => {
  const provenance = Object.fromEntries(Object.entries({ ...(node.provenance ?? {}), [field]: "llm" }).sort());
  const pending = (node.pending ?? []).filter((p) => p !== field);
  delete node.provenance;
  delete node.pending;
  node.llmModel = model;
  node.provenance = provenance;
  if (pending.length > 0) node.pending = pending;
};

/** Write a validated answer into a spec (in place). Returns { written, rejected }. */
export function applyAnswer(spec, answer, model, scope) {
  const rejected = [];
  const written = { labels: 0, applies: 0, constraints: 0, choices: 0, details: 0, errors: 0 };
  const controls = controlsOf(spec);
  const byPath = new Map(controls.map((c) => [c.path, c]));
  const names = [...new Set(controls.flatMap((c) => c.nodes.map((n) => n.id)))];
  const overloadIds = spec.contract.overloads.map((o) => o.id);
  const answered = new Map();
  for (const item of Array.isArray(answer.controls) ? answer.controls : []) {
    if (!item || typeof item.path !== "string" || !byPath.has(item.path)) { rejected.push({ item: item?.path, why: "unknown path" }); continue; }
    if (scope && !scope.has(item.path)) { rejected.push({ item: item.path, why: "outside --controls" }); continue; }
    answered.set(item.path, item);
  }
  // interface.controls: all controls (help mechanical), labels and choice descriptions from the answer; of a list the
  // model wrote before, only the controls it lacks (appended after the others)
  const missing = new Set([...missingControls(spec, controls)].filter((p) => !scope || scope.has(p)));
  const whole = !scope && pendingOf(spec.interface, "controls");
  if (whole || missing.size > 0) {
    const list = whole ? [] : spec.interface.controls;
    let next = whole ? 0 : Math.max(0, ...list.map((c) => c.order ?? 0));
    controls.forEach((c) => {
      if (!whole && !missing.has(c.path)) return;
      const a = answered.get(c.path);
      const ctl = { argument: c.path, widget: widgetOf(spec.function.name, c.path, c.node), order: ++next };
      const prov = { argument: "scaffold", order: "scaffold", widget: "scaffold" };
      const loc = {};
      if (a?.label && typeof a.label.en === "string" && a.label.en.trim() && typeof a.label.ja === "string" && a.label.ja.trim()) {
        ctl.label = a.label.en.trim();
        loc.label = a.label.ja.trim();
        prov.label = "llm";
        written.labels += 1;
      } else rejected.push({ item: c.path, why: "label missing or not both languages" });
      if (c.node.description) { ctl.help = c.node.description; prov.help = "tsdoc"; }
      const jh = ja(c.node.description);
      if (jh) loc.help = jh;
      if (Object.keys(loc).length) { ctl.localized = { ja: loc }; prov.localized = loc.label ? "llm" : "tsdoc"; }
      const values = choicesOf(c.node);
      if (values && Array.isArray(a?.choices)) {
        const choices = [];
        for (const v of values) {
          const d = a.choices.find((x) => x?.value === v);
          if (!d || typeof d.en !== "string" || typeof d.ja !== "string") continue;
          choices.push({ value: v, help: d.en.trim(), localized: { ja: { help: d.ja.trim() } }, provenance: { help: "llm", localized: "llm" } });
        }
        if (choices.length) { ctl.choices = choices; prov.choices = "llm"; written.choices += choices.length; }
      }
      ctl.provenance = Object.fromEntries(Object.entries(prov).sort());
      if (prov.label === "llm" || prov.choices === "llm") ctl.llmModel = model;
      list.push(ctl);
    });
    if (whole) {
      spec.interface.controls = list;
      settle(spec.interface, "controls", model);
    }
  }
  for (const c of controls) {
    const a = answered.get(c.path);
    if (!a) continue;
    if (c.kind === "option" && c.nodes.some((n) => pendingOf(n, "conditional"))) {
      if (typeof a.applies === "string") {
        try {
          validateApplicability(a.applies.trim(), names, overloadIds);
          for (const n of c.nodes) if (pendingOf(n, "conditional")) { n.conditional = a.applies.trim(); settle(n, "conditional", model); }
          if (a.testValue !== undefined) c.testValue = a.testValue;
          written.applies += 1;
        } catch (e) { rejected.push({ item: c.path, why: `applies: ${e.message}`, value: a.applies }); }
      } else rejected.push({ item: c.path, why: "applies missing" });
    }
    if (c.nodes.some((n) => pendingOf(n, "constraints")) && "constraint" in a) {
      const k = a.constraint;
      if (k === null || (typeof k === "object" && !Array.isArray(k))) {
        const items = constraintItems(k, c.path, choicesOf(c.node), c.node.tsType).map((x) => ({ ...x, provenance: { expression: "llm", kind: "llm", message: "llm" }, llmModel: model }));
        for (const n of c.nodes) if (pendingOf(n, "constraints")) { n.constraints = items; settle(n, "constraints", model); }
        written.constraints += items.length;
      } else rejected.push({ item: c.path, why: "constraint not an object or null" });
    }
  }
  if (!scope && pendingOf(spec.semantics, "details") && Array.isArray(answer.details)) {
    const d = answer.details.filter((s) => typeof s === "string" && s.trim()).map((s) => s.trim());
    if (d.length) { spec.semantics.details = d; settle(spec.semantics, "details", model); written.details = d.length; }
  }
  if (!scope && pendingOf(spec.errors, "conditions") && Array.isArray(answer.errors)) {
    const list = [];
    for (const e of answer.errors) {
      if (!e || typeof e.when !== "string" || typeof e.message !== "string" || !Array.isArray(e.call) || !decodeCheck(e.call)) {
        rejected.push({ item: "error", why: "malformed error condition", value: JSON.stringify(e).slice(0, 200) });
        continue;
      }
      const kind = ["Error", "TypeError", "RangeError", "SyntaxError"].includes(e.kind) ? e.kind : "Error";
      list.push({ when: e.when.trim(), message: e.message.trim(), kind, trigger: { arguments: e.call },
        provenance: { kind: "llm", message: "llm", trigger: "llm", when: "llm" }, llmModel: model });
    }
    spec.errors.conditions = list;
    settle(spec.errors, "conditions", model);
    written.errors = list.length;
  }
  // the test values of the applicability claims (for verify-claims.mjs), kept beside the contract, not in it
  const testValues = Object.fromEntries(controls.filter((c) => c.testValue !== undefined).map((c) => [c.path, c.testValue]));
  return { written, rejected, testValues, japaneseOk: [...answered.values()].every((a) => !a.label?.ja || hasJapanese(a.label.ja)) };
}

// ---------------------------------------------------------------------------------------------------------------
// Run.

// the answer file of a catalogue entry: named after its spec path, since anova/Anova and icc/ICC would be one file on a
// case-insensitive file system (macOS)
const answerFile = (e) => `${e.spec.replace(/^functions\//, "").replace(/\.json$/, "").replaceAll("/", "__")}.json`;

async function main() {
  const model = flag("model");
  const catalog = JSON.parse(readFileSync(join(SPEC, "catalog.json"), "utf8")).catalog;
  let names = flag("functions")?.split(",").map((s) => s.trim()).filter(Boolean);
  if (flag("sample")) names = JSON.parse(readFileSync(flag("sample"), "utf8")).functions.map((f) => (typeof f === "string" ? f : f.name));
  if (!names?.length) throw new Error("give --functions a,b or --sample <file>");
  const entries = names.map((n) => catalog.find((e) => e.name === n) ?? (() => { throw new Error(`unknown function ${n}`); })());
  const outDir = flag("out-dir") ? resolve(flag("out-dir")) : undefined;
  const dry = has("dry-run");
  const scope = flag("controls") ? new Set(flag("controls").split(",").map((s) => s.trim()).filter(Boolean)) : undefined;
  if (has("reapply")) {
    // write the saved answers (<out-dir>/answers) again into fresh copies of the contracts, without calls
    if (!outDir) throw new Error("--reapply needs --out-dir");
    for (const e of entries) {
      const recPath = join(outDir, "answers", answerFile(e));
      if (!existsSync(recPath)) continue;
      const rec = JSON.parse(readFileSync(recPath, "utf8"));
      if (!rec.ok) continue;
      const spec = JSON.parse(readFileSync(join(SPEC, e.spec), "utf8"));
      Object.assign(rec, applyAnswer(spec, rec.answer, rec.model, scope));
      writeFileSync(join(outDir, e.spec), `${JSON.stringify(spec, null, 2)}\n`);
      writeFileSync(recPath, `${JSON.stringify(rec, null, 1)}\n`);
      console.log(`${e.name}: reapplied`);
    }
    return;
  }
  if (dry) {
    let total = 0;
    for (const e of entries) {
      const spec = JSON.parse(readFileSync(join(SPEC, e.spec), "utf8"));
      const { user, tasks } = buildPrompt(spec, scope);
      total += user.length;
      console.log(`${e.name}: ${user.length} chars (~${Math.round(user.length / 3.5)} tokens), tasks: ${tasks.length}`);
      if (has("print")) console.log(user);
    }
    console.log(`system prompt ${SYSTEM.length} chars; user prompts ${total} chars in all`);
    return;
  }
  const { chatJson, MODELS } = await import("./lib/openrouter.mjs");
  if (!MODELS.includes(model)) throw new Error(`--model must be one of ${MODELS.join(", ")}`);
  const base = outDir ?? join(SPEC, "generated/llm-fill");
  mkdirSync(join(base, "answers"), { recursive: true });
  const ledger = resolve(flag("ledger") ?? join(base, "ledger.jsonl"));
  const log = join(base, "calls.log");
  const budget = Number(flag("budget", "2"));
  const concurrency = Number(flag("concurrency", "4"));
  const started = Date.now();
  const queue = [...entries];
  const summary = [];
  const worker = async () => {
    for (let e = queue.shift(); e; e = queue.shift()) {
      const srcPath = join(outDir && existsSync(join(outDir, e.spec)) ? outDir : SPEC, e.spec);
      const spec = JSON.parse(readFileSync(srcPath, "utf8"));
      const { user } = buildPrompt(spec, scope);
      const t0 = Date.now();
      const rec = { name: e.name, spec: e.spec, model, promptChars: user.length };
      try {
        const r = await chatJson({ model, system: SYSTEM, user, ledger, budget, tag: `${model} ${e.name}`, log });
        const applied = applyAnswer(spec, r.json, model, scope);
        Object.assign(rec, { ok: true, finish: r.finish, attempts: r.attempts, usage: r.usage, cost: r.cost, ms: Date.now() - t0, ...applied, answer: r.json });
        const dest = join(outDir ?? SPEC, e.spec);
        mkdirSync(dirname(dest), { recursive: true });
        writeFileSync(dest, `${JSON.stringify(spec, null, 2)}\n`);
      } catch (err) {
        Object.assign(rec, { ok: false, error: err.message, unparsable: err.unparsable === true, ms: Date.now() - t0 });
      }
      writeFileSync(join(base, "answers", answerFile(e)), `${JSON.stringify(rec, null, 1)}\n`);
      summary.push({ name: e.name, ok: rec.ok, finish: rec.finish, cost: rec.cost, ms: rec.ms, written: rec.written, rejected: rec.rejected?.length, error: rec.error });
      console.log(`${e.name}: ${rec.ok ? `ok (${rec.finish}, $${(rec.cost ?? 0).toFixed(5)}, ${rec.ms} ms)` : `FAILED ${rec.error}`}`);
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, entries.length) }, worker));
  writeFileSync(join(base, "fill-summary.json"), `${JSON.stringify({ model, functions: summary.length, wallMs: Date.now() - started, cost: summary.reduce((a, s) => a + (s.cost ?? 0), 0), items: summary.sort((a, b) => a.name.localeCompare(b.name)) }, null, 1)}\n`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(String(e?.message ?? e)); process.exit(1); });
}
export { ALWAYS };
