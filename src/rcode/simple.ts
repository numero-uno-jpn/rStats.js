// Functions of rCode whose arguments and options go into the R call one by one: a table entry each says where, and what
// kind of value is allowed (briefs/r-code-1.51.ja.md).
//
// Written for rStats.js (no ported code).

import { sampleCode } from "./data.js";
import { isObject, optionsOf } from "./options.js";
import { matrixCode } from "./tables.js";
import { isRef, isVector, rArg, rCall, rScalar, rString, rVector } from "./text.js";
import type { Draft, RCodeFunction, RCodeNoteCode } from "./types.js";

/**
 * A kind of value. "number"; "numbers": one or an array; "sample": an array of numbers; "vector": an array of any plain
 * values, "values": one or an array of them; "scalar": one plain value; "matrix": an array of rows; "table": a matrix
 * or an array of numbers; "boolean"; "string"; "fit": only an R expression; an array of strings: one of them
 */
export type Kind = "number" | "numbers" | "sample" | "vector" | "values" | "scalar" | "matrix" | "table" | "boolean" | "string" | "fit" | readonly string[];

export interface Argument {
  kind: Kind;
  /** R's name of it; without one it goes by its place */
  name?: string;
  optional?: boolean;
  /** Rewrites the code of the value: `1 - x`, `x + 1` */
  code?: (code: string, value: unknown) => string;
}

export interface SimpleSpec {
  /** The R function, "package::function" */
  r: string;
  args: readonly (Kind | Argument)[];
  options?: Readonly<Record<string, Argument | { refused: string; code?: "option" | "not-in-r" | "different-in-r"; difference?: string }>>;
  nullable?: readonly string[];
  /** Arguments always written, after the others: "exact = FALSE" */
  always?: readonly string[];
  /** Packages needed besides the function's own */
  packages?: readonly string[];
  setup?: readonly string[];
  notes?: readonly { code?: RCodeNoteCode; message: string; difference?: string; option?: string }[];
  /** Further checks and notes; false where it refused */
  check?: (args: readonly unknown[], options: Record<string, unknown>, draft: Draft) => boolean | undefined;
  /** Rewrites the call: (call) => `${call}$p.value` */
  wrap?: (call: string, options: Record<string, unknown>) => string;
}

const isPlain = (v: unknown): boolean => v === null || ["number", "string", "boolean", "undefined"].includes(typeof v);

/** A value of a kind as R code; undefined where the draft refuses it */
export function kindCode(v: unknown, kind: Kind, what: string, draft: Draft, option?: string): string | undefined {
  const no = (message: string): undefined => draft.refuse("value", `'${what}' ${message}`, option === undefined ? {} : { option });
  if (isRef(v)) return v.text;
  if (typeof kind !== "string") {
    const hits = typeof v === "string" ? kind.filter((k) => k === v) : [];
    const near = typeof v === "string" && v !== "" ? kind.filter((k) => k.startsWith(v)) : [];
    const hit = hits[0] ?? (near.length === 1 ? near[0] : undefined);
    return hit === undefined ? no(`must be one of ${kind.map((k) => `"${k}"`).join(", ")}`) : rString(hit);
  }
  switch (kind) {
    case "number":
      return typeof v === "number" ? rScalar(v) : no("must be a number or an R expression");
    case "numbers":
      return typeof v === "number" ? rScalar(v) : sampleCode(v, what, draft);
    case "sample":
      return sampleCode(v, what, draft);
    case "vector":
      return isVector(v) && Array.prototype.every.call(v, isPlain) ? rVector(v) : no("must be an array of numbers, strings or booleans, or an R expression");
    case "values":
      if (isVector(v)) return kindCode(v, "vector", what, draft, option);
      return isPlain(v) ? rScalar(v) : no("must be a number, a string, a boolean or an array of them");
    case "scalar":
      return isPlain(v) ? rScalar(v) : no("must be a number, a string or a boolean");
    case "matrix":
      return matrixCode(v, draft, `'${what}'`, () => true)?.code;
    case "table":
      return isVector(v) && v.length > 0 && isVector(v[0]) ? matrixCode(v, draft, `'${what}'`, () => true)?.code : sampleCode(v, what, draft);
    case "boolean":
      return typeof v === "boolean" ? rScalar(v) : no("must be true or false");
    case "string":
      return typeof v === "string" ? rString(v) : no("must be a string");
    default:
      return draft.refuse("form", `'${what}' must be an R expression, the name of the object in R, as in ref("fit")`);
  }
}

