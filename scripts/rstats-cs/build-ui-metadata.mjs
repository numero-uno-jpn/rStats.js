#!/usr/bin/env node
/**
 * Build a deterministic, UI-oriented view of the TypeScript API inventory.
 * This does not infer statistical meaning; it adds structural widget suggestions
 * and carries existing hand-authored interface controls as hints.
 */
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { resolve, dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { ALWAYS, PREDICATES, evaluate, parseExpression } from "./lib/expressions.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const readJson = async (path) => JSON.parse(await readFile(resolve(root, path), "utf8"));
const inventory = await readJson("spec/rstats-cs/generated/public-api-inventory.json");
const catalog = await readJson("spec/rstats-cs/catalog.json");
const uiPresets = await readJson("spec/rstats-cs/ui-presets.json");
const presetByAlias = uiPresets.typeAliases ?? {};

const contracts = await Promise.all(catalog.catalog.map(async (entry) => {
  const spec = await readJson("spec/rstats-cs/" + entry.spec);
  const implementation = spec.implementations?.typescript;
  return {
    id: entry.id,
    name: spec.function?.name ?? entry.name,
    source: implementation?.source ?? null,
    symbol: implementation?.symbol ?? null,
    status: entry.status ?? "draft",
    overloads: spec.contract?.overloads ?? [],
    errors: spec.errors ?? {},
    controls: spec.interface?.controls ?? [],
  };
}));
const contractByImplementation = new Map();
for (const contract of contracts) {
  if (!contract.source || !contract.symbol) continue;
  const key = contract.source + "#" + contract.symbol;
  const matches = contractByImplementation.get(key) ?? [];
  matches.push(contract);
  contractByImplementation.set(key, matches);
}

const ANALYSIS_AREAS = new Set([
  "tests", "distributions", "timeseries", "regression", "descriptive",
  "multivariate", "smoothing", "mixed", "causal", "emmeans",
]);
const SUPPORT_AREAS = new Set(["io", "plot"]);
const ADAPTER_REQUIRED_WIDGETS = new Set([
  "data-frame-picker",
  "matrix-picker",
  "vector-or-matrix-picker",
  "record-input",
  "model-result-picker",
]);
const BUILTIN_WIDGETS = new Set([
  "group",
  "non-input",
  "checkbox",
  "number-input",
  "integer-input",
  "text-input",
  "select",
  "numeric-vector-input",
  "vector-or-matrix-input",
  "array-input",
  "tuple-input",
  "object-editor",
  "advanced-object",
  "union-input",
  "composite-input",
  "formula-editor",
  "formula-input",
]);
function requiresApplicationAdapter(widget) {
  return ADAPTER_REQUIRED_WIDGETS.has(widget) || !BUILTIN_WIDGETS.has(widget);
}
const DEVELOPER_AREAS = new Set(["linalg", "numerics", "special", "format", "locales", "r-code"]);
function classifyUiRole(areas) {
  if (areas.some((area) => ANALYSIS_AREAS.has(area))) return "analysis";
  if (areas.some((area) => SUPPORT_AREAS.has(area))) return "support";
  if (areas.some((area) => DEVELOPER_AREAS.has(area))) return "developer";
  return "unclassified";
}

const UI_ROLES = new Set(["analysis", "support", "developer", "unclassified"]);
const functionRoleOverrides = uiPresets.functionRoles ?? {};
const controlExclusions = uiPresets.controlExclusions ?? {};

function isColumnRecordValue(value) {
  if (!value) return false;
  if (value.kind === "array") return true;
  return value.kind === "union" && value.variants?.length > 0 &&
    value.variants.every((variant) => variant.kind === "array");
}
function unionPresetWidget(shape) {
  if (shape.kind !== "union" || !Array.isArray(shape.variants)) return null;
  const concrete = shape.variants.filter((variant) =>
    !["null", "undefined", "void"].includes(variant.kind));
  if (concrete.length === 0) return null;

  // TypeScript may flatten a named alias whose definition is itself a union
  // (for example Sample = readonly number[] | Float64Array) into its members.
  // In that case the constituent uiType shapes no longer carry alias names,
  // while the top-level type text still preserves the public declaration
  // (for example MatrixInput | Sample). Recover only complete, known alias
  // unions; never infer a widget from a partial match.
  const textParts = typeof shape.text === "string"
    ? shape.text.split("|").map((part) => part.trim().replace(/^\\((.*)\\)$/u, "$1"))
    : [];
  const textAliases = textParts.filter((part) =>
    Object.hasOwn(presetByAlias, part) && typeof presetByAlias[part]?.widget === "string");
  const textIsFullyPreset = textParts.length > 0 && textParts.every((part) =>
    Object.hasOwn(presetByAlias, part) || ["null", "undefined", "void"].includes(part));

  const variantWidgets = concrete.map((variant) =>
    variant.alias ? presetByAlias[variant.alias]?.widget : null);
  const widgets = variantWidgets.every((widget) => typeof widget === "string")
    ? variantWidgets
    : textIsFullyPreset && textAliases.length > 0
      ? textAliases.map((alias) => presetByAlias[alias].widget)
      : null;
  if (!widgets || widgets.some((widget) => typeof widget !== "string")) return null;
  const unique = [...new Set(widgets)];
  if (unique.length === 1) return unique[0];
  if (unique.length === 2 && unique.includes("matrix-picker") &&
      unique.includes("numeric-vector-input")) return "vector-or-matrix-picker";
  return null;
}
/**
 * The object type of an options argument: an object, an intersection of objects as one object (`ExponentialParams &
 * DensityOptions`), or the object of a union of it and strings (pAdjust's options or method name). Otherwise the shape.
 */
function optionsObjectShape(shape) {
  if (shape?.kind === "intersection") {
    const members = (shape.members ?? []).map(optionsObjectShape);
    if (members.length === 0 || !members.every((member) => member.kind === "object" && Array.isArray(member.properties))) return shape;
    const properties = new Map();
    for (const property of members.flatMap((member) => member.properties)) {
      const known = properties.get(property.name);
      properties.set(property.name, known ? { ...known, optional: known.optional && property.optional } : property);
    }
    const { members: _members, ...rest } = shape;
    return { ...rest, kind: "object", properties: [...properties.values()] };
  }
  if (shape?.kind === "union") {
    const concrete = (shape.variants ?? []).filter((variant) => !["null", "undefined", "void"].includes(variant.kind));
    const objects = concrete.filter((variant) => variant.kind === "object" && variant.properties?.length > 0);
    if (objects.length === 1 && concrete.length > 1 &&
        concrete.every((variant) => variant === objects[0] || isStringShape(variant))) return objects[0];
  }
  return shape;
}
/** string, a string literal, or `string & {}` (any string, written so that the literals beside it are kept). */
function isStringShape(shape) {
  return shape?.kind === "string" || (shape?.kind === "intersection" &&
    shape.members?.length === 2 && shape.members.some((member) => member.kind === "string") &&
    shape.members.some((member) => member.kind !== "string" && !(member.properties?.length > 0)));
}
/**
 * The values named in a type that also takes others (`"wilson" | "wald" | (string & {})`, `"xbar" | number`), in the
 * order of the declaration: { values, open: true }, or null when the type names none or only them (acceptedValues).
 */
function namedChoices(shape) {
  if (!shape || Array.isArray(shape.acceptedValues)) return null;
  const literals = shape.kind === "union"
    ? (shape.variants ?? []).filter((variant) => Object.hasOwn(variant, "literalValue")).map((variant) => variant.literalValue) : [];
  const values = [...new Set([...(shape.namedValues ?? []), ...literals])];
  if (!values.some((value) => typeof value === "string")) return null;
  const others = shape.kind === "union"
    ? shape.variants.filter((variant) => !Object.hasOwn(variant, "literalValue") && !["undefined", "void"].includes(variant.kind)) : [];
  return { values, open: shape.kind !== "union" || others.length > 0 };
}
/**
 * What a control holds when it holds numbers: "numbers" (a list of numbers) or "number-or-numbers" (one number or a
 * list; the two can differ in meaning, as cut's breaks), else null. A matrix, or a type that also takes something
 * else (strings, a fit), is neither.
 */
function numericValueKind(shape) {
  const isNumberList = (item) => (item.kind === "array" && item.element?.kind === "number") ||
    (item.kind === "tuple" && item.elements?.length > 0 && item.elements.every((element) => element.kind === "number"));
  const concrete = (shape?.kind === "union" ? shape.variants ?? [] : shape ? [shape] : [])
    .filter((variant) => !["null", "undefined", "void"].includes(variant.kind));
  const lists = concrete.filter(isNumberList);
  if (!lists.some((item) => item.kind === "array")) return null;
  const numbers = concrete.filter((item) => item.kind === "number");
  if (lists.length + numbers.length !== concrete.length) return null;
  return numbers.length > 0 ? "number-or-numbers" : "numbers";
}
function suggestedWidget(shape, path = "") {
  if (!shape) return "unknown";
  const preset = shape.alias ? presetByAlias[shape.alias] : null;
  if (preset?.widget) return preset.widget;
  const unionWidget = unionPresetWidget(shape);
  if (unionWidget) return unionWidget;
  if ((shape.kind === "other" ||
      (shape.kind === "object" && Array.isArray(shape.properties) && shape.properties.length > 0)) &&
      /(^|\.)(fit|object)$/.test(path)) return "model-result-picker";
  if (shape.kind === "record") {
    if (/(^|\.)(data|covariates)$/.test(path) && isColumnRecordValue(shape.value)) return "data-frame-picker";
    return "record-input";
  }
  if (shape.kind === "other" && /(^|\.)(fit|object)$/.test(path)) return "model-result-picker";
  if (Array.isArray(shape.acceptedValues) && shape.acceptedValues.length > 0) return "select";
  // a list of numbers; one number or a list in the same place is the same thing where the result has the shape of the
  // argument (dgeom's x), and stays a union where it is not (cut's breaks: a number of bins or the break points)
  const valueKind = numericValueKind(shape);
  if (valueKind === "numbers" || (valueKind === "number-or-numbers" && shape.typeParameter)) return "numeric-vector-input";
  switch (shape.kind) {
    case "number": return "number-input";
    case "boolean": return "checkbox";
    case "string": return "text-input";
    case "array": return "array-input";
    case "tuple": return "tuple-input";
    case "object": return "object-editor";
    case "union": return "union-input";
    case "intersection": return "composite-input";
    case "null":
    case "undefined":
    case "void": return "non-input";
    default: return "unknown";
  }
}
/**
 * Whether a value is one of the TypeScript type (the check of rstats-ui's buildFunctionArguments): a default that is
 * not one (a TSDoc default written for another overload, such as quantile's probs vector on the overload whose probs is
 * a number, or for each element, such as weights "1") is not a default of the control, which then has none.
 */
function valueFitsShape(shape, value) {
  if (!shape || typeof shape !== "object" || shape.truncated) return true;
  if (value === undefined) return shape.allowsUndefined === true || shape.kind === "undefined" || shape.kind === "void";
  if (Array.isArray(shape.acceptedValues) && !shape.acceptedValues.some((item) => Object.is(item, value))) return false;
  const isObject = value !== null && typeof value === "object" && !Array.isArray(value);
  switch (shape.kind) {
    case "number": return typeof value === "number";
    case "string": return typeof value === "string";
    case "boolean": return typeof value === "boolean";
    case "null": return value === null;
    case "undefined":
    case "void": return false;
    case "array": return Array.isArray(value) && (!shape.element || value.every((item) => valueFitsShape(shape.element, item)));
    case "tuple": return Array.isArray(value) && value.length === (shape.elements?.length ?? 0) &&
      shape.elements.every((item, index) => valueFitsShape(item, value[index]));
    case "record": return isObject && (!shape.value || Object.values(value).every((item) => valueFitsShape(shape.value, item)));
    case "object": return isObject && (shape.properties ?? []).every((property) => Object.hasOwn(value, property.name)
      ? (property.optional && value[property.name] === undefined) || valueFitsShape(property.type, value[property.name])
      : property.optional || Object.hasOwn(property, "defaultValue") || Object.hasOwn(property, "documentedDefaultValue"));
    case "union": return (shape.variants ?? []).some((variant) => valueFitsShape(variant, value));
    case "intersection": return (shape.members ?? []).every((member) => valueFitsShape(member, value));
    case "never": return false;
    default: return true;
  }
}
// widgets that hold a list of values, and the scalar kinds they cannot hold
const COLLECTION_WIDGETS = new Set(["numeric-vector-input", "vector-or-matrix-input", "vector-or-matrix-picker",
  "matrix-picker", "array-input", "tuple-input", "data-frame-picker"]);
const SCALAR_KINDS = new Set(["number", "string", "boolean"]);
/** Whether a contract hint's widget can hold a value of the type (a vector widget cannot hold quantile's probs: number). */
function widgetFitsShape(widget, shape) {
  if (!shape || !COLLECTION_WIDGETS.has(widget)) return true;
  const concrete = shape.kind === "union"
    ? (shape.variants ?? []).filter((variant) => !["null", "undefined", "void"].includes(variant.kind))
    : [shape];
  return !(concrete.length > 0 && concrete.every((variant) => SCALAR_KINDS.has(variant.kind)));
}

function normalizeShape(shape, path = "") {
  if (!shape || typeof shape !== "object") return { kind: "unknown", text: "unknown" };
  const preset = shape.alias ? presetByAlias[shape.alias] : null;
  const result = {
    ...shape,
    ...(preset ? { preset: { commonType: preset.commonType, widget: preset.widget } } : {}),
    suggestedWidget: suggestedWidget(shape, path),
  };
  if (Array.isArray(shape.variants)) result.variants = shape.variants.map((item) => normalizeShape(item, path));
  if (Array.isArray(shape.members)) result.members = shape.members.map((item) => normalizeShape(item, path));
  if (Array.isArray(shape.elements)) result.elements = shape.elements.map((item, index) => normalizeShape(item, path + "[" + index + "]"));
  if (shape.element) result.element = normalizeShape(shape.element, path + "[]");
  if (shape.value) result.value = normalizeShape(shape.value, path + "[*]");
  if (Array.isArray(shape.properties)) {
    result.properties = shape.properties.map((property) => {
      const { documentedDefaultValue, ...rest } = property;
      const type = normalizeShape(property.type, path ? path + "." + property.name : property.name);
      // a TSDoc default that is not a value of the property's type is not its default
      const documented = Object.hasOwn(property, "documentedDefaultValue") && valueFitsShape(type, documentedDefaultValue)
        ? { documentedDefaultValue } : {};
      return { ...rest, ...documented, type };
    });
  }
  if (Array.isArray(shape.indexSignatures)) {
    result.indexSignatures = shape.indexSignatures.map((entry) => ({
      ...entry,
      value: normalizeShape(entry.value, path + "[*]"),
    }));
  }
  return result;
}
function makeParameter(parameter) {
  const shape = normalizeShape(parameter.uiType);
  const documented = Object.hasOwn(parameter, "documentedDefaultValue") &&
    valueFitsShape(shape, parameter.documentedDefaultValue);
  return {
    name: parameter.name,
    position: parameter.position,
    required: !parameter.optional,
    rest: parameter.rest,
    typeText: parameter.type,
    shape,
    description: parameter.description || "",
    ...(Object.hasOwn(parameter, "defaultValue") ? { defaultValue: parameter.defaultValue } : {}),
    ...(documented ? { documentedDefaultValue: parameter.documentedDefaultValue } : {}),
    ...(parameter.defaultExpression ? { defaultExpression: parameter.defaultExpression } : {}),
  };
}


// Labels of common argument and option names, for controls that the contract does not label (labelSource
// "dictionary"). English only, as the contracts: the translations are in spec/rstats-cs/locales/.
const COMMON_CONTROL_LABELS = new Map(Object.entries({
  x: "Input values",
  y: "Second values",
  data: "Data",
  formula: "Model formula",
  alternative: "Alternative hypothesis",
  paired: "Paired samples",
  varEqual: "Assume equal variances",
  mu: "Null hypothesis value",
  confLevel: "Confidence level",
  level: "Confidence level",
  naRm: "Remove missing values",
  naAction: "Missing-value action",
  exact: "Exact calculation",
  df: "Degrees of freedom",
  logP: "Log probability",
  lowerTail: "Lower tail",
  upperTail: "Upper tail",
  mean: "Mean",
  sd: "Standard deviation",
  family: "Model family",
  link: "Link function",
  weights: "Weights",
  offset: "Offset",
  method: "Method",
  n: "Sample size",
  sigLevel: "Significance level",
  frequency: "Frequency",
  power: "Statistical power",
  delta: "Difference",
  start: "Start value",
  input: "Input",
  table: "Data table",
  newdata: "New data",
  newx: "New predictor values",
  levels: "Factor levels",
  contrasts: "Contrasts",
  adjust: "Adjustment method",
  correct: "Apply continuity correction",
  scale: "Scale",
  lag: "Lag",
  sizes: "Group sizes",
  shape: "Shape parameter",
  shape1: "First shape parameter",
  shape2: "Second shape parameter",
  rate: "Rate parameter",
  prob: "Probability parameter",
  ncp: "Noncentrality parameter",
  lambda: "Lambda parameter",
  size: "Size parameter",
  fit: "Fitted model",
  fits: "Fitted models",
  object: "Input object",
  specs: "Specification",
  cov: "Covariance matrix",
  g: "Groups",
  groups: "Groups",
  blocks: "Blocks",
  eps: "Tolerance",
  epsilon: "Tolerance",
  tol: "Tolerance",
  reltol: "Relative tolerance",
  abstol: "Absolute tolerance",
  iterMax: "Maximum iterations",
  maxiter: "Maximum iterations",
  maxit: "Maximum iterations",
  trace: "Trace output",
  lower: "Lower bound",
  upper: "Upper bound",
  theta: "Covariance parameters (theta)",
  beta: "Fixed effects (beta)",
  fixef: "Fixed effects",
  sigma: "Residual standard deviation",
  coef: "Coefficients",
  m: "Half-width",
  name: "Name",
  e1: "Events in group 1",
  n1: "Total in group 1",
  e2: "Events in group 2",
  n2: "Total in group 2",
  forecast: "Forecasts",
  sigma2Init: "Initial sigma^2 values",
  tau2Init: "Initial tau^2 values",
  rhoInit: "Initial rho values",
  gamma2Init: "Initial gamma^2 values",
  phiInit: "Initial phi values",
  verbose: "Verbose output",
  seed: "Random seed",
  k: "Kernel",
  a: "Input",
  z: "Input values",
  history: "Past values",
  fc: "Forecast",
  grid: "Reference grid",
  given: "Given values",
  acf: "Autocorrelations",
  r: "Upper triangular matrix",
  l: "Lower triangular matrix",
  s: "Penalty values",
  L: "Contrast matrix",
  grouping: "Grouping",
  strata: "Strata",
  covariates: "Covariates",
  newsizes: "New sample sizes",
}));
// The label of a container of optional settings (an `options` parameter, or a group without a contract label).
const CONTAINER_LABEL = "Options";
const CONTAINER_HELP = "Optional settings.";
const isContainerName = (segment) => /^(?:maybe)?options$/i.test(segment);

function fallbackControlLabel(path) {
  const segment = path.split(".").at(-1) ?? path;
  const words = segment
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim();
  return words.replace(/\b[a-z]/g, (letter) => letter.toUpperCase()) || path;
}

// Contract values that scaffold.mjs derived from TypeScript or TSDoc (provenance typescript, tsdoc or scaffold) repeat
// what this script reads from the declarations; only values a person, the LLM or verification wrote count as contract.
const MACHINE_SOURCES = new Set(["typescript", "tsdoc", "scaffold"]);
function judgedDescriptor(descriptor) {
  const provenance = descriptor.provenance ?? {};
  return Object.fromEntries(Object.entries(descriptor).filter(([key]) =>
    key === "id" || key === "options" || key === "provenance" || !MACHINE_SOURCES.has(provenance[key])));
}

// An object type that is the result of a library function (MatchResult, LmerResult, EmmGrid ...): given as a whole by a
// model-result picker, never expanded into a group of its fields.
const isResultObjectShape = (shape) => shape?.kind === "object" &&
  /(?:Result|Fit|Grid)$/.test(String(shape.alias ?? shape.text ?? "").trim());

// ---------------------------------------------------------------------------------------------------------------
// Applicability conditions (the contract's `conditional` of an option) as the manifest's visibleWhen, over control
// paths and fitClass. `overload` is decided here (each manifest overload has its own controls): compared with an ID
// of the contract's overloads it becomes true or false; with another name (an overload described by a word, such as
// "formula") it becomes true (the condition cannot exclude this overload). Returns { expression } or { error }.

function printCondition(node) {
  if ("lit" in node) return typeof node.lit === "string" ? JSON.stringify(node.lit) : String(node.lit);
  if ("id" in node) return node.id;
  if ("pred" in node) return node.pred + "(" + node.arg + ")";
  if ("not" in node) return "not (" + printCondition(node.not) + ")";
  if ("and" in node) return "(" + printCondition(node.and[0]) + " and " + printCondition(node.and[1]) + ")";
  if ("or" in node) return "(" + printCondition(node.or[0]) + " or " + printCondition(node.or[1]) + ")";
  return printCondition(node.left) + " " + node.op + " " + printCondition(node.right);
}
function simplifyCondition(node) {
  if (typeof node === "boolean") return node;
  if ("not" in node) {
    const inner = simplifyCondition(node.not);
    return typeof inner === "boolean" ? !inner : { not: inner };
  }
  if ("and" in node || "or" in node) {
    const isAnd = "and" in node;
    const [a, b] = (isAnd ? node.and : node.or).map(simplifyCondition);
    if (typeof a === "boolean" || typeof b === "boolean") {
      const [constant, other] = typeof a === "boolean" ? [a, b] : [b, a];
      if (isAnd) return constant ? other : false;
      return constant ? true : other;
    }
    return isAnd ? { and: [a, b] } : { or: [a, b] };
  }
  return node;
}
function applicabilityToVisibleWhen(source, context) {
  let tree;
  try { tree = parseExpression(source); } catch (error) { return { error: "parse: " + error.message }; }
  const problems = [];
  // an argument or option of this overload is its control path; one of another overload of the contract (or of this
  // overload without a control) is absent here, so null
  const mapId = (name) => {
    if (name === "fitClass") return { id: name };
    const resolved = context.resolve(name);
    if (resolved === null) { problems.push("unknown identifier " + name); return { id: name }; }
    return resolved.absent ? { lit: null } : { id: resolved.path };
  };
  const rewrite = (node) => {
    if ("lit" in node) return node;
    if ("id" in node) return mapId(node.id);
    if ("pred" in node) {
      const target = mapId(node.arg);
      return "lit" in target ? false : { pred: node.pred, arg: target.id };
    }
    if ("not" in node) return { not: rewrite(node.not) };
    if ("and" in node) return { and: node.and.map(rewrite) };
    if ("or" in node) return { or: node.or.map(rewrite) };
    const sides = [node.left, node.right];
    const overloadSide = sides.findIndex((side) => "id" in side && side.id === "overload");
    if (overloadSide >= 0 && ["==", "!="].includes(node.op)) {
      const other = sides[1 - overloadSide];
      const name = "lit" in other ? other.lit : "id" in other ? other.id : null;
      if (typeof name !== "string") { problems.push("overload compared with a non-name"); return true; }
      if (!context.contractOverloadIds.includes(name)) return true;
      const same = name === context.contractOverloadId;
      return node.op === "==" ? same : !same;
    }
    // a bare name on the right of == / != that is not an argument or option is a string (expressions.mjs)
    const right = ["==", "!="].includes(node.op) && "id" in node.right && node.right.id !== "fitClass" &&
      !context.isName(node.right.id) ? { lit: node.right.id } : rewrite(node.right);
    const left = rewrite(node.left);
    if (typeof left === "boolean" || typeof right === "boolean") { problems.push("a predicate compared"); return true; }
    if ("lit" in left && "lit" in right) {
      // both sides known here (an absent argument compared with null, ...): decide now
      switch (node.op) {
        case "==": return left.lit === right.lit;
        case "!=": return left.lit !== right.lit;
        default: return left.lit === null || right.lit === null ? false : evaluate({ op: node.op, left, right }, {});
      }
    }
    return { op: node.op, left, right };
  };
  const rewritten = simplifyCondition(rewrite(tree));
  if (problems.length > 0) return { error: problems.join("; ") };
  if (rewritten === true) return { expression: null };
  if (rewritten === false) return { expression: "false", note: "never applies in this overload" };
  return { expression: printCondition(rewritten) };
}

// ---------------------------------------------------------------------------------------------------------------
// Value constraints (expressions over `value`) as min / max / integer. Every conjunct of a constraint is a necessary
// condition, so the recognised conjuncts are kept and the others ignored; a disjunction, a negation or an expression
// over family or link is ignored as a whole.
function constraintsToRange(constraints) {
  const range = {};
  const tighten = (key, value, exclusive) => {
    const isMin = key === "min";
    const current = range[key];
    const tighter = current === undefined || (isMin ? value > current : value < current) ||
      (value === current && exclusive && !range[isMin ? "exclusiveMin" : "exclusiveMax"]);
    if (!tighter) return;
    range[key] = value;
    if (exclusive) range[isMin ? "exclusiveMin" : "exclusiveMax"] = true;
    else delete range[isMin ? "exclusiveMin" : "exclusiveMax"];
  };
  let used = 0;
  for (const constraint of constraints ?? []) {
    if (!constraint || typeof constraint.expression !== "string" || constraint.severity === "info") continue;
    let tree;
    try { tree = parseExpression(constraint.expression); } catch { continue; }
    const conjuncts = [];
    const collect = (node) => { if ("and" in node) node.and.forEach(collect); else conjuncts.push(node); };
    collect(tree);
    for (const node of conjuncts) {
      if ("pred" in node && node.arg === "value") {
        if (node.pred === "isInteger" || node.pred === "allInteger") { range.integer = true; used++; }
        else if (node.pred === "allNonNegativeFinite") { tighten("min", 0, false); used++; }
        continue;
      }
      if (!("op" in node) || ["==", "!="].includes(node.op)) continue;
      const valueLeft = "id" in node.left && node.left.id === "value" && "lit" in node.right && typeof node.right.lit === "number";
      const valueRight = "id" in node.right && node.right.id === "value" && "lit" in node.left && typeof node.left.lit === "number";
      if (!valueLeft && !valueRight) continue;
      const bound = valueLeft ? node.right.lit : node.left.lit;
      // normalise to "value <op> bound"
      const op = valueLeft ? node.op : { "<": ">", "<=": ">=", ">": "<", ">=": "<=" }[node.op];
      if (op === ">") tighten("min", bound, true);
      else if (op === ">=") tighten("min", bound, false);
      else if (op === "<") tighten("max", bound, true);
      else if (op === "<=") tighten("max", bound, false);
      used++;
    }
  }
  return used > 0 ? range : null;
}

/** The identifiers (control paths, fitClass) of a visibleWhen expression. */
const conditionIdentifiers = (source) => [...source.replace(/"(?:[^"\\]|\\.)*"/g, "").matchAll(/[A-Za-z_][A-Za-z0-9_.]*/g)]
  .map((match) => match[0])
  .filter((token) => !["and", "or", "not", "true", "false", "null", ...PREDICATES].includes(token));

function flattenControls(parameters, contractArguments, hints, context) {
  const descriptors = new Map();
  // the argument and option paths of each name (an identifier of an applicability condition)
  const pathsByName = new Map();
  const visitDescriptors = (items, prefix = "") => {
    for (const descriptor of items ?? []) {
      const path = prefix ? prefix + "." + descriptor.id : descriptor.id;
      descriptors.set(path, judgedDescriptor(descriptor));
      pathsByName.set(descriptor.id, [...(pathsByName.get(descriptor.id) ?? []), path]);
      visitDescriptors(descriptor.options, path);
    }
  };
  visitDescriptors(contractArguments);
  const controls = [];
  const diagnostics = [];
  const pending = new Map(); // control path -> its applicability condition, converted once every control is known
  const visit = (path, declaredShape, required, description, staticDefault, documentedDefault, defaultExpression, position, expandObject = false) => {
    const shape = expandObject && (declaredShape?.kind === "intersection" || !path.includes("."))
      ? optionsObjectShape(declaredShape) : declaredShape;
    const descriptor = descriptors.get(path);
    const hint = hints.find((item) => item.argument === path) ?? null;
    const properties = Array.isArray(shape?.properties) ? shape.properties : [];
    const resultObject = isResultObjectShape(shape);
    const expandable = expandObject && shape?.kind === "object" && properties.length > 0 && !resultObject;
    const segment = path.split(".").at(-1) ?? path;
    // a contract hint is for the function (all overloads): its widget is used where it can hold the overload's type
    // (a list of numbers that the scaffold recorded with the general widget of an array or a union gets the numeric one)
    const recorded = hint?.provenance?.widget === "scaffold" && ["array-input", "union-input"].includes(hint.widget) &&
      suggestedWidget(shape, path) === "numeric-vector-input";
    const hintWidget = hint?.widget && hint.widget !== "group" && !recorded ? hint.widget : undefined;
    if (hintWidget && !widgetFitsShape(hintWidget, shape)) {
      diagnostics.push({ path, code: "hint-widget-not-in-type", widget: hintWidget });
    }
    const widget = expandable ? "group"
      : resultObject ? "model-result-picker"
      : hintWidget && widgetFitsShape(hintWidget, shape) ? hintWidget
      : suggestedWidget(shape, path);
    // a default is a value of the control's type (a TSDoc default of another overload, or of each element, is not)
    const fits = (source, value) => {
      if (valueFitsShape(shape, value)) return true;
      diagnostics.push({ path, code: "default-not-in-type", source, value });
      return false;
    };
    const hasStaticDefault = staticDefault !== undefined && fits("typescript-static", staticDefault);
    const hasContractDefault = Boolean(descriptor && Object.hasOwn(descriptor, "default")) &&
      fits("contract", descriptor.default);
    const hasDocumentedDefault = documentedDefault !== undefined && fits("typescript-doc", documentedDefault);
    const effectiveDefault = hasStaticDefault ? staticDefault
      : hasContractDefault ? descriptor.default
      : hasDocumentedDefault ? documentedDefault : undefined;
    const defaultSource = hasStaticDefault ? "typescript-static"
      : hasContractDefault ? "contract"
      : hasDocumentedDefault ? "typescript-doc" : undefined;
    const defaultConflict = hasDocumentedDefault && effectiveDefault !== undefined &&
      !Object.is(effectiveDefault, documentedDefault);

    // label: the contract's (hint, then argument descriptor), a container's, the dictionary's, or one made from the name
    const explicitLabel = hint?.label ?? descriptor?.label;
    const dictionary = COMMON_CONTROL_LABELS.get(segment);
    const container = widget === "group" || isContainerName(segment);
    const labelSource = explicitLabel ? "explicit" : container && isContainerName(segment) ? "container"
      : dictionary ? "dictionary" : container ? "container" : "generated";
    const label = explicitLabel ? explicitLabel
      : labelSource === "container" && isContainerName(segment) ? CONTAINER_LABEL
      : dictionary ?? fallbackControlLabel(path);
    // help: the hint's, the TSDoc of the declaration, a judged contract description, a container's
    const tsHelp = typeof description === "string" ? description.trim() : "";
    // "@param x - text" leaves the dash in the comment's text; it is punctuation of the tag, not of the help
    const help = (hint?.help || tsHelp || descriptor?.description || (container ? CONTAINER_HELP : "")).replace(/^- /, "");
    const helpSource = hint?.help ? "contract-control" : tsHelp ? "tsdoc"
      : descriptor?.description ? "contract-argument" : container && help ? "container" : undefined;
    // choices: one per accepted value when the values are known (the contract's descriptor where it has one)
    const acceptedValues = descriptor?.acceptedValues ?? shape?.acceptedValues;
    let choices;
    if (Array.isArray(hint?.choices) && hint.choices.length > 0) {
      const describe = (choice) => ({
        value: choice.value,
        ...(choice.label !== undefined ? { label: choice.label } : {}),
        ...(choice.help !== undefined ? { help: choice.help } : {}),
        ...(choice.labelMessageId ? { labelMessageId: choice.labelMessageId } : {}),
        ...(choice.helpMessageId ? { helpMessageId: choice.helpMessageId } : {}),
      });
      if (Array.isArray(acceptedValues) && acceptedValues.length > 0) {
        choices = acceptedValues.map((value) => {
          const found = hint.choices.find((choice) => Object.is(choice.value, value));
          return found ? describe(found) : { value };
        });
        const extra = hint.choices.filter((choice) => !acceptedValues.some((value) => Object.is(value, choice.value)));
        if (extra.length > 0) diagnostics.push({ path, code: "choice-not-accepted", values: extra.map((choice) => choice.value) });
      } else {
        choices = hint.choices.map(describe);
      }
    }
    // the values the presets list for a control whose type is a plain string, else those the type names among others
    const preset = context.presets[path];
    const named = acceptedValues ? null : namedChoices(shape);
    if (preset?.choices && !acceptedValues) choices = preset.choices.map((value) => ({ value }));
    else if (!choices && named) choices = named.values.map((value) => ({ value }));
    const choicesOpen = Boolean(choices) && !acceptedValues && (named?.open ?? true);
    const valueKind = numericValueKind(shape);

    // visibleWhen: the hint's interface condition and the contract's applicability condition
    const conditional = typeof descriptor?.conditional === "string" && descriptor.conditional !== ALWAYS
      ? descriptor.conditional : undefined;
    if (conditional || hint?.visibleWhen || hint?.enabledWhen) {
      pending.set(path, { conditional, provenance: descriptor?.provenance?.conditional ?? "contract",
        visibleWhen: hint?.visibleWhen, enabledWhen: hint?.enabledWhen });
    }
    const range = constraintsToRange(descriptor?.constraints);
    const control = {
      path,
      widget,
      ...(requiresApplicationAdapter(widget) ? { requiresAdapter: true } : {}),
      source: hint ? "contract-ui-hint" : descriptor ? "contract+typescript" : shape?.preset ? "ui-preset+typescript" : "typescript",
      ...(shape?.preset?.commonType ? { semanticType: shape.preset.commonType } : {}),
      ...(descriptor?.dataRole ? { semanticRole: descriptor.dataRole } : {}),
      ...(Array.isArray(descriptor?.acceptedScales) ? { acceptedScales: descriptor.acceptedScales } : {}),
      label,
      labelSource,
      help,
      ...(helpSource ? { helpSource } : {}),
      ...(hint?.labelMessageId ? { labelMessageId: hint.labelMessageId } : {}),
      ...(hint?.helpMessageId ? { helpMessageId: hint.helpMessageId } : {}),
      ...(choices ? { choices } : {}),
      ...(choicesOpen ? { choicesOpen: true } : {}),
      ...(valueKind ? { valueKind } : {}),
      ...(preset?.indexOf && context.parameterNames.has(preset.indexOf.argument) ? { indexOf: preset.indexOf } : {}),
      // a name given in place of the options object is the value of this field (pAdjust(p, "BH"))
      ...(expandable && declaredShape?.kind === "union" && preset?.shorthand ? { shorthand: preset.shorthand } : {}),
      required: descriptor?.required ?? required,
      ...(defaultSource ? { defaultValue: effectiveDefault, defaultSource } : {}),
      ...(hasDocumentedDefault ? { documentedDefaultValue: documentedDefault } : {}),
      ...(defaultExpression ? { defaultExpression } : {}),
      ...(defaultConflict ? { defaultConflict: true } : {}),
      ...(acceptedValues ? { acceptedValues } : {}),
      ...(hint?.group ? { group: hint.group } : path.startsWith("options.") ? { group: "options" } : {}),
      ...(hint?.order !== undefined ? { order: hint.order } : { order: position }),
      ...(hint?.advanced !== undefined ? { advanced: hint.advanced } : {}),
      ...(hint?.options ? { options: hint.options } : {}),
      ...(range ? { ...range, constraintSource: descriptor.provenance?.constraints ?? "contract" } : {}),
    };
    controls.push(control);
    if (expandable) {
      properties.forEach((property, index) => {
        visit(path + "." + property.name, property.type, !property.optional,
          property.description,
          Object.hasOwn(property, "defaultValue") ? property.defaultValue : undefined,
          Object.hasOwn(property, "documentedDefaultValue") ? property.documentedDefaultValue : undefined,
          property.defaultExpression,
          index + 1, true);
      });
    }
  };
  for (const parameter of parameters) {
    const shape = parameter.shape;
    const expand = parameter.name === "options" ||
      (parameter.name.toLowerCase().includes("option") && shape?.kind === "object");
    visit(parameter.name, shape, parameter.required, parameter.description,
      Object.hasOwn(parameter, "defaultValue") ? parameter.defaultValue : undefined,
      Object.hasOwn(parameter, "documentedDefaultValue") ? parameter.documentedDefaultValue : undefined,
      parameter.defaultExpression,
      parameter.position, expand);
  }
  // applicability conditions: a name is the control of this overload with that path (the argument, or the one option
  // field of that name that has a control); a name of the contract without a control here is absent (null)
  const paths = new Set(controls.map((control) => control.path));
  const resolve = (name) => {
    const existing = (pathsByName.get(name) ?? []).filter((path) => paths.has(path));
    if (existing.includes(name)) return { path: name };
    if (existing.length === 1) return { path: existing[0] };
    if (existing.length > 1) return null;
    return pathsByName.has(name) || context.contractNames.has(name) ? { absent: true } : null;
  };
  const isName = (name) => pathsByName.has(name) || context.contractNames.has(name);
  // the interface conditions of the contract controls name only overloads (decided here, as in applicability)
  const overloadOnly = { resolve: () => null, isName: () => false };
  const convert = (control, condition, names) => {
    const converted = applicabilityToVisibleWhen(condition, {
      ...names,
      contractOverloadId: context.contractOverloadId,
      contractOverloadIds: context.contractOverloadIds,
    });
    if (converted.error) {
      diagnostics.push({ path: control.path, code: "condition-not-converted", condition, reason: converted.error });
      return null;
    }
    if (converted.note) diagnostics.push({ path: control.path, code: "condition-never-applies", condition, reason: converted.note });
    return converted.expression;
  };
  for (const control of controls) {
    const item = pending.get(control.path);
    if (!item) continue;
    const parts = [];
    let source;
    if (item.visibleWhen) {
      const expression = convert(control, item.visibleWhen, overloadOnly);
      if (expression) { parts.push(expression); source = "contract-control"; }
    }
    if (item.conditional) {
      const expression = convert(control, item.conditional, { resolve, isName });
      if (expression) { parts.push(expression); source ??= item.provenance; }
    }
    if (parts.length > 0) {
      control.visibleWhen = parts.length === 1 ? parts[0] : parts.map((part) => "(" + part + ")").join(" and ");
      control.visibleWhenSource = source;
    }
    if (item.enabledWhen) {
      const expression = convert(control, item.enabledWhen, overloadOnly);
      if (expression) control.enabledWhen = expression;
    }
  }
  // a condition may name only controls of this overload
  for (const control of controls) {
    if (!control.visibleWhen || control.visibleWhenSource === "contract-control") continue;
    const unknown = conditionIdentifiers(control.visibleWhen).filter((id) => id !== "fitClass" && !paths.has(id));
    if (unknown.length > 0) {
      diagnostics.push({ path: control.path, code: "condition-not-converted", condition: control.visibleWhen,
        reason: "no control for " + unknown.join(", ") });
      delete control.visibleWhen;
      delete control.visibleWhenSource;
    }
  }
  return { controls, diagnostics };
}

const unique = new Map();
for (const item of inventory.exports.filter((entry) => entry.kind === "function" && entry.subpath !== "./ui")) {
  const key = (item.symbolKey ?? item.apiId) + "::" + item.exportName;
  const row = unique.get(key) ?? {
    id: key,
    name: item.exportName,
    symbol: item.symbolKey,
    apiIds: [],
    subpaths: [],
    areas: [],
    declarations: item.declarations,
    description: item.description ?? "",
    documentationTags: item.documentationTags ?? [],
    overloads: item.overloads,
  };
  row.apiIds.push(item.apiId);
  if (!row.subpaths.includes(item.subpath)) row.subpaths.push(item.subpath);
  const area = item.subpath === "." ? "root" : item.subpath.replace(/^\.\//, "");
  if (!row.areas.includes(area)) row.areas.push(area);
  unique.set(key, row);
}

const knownFunctions = new Map([...unique.values()].map((item) => [item.id, item]));
const knownFunctionIds = new Set(knownFunctions.keys());
for (const [functionId, role] of Object.entries(functionRoleOverrides)) {
  if (!knownFunctionIds.has(functionId)) {
    throw new Error("UI role override references an unknown function ID: " + functionId);
  }
  if (!UI_ROLES.has(role)) {
    throw new Error("Invalid UI role override for " + functionId + ": " + role);
  }
}
for (const [functionId, overloadMap] of Object.entries(controlExclusions)) {
  const fn = knownFunctions.get(functionId);
  if (!fn) throw new Error("Control exclusion references an unknown function ID: " + functionId);
  const knownOverloadIds = new Set(fn.overloads.map((overload) => overload.id));
  for (const [overloadId, paths] of Object.entries(overloadMap)) {
    if (!knownOverloadIds.has(overloadId)) {
      throw new Error("Control exclusion references an unknown overload " + functionId + "/" + overloadId);
    }
    if (!Array.isArray(paths) || paths.some((path) => typeof path !== "string" || path.length === 0)) {
      throw new Error("Invalid control exclusion paths for " + functionId + "/" + overloadId);
    }
  }
}

for (const section of ["controls", "solvedFor"]) {
  for (const functionId of Object.keys(uiPresets[section] ?? {})) {
    if (!knownFunctionIds.has(functionId)) throw new Error("UI preset (" + section + ") of an unknown function ID: " + functionId);
  }
}
/**
 * The groups of entries of which exactly one is left empty and computed (powerTTest's n, delta, sd, power and
 * sigLevel). An entry is one control, or several that are left empty together (powerRocTest's two sizes). `emptyAs` is
 * how an empty one is passed: left out ("omit"), or null where leaving it out means its default ("null").
 */
function solvedGroups(item, overloadId, controls) {
  const known = new Set(controls.map((control) => control.path));
  const groups = uiPresets.solvedFor?.[item.id]?.[overloadId] ?? [];
  for (const path of groups.flat().flatMap((entry) => entry.paths)) {
    if (!known.has(path)) throw new Error("solvedFor path not found in " + item.name + "/" + overloadId + ": " + path);
  }
  return groups;
}

// The contract overload of a TypeScript signature: the contract overloads with the same argument names at the same
// positions; when several have them (overloads that differ only in types), the one with the same signature text
// (union members in any order), else the same ID, else the one at the same index. Returns the overload and how it
// was matched.
const normalizeSignature = (text) => String(text ?? "").replace(/\s+/g, "")
  .replace(/[^,():]+(?:\|[^,():]+)+/g, (union) => union.split("|").sort().join("|"));
function matchContractOverload(contractOverloads, signature, index) {
  const sameNames = contractOverloads.filter((candidate) =>
    candidate.arguments.length === signature.parameters.length &&
    candidate.arguments.every((argument, position) =>
      argument.id === signature.parameters[position]?.name && argument.position === position + 1));
  if (sameNames.length === 1) return { overload: sameNames[0], match: "names" };
  if (sameNames.length === 0) return { overload: null, match: "none" };
  const bySignature = sameNames.filter((candidate) =>
    normalizeSignature(candidate.tsSignature) === normalizeSignature(signature.text));
  if (bySignature.length === 1) return { overload: bySignature[0], match: "signature" };
  const byId = sameNames.filter((candidate) => candidate.id === signature.id);
  if (byId.length === 1) return { overload: byId[0], match: "id" };
  const atIndex = contractOverloads[index];
  if (atIndex && sameNames.includes(atIndex)) return { overload: atIndex, match: "index" };
  return { overload: null, match: "ambiguous" };
}

/** Every argument and option name of a contract (all overloads). */
function contractNames(contract) {
  const names = new Set();
  const walk = (items) => { for (const item of items ?? []) { names.add(item.id); walk(item.options); } };
  for (const overload of contract?.overloads ?? []) walk(overload.arguments);
  return names;
}

const functions = [...unique.values()].sort((a, b) =>
  a.name.localeCompare(b.name) || String(a.symbol).localeCompare(String(b.symbol)),
).map((item) => {
  const [source, symbol] = (item.symbol ?? "#").split("#");
  const candidates = (contractByImplementation.get(source + "#" + symbol) ?? [])
    .filter((contract) => contract.name === item.name);
  const contract = candidates.length === 1 ? candidates[0] : null;
  const overloadIdMap = new Map();
  const matches = item.overloads.map((signature, index) => {
    const matched = matchContractOverload(contract?.overloads ?? [], signature, index);
    if (matched.overload) overloadIdMap.set(matched.overload.id, signature.id);
    return matched;
  });
  const overloads = item.overloads.map((signature, signatureIndex) => {
    const { overload: contractOverload, match: contractMatch } = matches[signatureIndex];
    const hints = contractOverload
      ? contract.controls.filter((control) => {
          const path = typeof control.argument === "string" ? control.argument : null;
          return path && contractOverload.arguments.some((argument) =>
            path === argument.id || path.startsWith(argument.id + "."));
        })
      : [];
    const { controls: generatedControls, diagnostics: controlDiagnostics } = flattenControls(
      signature.parameters.map(makeParameter),
      contractOverload?.arguments ?? [],
      hints,
      { functionName: item.name, overloadId: signature.id, contractOverloadId: contractOverload?.id ?? null,
        contractOverloadIds: (contract?.overloads ?? []).map((overload) => overload.id), overloadIdMap,
        contractNames: contractNames(contract), presets: uiPresets.controls?.[item.id] ?? {},
        parameterNames: new Set(signature.parameters.map((parameter) => parameter.name)) },
    );
    const excludedPaths = controlExclusions[item.id]?.[signature.id] ?? [];
    const unknownExclusions = excludedPaths.filter((path) =>
      !generatedControls.some((control) => control.path === path));
    if (unknownExclusions.length > 0) {
      throw new Error("Control exclusion path not found in " + item.name + "/" + signature.id + ": " +
        unknownExclusions.join(", "));
    }
    const controls = generatedControls.filter((control) =>
      !excludedPaths.some((path) => control.path === path || control.path.startsWith(path + ".")));
    return {
      id: signature.id,
      ...(signature.description ? { description: signature.description } : {}),
      parameters: signature.parameters.map(makeParameter),
      returnType: signature.returnType,
      signature: signature.text,
      handAuthoredUiHints: hints,
      contractArguments: contractOverload?.arguments ?? [],
      ...(contractOverload?.columnRoles ? { columnRoles: contractOverload.columnRoles } : {}),
      ...(contractOverload ? { preflightConditions: (contract?.errors?.conditions ?? []).filter((condition) => condition.preflight?.overloads?.includes(contractOverload.id)).map((condition) => ({ when: condition.when, overloads: condition.preflight.overloads, expression: condition.preflight.expression, requires: condition.preflight.requires, status: condition.preflight.status, certainty: condition.preflight.certainty })) } : {}),
      controls,
      ...(() => {
        const groups = solvedGroups(item, signature.id, controls);
        return groups.length > 0 ? { solvedFor: groups } : {};
      })(),
      controlExclusions: excludedPaths,
      contractOverloadId: contractOverload?.id ?? null,
      contractMatch,
      ...(controlDiagnostics.length > 0 ? { diagnostics: controlDiagnostics } : {}),
    };
  });
  return {
    id: item.id,
    name: item.name,
    symbol: item.symbol,
    apiIds: item.apiIds.sort(),
    subpaths: item.subpaths.sort(),
    areas: item.areas.sort(),
    uiRole: functionRoleOverrides[item.id] ?? classifyUiRole(item.areas),
    declaration: item.declarations[0] ?? null,
    description: item.description,
    documentationTags: item.documentationTags,
    ...(contract ? { contract: { id: contract.id, status: contract.status } } : {}),
    overloads,
  };
});


for (const fn of functions) {
  const overloadIds = new Set();
  for (const overload of fn.overloads) {
    if (overloadIds.has(overload.id)) throw new Error("Duplicate overload ID in " + fn.name + ": " + overload.id);
    overloadIds.add(overload.id);
    const positions = overload.parameters.map((parameter) => parameter.position);
    if (new Set(positions).size !== positions.length ||
        positions.some((position, index) => position !== index + 1)) {
      throw new Error("Non-contiguous or duplicate parameter positions in " + fn.name + "/" + overload.id);
    }
    const paths = overload.controls.map((control) => control.path);
    if (new Set(paths).size !== paths.length) {
      throw new Error("Duplicate generated control path in " + fn.name + "/" + overload.id);
    }
    for (const control of overload.controls) {
      if (!control.path || !control.widget || typeof control.required !== "boolean") {
        throw new Error("Malformed generated control in " + fn.name + "/" + overload.id);
      }
    }
  }
}


function assertControlWidget(functionName, overloadIndex, path, expectedWidget) {
  const fn = functions.find((item) => item.name === functionName);
  const overload = fn?.overloads[overloadIndex];
  const control = overload?.controls.find((item) => item.path === path);
  if (!control) throw new Error("Missing smoke-test control: " + functionName + "/" + path);
  if (control.widget !== expectedWidget) {
    throw new Error("Unexpected widget for " + functionName + "/" + path +
      ": expected " + expectedWidget + ", received " + control.widget);
  }
}
assertControlWidget("mean", 0, "options.trim", "number-input");
assertControlWidget("tTest", 0, "x", "numeric-vector-input");
assertControlWidget("tTest", 0, "options.paired", "checkbox");
assertControlWidget("glm", 0, "data", "data-frame-picker");
assertControlWidget("princomp", 0, "x", "matrix-picker");
assertControlWidget("princompPredict", 0, "fit", "model-result-picker");
assertControlWidget("princompPredict", 0, "newdata", "vector-or-matrix-picker");
// quantile's contract hint (a vector of probabilities) is for the overload whose probs is an array; probs: number of
// the first overload is a number input without the vector's TSDoc default
assertControlWidget("quantile", 0, "probs", "number-input");
assertControlWidget("quantile", 1, "probs", "numeric-vector-input");
if (Object.hasOwn(functions.find((item) => item.name === "quantile").overloads[0].controls
  .find((control) => control.path === "probs"), "defaultValue")) {
  throw new Error("quantile/sig-01 probs (a number) must not take the vector default of the other overload.");
}

function assertModelResultArrayShape(functionName, path, requiredProperties) {
  const fn = functions.find((item) => item.name === functionName);
  const parameter = fn?.overloads.find((overload) =>
    overload.parameters.some((item) => item.name === path))
    ?.parameters.find((item) => item.name === path);
  const element = parameter?.shape?.kind === "array" ? parameter.shape.element : null;
  const variants = element?.kind === "union" ? element.variants ?? [] : element ? [element] : [];
  if (variants.length === 0 || variants.some((variant) =>
    variant.kind !== "object" ||
    !(variant.properties ?? []).some((property) => requiredProperties.includes(property.name)) ||
    (variant.properties ?? []).some((property) =>
      ["constructor", "toString", "valueOf", "hasOwnProperty"].includes(property.name)))) {
    throw new Error("Model-result array shape is not restricted to source properties for " +
      functionName + "/" + path);
  }
}
assertModelResultArrayShape("lmerAnova", "fits", ["formula"]);
assertModelResultArrayShape("glmerAnova", "fits", ["formula", "coefficients"]);

const glmDataControl = functions.find((item) => item.name === "glm")
  ?.overloads[0]?.controls.find((control) => control.path === "data");
if (glmDataControl?.requiresAdapter !== true) {
  throw new Error("The glm data-frame control must explicitly require an application adapter.");
}

function assertDocumentedDefault(functionName, overloadIndex, path, expectedValue) {
  const fn = functions.find((item) => item.name === functionName);
  const control = fn?.overloads[overloadIndex]?.controls.find((item) => item.path === path);
  if (!control || !Object.hasOwn(control, "defaultValue") ||
      !Object.is(control.defaultValue, expectedValue) || control.defaultSource !== "typescript-doc") {
    throw new Error("Documented default extraction failed for " + functionName + "/" + path);
  }
}
assertDocumentedDefault("lm", 0, "options.naAction", "omit");

const tTestFormula = functions.find((item) => item.name === "tTest")
  ?.overloads.find((overload) => overload.id === "sig-02");
if (!tTestFormula || tTestFormula.controls.some((control) => control.path === "options.paired")) {
  throw new Error("The tTest formula overload must not expose the unsupported paired option.");
}

const summary = {
  functionSymbols: functions.length,
  overloads: functions.reduce((sum, item) => sum + item.overloads.length, 0),
  parameters: functions.reduce((sum, item) =>
    sum + item.overloads.reduce((n, overload) => n + overload.parameters.length, 0), 0),
  parametersWithStaticDefaults: functions.reduce((sum, item) =>
    sum + item.overloads.reduce((n, overload) =>
      n + overload.parameters.filter((parameter) => Object.hasOwn(parameter, "defaultValue")).length, 0), 0),
  parametersWithDocumentedDefaults: functions.reduce((sum, item) =>
    sum + item.overloads.reduce((n, overload) =>
      n + overload.parameters.filter((parameter) => Object.hasOwn(parameter, "documentedDefaultValue")).length, 0), 0),
  parametersWithDocumentation: functions.reduce((sum, item) =>
    sum + item.overloads.reduce((n, overload) =>
      n + overload.parameters.filter((parameter) => parameter.description.length > 0).length, 0), 0),
  overloadsWithMatchedContract: functions.reduce((sum, item) =>
    sum + item.overloads.filter((overload) => overload.contractOverloadId !== null).length, 0),
  overloadsWithoutMatchedContract: functions.reduce((sum, item) =>
    sum + item.overloads.filter((overload) => overload.contractOverloadId === null).length, 0),
  overloadsWithHandAuthoredUiHints: functions.reduce((sum, item) =>
    sum + item.overloads.filter((overload) => overload.handAuthoredUiHints.length > 0).length, 0),
  generatedControls: functions.reduce((sum, item) =>
    sum + item.overloads.reduce((n, overload) => n + overload.controls.length, 0), 0),
  controlsUsingUiPresets: functions.reduce((sum, item) =>
    sum + item.overloads.reduce((n, overload) =>
      n + overload.controls.filter((control) => control.source === "ui-preset+typescript").length, 0), 0),
  controlsWithUnknownWidget: functions.reduce((sum, item) =>
    sum + item.overloads.reduce((n, overload) =>
      n + overload.controls.filter((control) => control.widget === "unknown").length, 0), 0),
  controlsRequiringAdapter: functions.reduce((sum, item) =>
    sum + item.overloads.reduce((n, overload) =>
      n + overload.controls.filter((control) => control.requiresAdapter === true).length, 0), 0),
  controlsWithFallbackLabel: functions.reduce((sum, item) =>
    sum + item.overloads.reduce((n, overload) =>
      n + overload.controls.filter((control) => control.labelSource === "generated").length, 0), 0),
  controlsWithNoHelp: functions.reduce((sum, item) =>
    sum + item.overloads.reduce((n, overload) =>
      n + overload.controls.filter((control) => control.help.length === 0).length, 0), 0),
  controlsUsingTypeOnlyMetadata: functions.reduce((sum, item) =>
    sum + item.overloads.reduce((n, overload) =>
      n + overload.controls.filter((control) => control.source === "typescript").length, 0), 0),
  controlsWithDefaults: functions.reduce((sum, item) =>
    sum + item.overloads.reduce((n, overload) =>
      n + overload.controls.filter((control) => Object.hasOwn(control, "defaultValue")).length, 0), 0),
  controlsWithDocumentedDefaults: functions.reduce((sum, item) =>
    sum + item.overloads.reduce((n, overload) =>
      n + overload.controls.filter((control) => control.defaultSource === "typescript-doc").length, 0), 0),
  controlsWithDefaultExpression: functions.reduce((sum, item) =>
    sum + item.overloads.reduce((n, overload) =>
      n + overload.controls.filter((control) => Object.hasOwn(control, "defaultExpression")).length, 0), 0),
  controlsWithDefaultConflict: functions.reduce((sum, item) =>
    sum + item.overloads.reduce((n, overload) =>
      n + overload.controls.filter((control) => control.defaultConflict === true).length, 0), 0),
  functionsWithDocumentation: functions.filter((item) => item.description.length > 0).length,
  analysisFunctions: functions.filter((item) => item.uiRole === "analysis").length,
  supportFunctions: functions.filter((item) => item.uiRole === "support").length,
  developerFunctions: functions.filter((item) => item.uiRole === "developer").length,
  unclassifiedFunctions: functions.filter((item) => item.uiRole === "unclassified").length,
  functionRoleOverrides: Object.keys(functionRoleOverrides).length,
  controlExclusionRules: Object.values(controlExclusions).reduce((sum, overloads) =>
    sum + Object.values(overloads).reduce((count, paths) => count + paths.length, 0), 0),
  functionsWithNoControls: functions.filter((item) =>
    item.overloads.every((overload) => overload.controls.length === 0)).length,
  functionsWithoutContract: functions.filter((item) => !item.contract).length,
};
const output = {
  formatVersion: "0.1.0",
  package: inventory.package,
  generatedFrom: [
    "spec/rstats-cs/generated/public-api-inventory.json",
    "spec/rstats-cs/catalog.json",
    "spec/rstats-cs/ui-presets.json",
    "spec/rstats-cs/functions/**/*.json",
  ],
  purpose: "Structural API metadata for generating configuration UIs; not a statistical-semantics contract.",
  limitations: [
    "Widget suggestions are structural defaults, not claims about statistical meaning.",
    "A numeric or string type may require a semantic UI hint such as units, variable selection, or domain-specific choices.",
    "Only statically evaluable literal parameter/property initializers are emitted as defaultValue.",
    "Hand-authored interface controls are preserved as hints and are not treated as exhaustive UI definitions.",
    "A generated descriptor does not prove that the corresponding function is suitable for end-user configuration.",
  ],
  summary,
  functions,
};
const outDir = resolve(root, "spec/rstats-cs/generated");
await mkdir(outDir, { recursive: true });
const outPath = resolve(outDir, "ui-api-metadata.json");
await writeFile(outPath, JSON.stringify(output, null, 2) + "\n");
console.log("Wrote " + relative(root, outPath) + " (" + summary.functionSymbols + " functions, " + summary.overloads + " overloads, " + summary.parameters + " parameters).");
console.log(JSON.stringify(summary, null, 2));
