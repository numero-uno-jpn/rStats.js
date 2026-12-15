#!/usr/bin/env node
/**
 * Build a deterministic, UI-oriented view of the TypeScript API inventory.
 * This does not infer statistical meaning; it adds structural widget suggestions
 * and carries existing hand-authored interface controls as hints.
 */
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { resolve, dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";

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
const DEVELOPER_AREAS = new Set(["linalg", "numerics", "special", "format", "locales"]);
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
    result.properties = shape.properties.map((property) => ({
      ...property,
      type: normalizeShape(property.type, path ? path + "." + property.name : property.name),
    }));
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
  return {
    name: parameter.name,
    position: parameter.position,
    required: !parameter.optional,
    rest: parameter.rest,
    typeText: parameter.type,
    shape: normalizeShape(parameter.uiType),
    description: parameter.description || "",
    ...(Object.hasOwn(parameter, "defaultValue") ? { defaultValue: parameter.defaultValue } : {}),
    ...(Object.hasOwn(parameter, "documentedDefaultValue") ? { documentedDefaultValue: parameter.documentedDefaultValue } : {}),
    ...(parameter.defaultExpression ? { defaultExpression: parameter.defaultExpression } : {}),
  };
}


const COMMON_CONTROL_LABELS = new Map([
  ["options", "Options"],
  ["x", "Input values"],
  ["data", "Data"],
  ["formula", "Model formula"],
  ["alternative", "Alternative hypothesis"],
  ["paired", "Paired samples"],
  ["varEqual", "Assume equal variances"],
  ["mu", "Null hypothesis value"],
  ["confLevel", "Confidence level"],
  ["naRm", "Remove missing values"],
  ["naAction", "Missing-value action"],
  ["exact", "Exact calculation"],
  ["df", "Degrees of freedom"],
  ["logP", "Log probability"],
  ["lowerTail", "Lower tail"],
  ["upperTail", "Upper tail"],
  ["mean", "Mean"],
  ["sd", "Standard deviation"],
  ["family", "Model family"],
  ["link", "Link function"],
  ["weights", "Weights"],
  ["offset", "Offset"],
  ["method", "Method"],
  ["n", "Sample size"],
  ["sigLevel", "Significance level"],
  ["frequency", "Frequency"],
  ["power", "Statistical power"],
  ["delta", "Difference"],
  ["start", "Start value"],
  ["input", "Input"],
  ["table", "Data table"],
  ["newdata", "New data"],
  ["newx", "New predictor values"],
  ["levels", "Factor levels"],
  ["contrasts", "Contrasts"],
  ["adjust", "Adjustment method"],
  ["correct", "Apply continuity correction"],
  ["scale", "Scale"],
  ["lag", "Lag"],
  ["sizes", "Group sizes"],
  ["shape", "Shape parameter"],
  ["shape1", "First shape parameter"],
  ["shape2", "Second shape parameter"],
  ["rate", "Rate parameter"],
  ["prob", "Probability parameter"],
  ["ncp", "Noncentrality parameter"],
  ["lambda", "Lambda parameter"],
  ["size", "Size parameter"],
  ["fit", "Fitted model"],
  ["object", "Input object"],
  ["specs", "Specification"],
  ["cov", "Covariance matrix"],
]);

function fallbackControlLabel(path) {
  const segment = path.split(".").at(-1) ?? path;
  const known = COMMON_CONTROL_LABELS.get(segment);
  if (known) return known;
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
    key === "id" || key === "options" || !MACHINE_SOURCES.has(provenance[key])));
}