const argumentOf = (a: Kind | Argument): Argument => (typeof a === "object" && "kind" in a ? a : { kind: a as Kind });

/** The entry of a function from its specification; its options come after the arguments */
export function simple(spec: SimpleSpec): RCodeFunction & { arity: number } {
  const list = spec.args.map(argumentOf);
  const options = spec.options ?? {};
  const required = list.filter((a) => a.optional !== true).length;
  const hasOptions = Object.keys(options).length > 0;
  // (an optional argument may be left out, the options in its place: f(x, options))
  const optionsAt = (args: readonly unknown[]): number => {
    for (let i = required; i < list.length; i++) if (isObject(args[i])) return i;
    return list.length;
  };
  return {
    arity: list.length + (hasOptions ? 1 : 0),
    options: Object.fromEntries(Object.entries(options).map(([k, o]) => [k, "refused" in o ? "refused" : "written"])),
    ...(spec.nullable === undefined ? {} : { nullable: spec.nullable }),
    ...(hasOptions ? { optionsAt } : {}),
    write(args, draft) {
      const at = hasOptions ? optionsAt(args) : list.length;
      const given = optionsOf(args[at], draft);
      if (given === undefined) return undefined;
      const out: (string | undefined)[] = [];
      const add = (v: unknown, a: Argument, what: string, option?: string): void => {
        const code = v === null && option !== undefined ? "NULL" : kindCode(v, a.kind, what, draft, option);
        const text = code === undefined || a.code === undefined ? code : a.code(code, v);
        out.push(text === undefined || a.name === undefined ? text : rArg(a.name, text));
      };
      list.forEach((a, i) => {
        const v = i < at ? args[i] : undefined;
        if (v === undefined && a.optional === true) return;
        // (an argument by place after one left out needs its name)
        add(v, a, a.name ?? `argument ${i + 1}`);
      });
      for (const [key, o] of Object.entries(options)) {
        if (given[key] === undefined) continue;
        if ("refused" in o) draft.refuse(o.code ?? "option", o.refused, { option: key, ...(o.difference === undefined ? {} : { difference: o.difference }) });
        else add(given[key], o, key, key);
      }
      if (spec.check?.(args, given, draft) === false || out.includes(undefined) || draft.unsupported.length > 0) return undefined;
      const colon = spec.r.indexOf("::");
      if (colon > 0) draft.packages.add(spec.r.slice(0, colon));
      for (const p of spec.packages ?? []) draft.packages.add(p);
      draft.setup.push(...(spec.setup ?? []));
      for (const { code = "different-in-r", message, ...more } of spec.notes ?? []) draft.note(code, message, more);
      const call = rCall(spec.r, [...(out as string[]), ...(spec.always ?? [])]);
      return spec.wrap === undefined ? call : spec.wrap(call, given);
    },
  };
}

/** Options that are true or false, or numbers, under R's names */
export const flag = (name: string): Argument => ({ kind: "boolean", name });
export const num = (name: string, code?: (code: string) => string): Argument => ({ kind: "number", name, ...(code === undefined ? {} : { code }) });
export const oneOf = (name: string, ...choices: string[]): Argument => ({ kind: choices, name });

/** A function that always refuses */
export const none = (arity: number, options: readonly string[], message: string, more: { code?: "not-in-r" | "different-in-r" | "form"; difference?: string } = {}): RCodeFunction & { arity: number } => ({
  arity,
  options: Object.fromEntries(options.map((o) => [o, "refused" as const])),
  write: (_args, draft) => draft.refuse(more.code ?? "not-in-r", message, more.difference === undefined ? {} : { difference: more.difference }),
});
