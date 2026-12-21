// What the comparisons with R on random and real inputs reach (1.35.1, briefs/check-1.35.1.ja.md section 2;
// scripts/fuzz-coverage.mjs counts it): every export compared with R that has a counterpart in R, every key of its
// options and every value of a key whose type lists its values must be reached by a case of the fixtures fuzz135 and
// fuzz1351, or be exempt with its reason (briefs/check-1.35.1/exempt.json); so must every pair of levels of two factors
// of a function (its option keys and input axes) and every triple of the groups of keys that share a condition in its
// source (briefs/check-1.35.1.ja.md section 2.1; scripts/fuzz-factors.mjs). Until 1.35.1 is done, the uncovered items
// of briefs/check-1.35.1/todo.json are allowed (`node scripts/fuzz-coverage.mjs --write-todo`); an item covered since
// must leave that list, and an uncovered item not in it fails. With todo.json empty, this is the condition of the
// release: nothing uncovered.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
// @ts-expect-error: a JavaScript module of the repository's scripts
import { TODO, coverage, todoKeys } from "../scripts/fuzz-coverage.mjs";

interface Lists {
  functions: string[];
  options: string[];
  values: string[];
  pairs: string[];
  triples: string[];
}
const KINDS = ["functions", "options", "values", "pairs", "triples"] as const;

describe("the coverage of the comparisons with R on random and real inputs", () => {
  const cov = coverage();
  const now = todoKeys(cov) as Lists;
  const todo = JSON.parse(readFileSync(new URL(`../${TODO as string}`, import.meta.url), "utf8")) as Record<keyof Lists, unknown>;
  // items as "fn", "fn key", "fn key value"; pairs and triples as "fn count hash"
  const toList = (x: unknown): string[] =>
    Array.isArray(x)
      ? x.map((e) => (Array.isArray(e) ? e.join(" ") : String(e)))
      : Object.entries((x ?? {}) as Record<string, [number, string]>).map(([fn, [n, h]]) => `${fn} ${n} ${h}`);
  const allowed = Object.fromEntries(KINDS.map((k) => [k, toList(todo[k])])) as unknown as Lists;

  it("reads every case, map and exempt item", () => {
    expect(cov.problems).toEqual([]);
  });

  // a function's pairs or triples count as one item (its count and the hash of their list): any change is a new item
  // and a stale one, and node scripts/fuzz-coverage.mjs --list <fn> shows what is open
  for (const kind of KINDS) {
    it(`leaves no ${kind} uncovered beyond the todo list`, () => {
      const listed = new Set(allowed[kind]);
      expect(now[kind].filter((x) => !listed.has(x)), `uncovered ${kind} not in ${TODO as string}`).toEqual([]);
    });
    it(`has no ${kind} in the todo list that are covered or exempt now`, () => {
      const open = new Set(now[kind]);
      expect(allowed[kind].filter((x) => !open.has(x)), `items of ${TODO as string} to take out (node scripts/fuzz-coverage.mjs --write-todo)`).toEqual([]);
    });
  }
});