function flattenControls(parameters, contractArguments, hints) {
  const descriptors = new Map();
  const visitDescriptors = (items, prefix = "") => {
    for (const descriptor of items ?? []) {
      const path = prefix ? prefix + "." + descriptor.id : descriptor.id;
      descriptors.set(path, judgedDescriptor(descriptor));
      visitDescriptors(descriptor.options, path);
    }
  };
  visitDescriptors(contractArguments);
  const controls = [];
  const visit = (path, shape, required, description, staticDefault, documentedDefault, defaultExpression, position, expandObject = false) => {
    const descriptor = descriptors.get(path);
    const hint = hints.find((item) => item.argument === path) ?? null;
    const properties = Array.isArray(shape?.properties) ? shape.properties : [];
    const expandable = expandObject && shape?.kind === "object" && properties.length > 0;
    const widget = hint?.widget ?? (expandable ? "group" : suggestedWidget(shape, path));
    const hasStaticDefault = staticDefault !== undefined;
    const hasContractDefault = Boolean(descriptor && Object.hasOwn(descriptor, "default"));
    const hasDocumentedDefault = documentedDefault !== undefined;
    const effectiveDefault = hasStaticDefault ? staticDefault
      : hasContractDefault ? descriptor.default
      : hasDocumentedDefault ? documentedDefault : undefined;
    const defaultSource = hasStaticDefault ? "typescript-static"
      : hasContractDefault ? "contract"
      : hasDocumentedDefault ? "typescript-doc" : undefined;
    const defaultConflict = hasDocumentedDefault && effectiveDefault !== undefined &&
      !Object.is(effectiveDefault, documentedDefault);
    const explicitLabel = hint?.label ?? descriptor?.label;
    const control = {
      path,
      widget,
      ...(requiresApplicationAdapter(widget) ? { requiresAdapter: true } : {}),
      source: hint ? "contract-ui-hint" : descriptor ? "contract+typescript" : shape?.preset ? "ui-preset+typescript" : "typescript",
      ...(shape?.preset?.commonType ? { semanticType: shape.preset.commonType } : {}),
      label: explicitLabel || fallbackControlLabel(path),
      labelSource: explicitLabel ? "explicit" : "generated",
      help: hint?.help ?? descriptor?.description ?? description ?? "",
      ...(hint?.labelMessageId ? { labelMessageId: hint.labelMessageId } : {}),
      ...(hint?.helpMessageId ? { helpMessageId: hint.helpMessageId } : {}),
      // the manifest's choice descriptor (value, label, help, message IDs); the contract's localized texts and
      // provenance stay in the contract (the UI package builds its locale catalogue from them)
      ...(hint?.choices ? { choices: hint.choices.map(({ value, label, help, labelMessageId, helpMessageId }) => ({
        value, ...(label !== undefined ? { label } : {}), ...(help !== undefined ? { help } : {}),
        ...(labelMessageId ? { labelMessageId } : {}), ...(helpMessageId ? { helpMessageId } : {}) })) } : {}),
      required: descriptor?.required ?? required,
      ...(defaultSource ? { defaultValue: effectiveDefault, defaultSource } : {}),
      ...(hasDocumentedDefault ? { documentedDefaultValue: documentedDefault } : {}),
      ...(defaultExpression ? { defaultExpression } : {}),
      ...(defaultConflict ? { defaultConflict: true } : {}),
      ...(descriptor?.acceptedValues ? { acceptedValues: descriptor.acceptedValues } : {}),
      ...(shape?.acceptedValues && !descriptor?.acceptedValues ? { acceptedValues: shape.acceptedValues } : {}),
      ...(hint?.group ? { group: hint.group } : path.startsWith("options.") ? { group: "options" } : {}),
      ...(hint?.order !== undefined ? { order: hint.order } : { order: position }),
      ...(hint?.visibleWhen ? { visibleWhen: hint.visibleWhen } : {}),
      ...(hint?.enabledWhen ? { enabledWhen: hint.enabledWhen } : {}),
      ...(hint?.advanced !== undefined ? { advanced: hint.advanced } : {}),
      ...(hint?.options ? { options: hint.options } : {}),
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
  return controls;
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

const functions = [...unique.values()].sort((a, b) =>
  a.name.localeCompare(b.name) || String(a.symbol).localeCompare(String(b.symbol)),
).map((item) => {
  const [source, symbol] = (item.symbol ?? "#").split("#");
  const candidates = (contractByImplementation.get(source + "#" + symbol) ?? [])
    .filter((contract) => contract.name === item.name);
  const contract = candidates.length === 1 ? candidates[0] : null;
  const overloads = item.overloads.map((signature) => {
    const matchingContractOverloads = (contract?.overloads ?? []).filter((candidate) =>
      candidate.arguments.length === signature.parameters.length &&
      candidate.arguments.every((argument, index) =>
        argument.id === signature.parameters[index]?.name && argument.position === index + 1));
    const contractOverload = matchingContractOverloads.length === 1 ? matchingContractOverloads[0] : null;
    const hints = contractOverload
      ? contract.controls.filter((control) => {
          const path = typeof control.argument === "string" ? control.argument : null;
          return path && contractOverload.arguments.some((argument) =>
            path === argument.id || path.startsWith(argument.id + "."));
        })
      : [];
    const generatedControls = flattenControls(
      signature.parameters.map(makeParameter),
      contractOverload?.arguments ?? [],
      hints,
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
      parameters: signature.parameters.map(makeParameter),
      returnType: signature.returnType,
      signature: signature.text,
      handAuthoredUiHints: hints,
      contractArguments: contractOverload?.arguments ?? [],
      controls,
      controlExclusions: excludedPaths,
      contractOverloadId: contractOverload?.id ?? null,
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
