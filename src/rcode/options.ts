// Options and calls written in R, shared by the functions of rCode (briefs/r-code-1.51.ja.md).
//
// Written for rStats.js (no ported code).

import { isRef, isVector, rArg, rCall, rName, rScalar, rString, rVector } from "./text.js";
import type { Draft } from "./types.js";

/** The options object; undefined where the draft refuses it */
export const optionsOf = (given: unknown, draft: Draft): Record<string, unknown> | undefined =>
  isRef(given) || (given !== undefined && (typeof given !== "object" || given === null || isVector(given)))
    ? draft.refuse("form", "the options must be an object")
    : ((given ?? {}) as Record<string, unknown>);

/** An option that is a number, as a named argument; "" when it is not given, undefined where the draft refuses it */
export function numberOption(options: Record<string, unknown>, key: string, name: string, draft: Draft): string | undefined {
  const v = options[key];
  if (v === undefined) return "";
  if (!isRef(v) && (typeof v !== "number" || Number.isNaN(v))) return draft.refuse("value", `'${key}' must be a number`, { option: key });
  return rArg(name, rScalar(v));
}

/** An option that is one of some strings, as numberOption */
export function choiceOption(options: Record<string, unknown>, key: string, choices: readonly string[], draft: Draft, name = key): string | undefined {
  const v = options[key];
  if (v === undefined) return "";
  if (isRef(v)) return rArg(name, v.text);
  if (typeof v !== "string" || !choices.includes(v)) return draft.refuse("value", `unknown '${key}'`, { option: key });
  return rArg(name, rString(v));
}

/** An option that is true or false, as numberOption */
export function booleanOption(options: Record<string, unknown>, key: string, name: string, draft: Draft): string | undefined {
  const v = options[key];
  if (v === undefined) return "";
  if (typeof v !== "boolean") return draft.refuse("value", `'${key}' must be true or false`, { option: key });
  return rArg(name, rScalar(v));
}

/**
 * The value in full of an option that is one of some strings or an unambiguous abbreviation, the first where it is not
 * given; undefined where the draft refuses it. Not an R expression: whether R agrees depends on the value.
 */
export function chosen<T extends string>(options: Record<string, unknown>, key: string, choices: readonly T[], draft: Draft): T | undefined {
  const v = options[key];
  if (v === undefined) return choices[0];
  const exact = choices.find((c) => c === v);
  if (exact !== undefined) return exact;
  const hits = typeof v === "string" && v !== "" ? choices.filter((c) => c.startsWith(v)) : [];
  return hits.length === 1 ? hits[0] : draft.refuse("value", `'${key}' must be one of ${choices.map((c) => `"${c}"`).join(", ")}, as a string`, { option: key });
}

/** The value of an option that is exactly one of some strings; not an R expression, as chosen */
export function exactly<T extends string>(options: Record<string, unknown>, key: string, choices: readonly T[], draft: Draft): T | undefined {
  const v = options[key];
  return v === undefined ? choices[0] : (choices.find((c) => c === v) ?? draft.refuse("value", `'${key}' must be one of ${choices.map((c) => `"${c}"`).join(", ")}, as a string`, { option: key }));
}

/** The call, or undefined when an argument was refused; arguments not given ("") are left out */
export const callOf = (fn: string, args: readonly (string | undefined)[]): string | undefined =>
  args.includes(undefined) ? undefined : rCall(fn, args.filter((a) => a !== ""));

export const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v) && !isRef(v);

/** Weights or an offset: the name of a column, an array or an R expression */
export const rowValuesCode = (v: unknown): string => (typeof v === "string" ? rName(v) : rVector(v));

/** The option contrasts of a model, as numberOption */
export function contrastsOption(contrasts: unknown, names: ReadonlySet<string>, draft: Draft): string | undefined {
  if (contrasts === undefined) return "";
  if (isRef(contrasts)) return rArg("contrasts", contrasts.text);
  if (!isObject(contrasts) || !Object.values(contrasts).every((c) => isRef(c) || names.has(c as string))) {
    return draft.refuse("value", "the contrasts must be an object, the name of a contrast per variable", { option: "contrasts" });
  }
  return rArg("contrasts", rCall("list", Object.entries(contrasts).map(([name, c]) => rArg(rName(name), rScalar(c)))));
}

const NA_ACTIONS: Record<string, string> = { omit: "na.omit", exclude: "na.exclude", fail: "na.fail" };

/** The option naAction of a model, as numberOption */
export function naActionOption(naAction: unknown, draft: Draft): string | undefined {
  if (naAction === undefined) return "";
  if (isRef(naAction)) return rArg("na.action", naAction.text);
  if (typeof naAction !== "string" || !Object.hasOwn(NA_ACTIONS, naAction)) return draft.refuse("value", "unknown naAction", { option: "naAction" });
  return rArg("na.action", NA_ACTIONS[naAction]!);
}
