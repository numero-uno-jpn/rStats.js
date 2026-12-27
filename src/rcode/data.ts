// Samples, group labels and columns written in R, shared by the tests of rCode (briefs/r-code-1.51.ja.md).
//
// Written for rStats.js (no ported code).

import { naLabels } from "../internal/missing.js";
import { compareCodePoints } from "../models/modelFrame.js";
import { FRAME_ARGUMENTS, modelFrameCode, namesAllowed, type FrameOptions, type ModelFrameCode } from "./frame.js";
import { isObject } from "./options.js";
import { kindCode } from "./simple.js";
import { isRef, isVector, rArg, rCall, rName, rScalar, ref, rVector } from "./text.js";
import type { Draft } from "./types.js";

export const LEVEL_ORDER = "where these labels hold strings, R sorts them by its locale, rStats.js by code point: the order of the groups can differ. Give their levels to fix the order.";

/** A note where labels written as they are can come in another order in the locale of R */
export function noteLocale(labels: readonly unknown[], variables: string[], draft: Draft): void {
  const strings = [...new Set(labels.flatMap((l) => (isVector(l) ? Array.from(l) : [])).filter((l): l is string => typeof l === "string"))].sort(compareCodePoints);
  const other = [...strings].sort((a, b) => a.localeCompare(b, "en"));
  if (labels.some(isRef) || strings.some((l, i) => l !== other[i])) draft.note("level-order", ORDER, { variables, difference: "D0450" });
}
const ORDER = "R sorts these labels by its locale, rStats.js by code point: the results can come in another order, with another reference. In R, Sys.setlocale(\"LC_COLLATE\", \"C\") gives the order of rStats.js.";

/** A sample of numbers (missing ones allowed), or an R expression; undefined where the draft refuses it */
export function sampleCode(x: unknown, name: string, draft: Draft): string | undefined {
  if (isRef(x)) return x.text;
  if (!isVector(x)) return draft.refuse("form", `'${name}' must be an array of numbers or an R expression`);
  if (Array.prototype.some.call(x, (v: unknown) => typeof v !== "number" && v !== null && v !== undefined)) return draft.refuse("value", `'${name}' must hold numbers only`);
  return rVector(x);
}

/** (an empty string is a label of its own, but among numbers: naLabels) */
export const isMissing = (v: unknown): boolean => v === null || v === undefined || (typeof v === "number" && Number.isNaN(v));

/**
 * Group labels as a factor. Labels written out have their levels in the order of rStats.js (strings by code point),
 * whatever the locale of R; those behind an R expression get a note. `levels` is the option of that name, `{ g: [...] }`.
 */
export function groupCode(g: unknown, levels: unknown, draft: Draft, name = "g"): string | undefined {
  const given = levels === undefined ? undefined : isObject(levels) ? levels[name] : null;
  if (given === null || (given !== undefined && !isVector(given))) return draft.refuse("value", `the levels must be given as an object, { ${name}: [...] }`, { option: "levels" });
  if (isRef(g)) {
    // (a level without observations has no group in rStats.js)
    if (given !== undefined) return rCall("droplevels", [rCall("factor", [g.text, rArg("levels", rVector(given))])]);
    draft.note("level-order", LEVEL_ORDER, { variables: [g.text], difference: "D0450" });
    return rCall("factor", [g.text]);
  }
  if (!isVector(g)) return draft.refuse("form", `'${name}' must be an array of labels or an R expression`);
  const labels = Array.from(naLabels(g), (v) => (isMissing(v) ? null : v));
  const present = labels.filter((v) => v !== null);
  const types = new Set(present.map((v) => typeof v));
  if (types.size !== 1) return draft.refuse("value", `'${name}' must hold labels of one type`);
  if (given !== undefined) {
    const texts = new Set(present.map(String));
    const order = Array.from(given);
    if (present.some((v) => !order.some((l) => String(l) === String(v)))) return draft.refuse("value", `'${name}' has a label that is not among the levels`, { option: "levels" });
    return rCall("factor", [rVector(labels), rArg("levels", rVector(order.filter((l) => texts.has(String(l)))))]);
  }
  if (!types.has("string")) return rCall("factor", [rVector(labels)]);
  return rCall("factor", [rVector(labels), rArg("levels", rVector([...new Set(present as string[])].sort(compareCodePoints)))]);
}

