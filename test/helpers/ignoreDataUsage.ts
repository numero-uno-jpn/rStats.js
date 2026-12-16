// 1.46.0 (b): every test, fit and result made from a fit carries the field dataUsage (src/internal/dataUsage.ts). The
// tests written before it compare whole results with objects that do not have it (toEqual, toStrictEqual). A test file
// that imports this module compares such objects as if the field were absent where only one side has it; where both
// sides have it, it is compared as any field. The results' values are unchanged: only the comparison is.
//
// Written for rStats.js (1.46.0), no ported code.
import { expect } from "vitest";

/** Whether a value is a plain object (not an array, a typed array, a Map or a Set) with an own field dataUsage */
function hasUsage(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v) && !ArrayBuffer.isView(v) && Object.hasOwn(v, "dataUsage");
}

/** A shallow copy without the field dataUsage */
function without(v: Record<string, unknown>): Record<string, unknown> {
  const { dataUsage: _, ...rest } = v;
  return rest;
}

expect.addEqualityTesters([
  function ignoreDataUsage(this: { equals: (a: unknown, b: unknown, testers?: unknown[]) => boolean }, a: unknown, b: unknown, testers: unknown[]) {
    if (hasUsage(a) === hasUsage(b)) return undefined;
    return this.equals(hasUsage(a) ? without(a) : a, hasUsage(b) ? without(b) : b, testers);
  },
]);