/** Labels as they are, but strings as a factor in the order of rStats.js; those behind an R expression get a note */
export function orderedCode(v: unknown, name: string, draft: Draft): string | undefined {
  if (isRef(v)) draft.note("level-order", LEVEL_ORDER, { variables: [v.text], difference: "D0450" });
  return isVector(v) && Array.prototype.some.call(v, (l: unknown) => typeof l === "string" && l !== "") ? groupCode(v, undefined, draft, name) : kindCode(v, "vector", name, draft);
}

/** The columns of a data frame, strings as factors in the order of rStats.js */
export const factorColumns = (data: Record<string, unknown>): Record<string, unknown> =>
  Object.fromEntries(Object.entries(data).map(([name, c]) => {
    const labels = isVector(c) ? Array.from(c) : [];
    const strings = labels.filter((l): l is string => typeof l === "string");
    if (!strings.some((l) => l !== "") || labels.some((l) => typeof l === "number" || typeof l === "boolean")) return [name, c];
    return [name, ref(rCall("factor", [rVector(labels), rArg("levels", rVector([...new Set(strings)].sort(compareCodePoints)))]))];
  }));

/**
 * The columns of long data that a function names by its options, as a data frame: an R expression as it is, or the
 * columns written out.
 */
export function columnsCode(data: unknown, names: readonly string[], draft: Draft): string | undefined {
  if (isRef(data)) return data.text;
  if (!isObject(data)) return draft.refuse("form", "the data must be an object of columns or an R expression (ref)");
  const absent = names.find((name) => !Object.hasOwn(data, name));
  if (absent !== undefined) return draft.refuse("value", `the data have no column '${absent}'`);
  const reserved = names.find((name) => FRAME_ARGUMENTS.has(name));
  if (reserved !== undefined) return draft.refuse("value", `a column named '${reserved}' cannot be written in data.frame()`);
  const lengths = new Set(names.map((name) => data[name]).filter(isVector).map((c) => c.length));
  if (lengths.size > 1) return draft.refuse("value", "the columns of the data differ in length");
  const written = names.map((name) => rArg(rName(name), rVector(naLabels(data[name]))));
  if (names.some((name) => rName(name) !== name)) written.push(rArg("check.names", rScalar(false)));
  return rCall("data.frame", written);
}

const PAIR = /^\s*Pair\(\s*([\p{L}.][\p{L}\p{N}._]*)\s*,\s*([\p{L}.][\p{L}\p{N}._]*)\s*\)\s*~\s*1\s*$/u;

/** The formula and the data of a test: those of a model, or the pairs "Pair(a, b) ~ 1" */
export function testFrameCode(formula: string, data: unknown, options: FrameOptions, draft: Draft): ModelFrameCode | undefined {
  const pair = PAIR.exec(formula);
  if (pair === null) return modelFrameCode(formula, data, options, draft);
  const names = [pair[1]!, pair[2]!];
  if (options.levels !== undefined) return draft.refuse("option", "'levels' has no meaning for pairs", { option: "levels" });
  if (!namesAllowed(names, draft)) return undefined;
  const frame = columnsCode(data, [...new Set(names)], draft);
  return frame === undefined ? undefined : { formula: `Pair(${names.join(", ")}) ~ 1`, data: frame };
}

const BLOCKS = /^\s*([\p{L}.][\p{L}\p{N}._]*)\s*~\s*([\p{L}.][\p{L}\p{N}._]*)\s*\|\s*([\p{L}.][\p{L}\p{N}._]*)\s*$/u;

/** The formula "y ~ treatment | block" and its data */
export function blocksFrameCode(formula: string, data: unknown, draft: Draft): (ModelFrameCode & { names: string[] }) | undefined {
  const parts = BLOCKS.exec(formula);
  if (parts === null) return draft.refuse("formula", "the formula must be of the form y ~ w | b, with names of columns");
  const names = parts.slice(1);
  if (!namesAllowed(names, draft)) return undefined;
  const frame = columnsCode(data, [...new Set(names)], draft);
  return frame === undefined ? undefined : { formula: `${names[0]} ~ ${names[1]} | ${names[2]}`, data: frame, names };
}
