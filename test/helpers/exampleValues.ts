// The values of the doc examples: every exported function's @example blocks run with every export in scope, and the
// value of each statement (an expression, or the variable a declaration names) kept. For test/formatAll.test.ts,
// which formats them all.
import { transformSync } from "esbuild";
import { fileURLToPath } from "node:url";
import * as Causal from "../../src/entries/causal.js";
import * as Emmeans from "../../src/entries/emmeans.js";
import * as Format from "../../src/entries/format.js";
import * as Locales from "../../src/entries/locales.js";
import * as Io from "../../src/entries/io.js";
import * as Mixed from "../../src/entries/mixed.js";
import * as Multivariate from "../../src/entries/multivariate.js";
import * as Plot from "../../src/entries/plot.js";
import * as RCode from "../../src/entries/r-code.js";
import * as Regression from "../../src/entries/regression.js";
import * as Smoothing from "../../src/entries/smoothing.js";
import * as Timeseries from "../../src/entries/timeseries.js";
import * as R from "../../src/index.js";
import { collectFunctions, exampleBlocks } from "./docComments.js";

const scope: Record<string, unknown> = { ...R, ...Mixed, ...Regression, ...Multivariate, ...Timeseries, ...Smoothing, ...Causal, ...Plot, ...Emmeans, ...Io, ...Format, ...Locales, ...RCode };
const names = Object.keys(scope);
const values = names.map((n) => scope[n]);

/** Top-level statements of example code (split at semicolons outside brackets, strings and comments) */
function statements(code: string): string[] {
  const out: string[] = [];
  let cur = "";
  let depth = 0;
  for (let i = 0; i < code.length; i++) {
    const c = code[i]!;
    if (c === '"' || c === "'" || c === "`") {
      let j = i + 1;
      while (j < code.length && code[j] !== c) j += code[j] === "\\" ? 2 : 1;
      cur += code.slice(i, j + 1);
      i = j;
      continue;
    }
    if (c === "/" && code[i + 1] === "/") {
      const j = code.indexOf("\n", i);
      i = (j < 0 ? code.length : j) - 1;
      continue;
    }
    if ("([{".includes(c)) depth++;
    if (")]}".includes(c)) depth--;
    if (c === ";" && depth === 0) {
      if (cur.trim() !== "") out.push(cur.trim());
      cur = "";
      continue;
    }
    cur += c;
  }
  if (cur.trim() !== "") out.push(cur.trim());
  return out;
}

/** The values of the statements of one example block (those before an error, if one is thrown, and the error) */
export function blockValues(block: string): { values: unknown[]; error?: string } {
  const out: unknown[] = [];
  let js = "";
  for (const s of statements(block)) {
    const decl = /^(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*(?::[^=]+)?=/.exec(s);
    if (decl !== null) js += `${s};\n__v(${decl[1]});\n`;
    else if (/^(?:const|let|var|function|class|if|for|while|import|export)\b/.test(s)) js += `${s};\n`;
    else js += `__v((${s}));\n`;
  }
  try {
    // (plain JavaScript runs as it is; only TypeScript goes through esbuild, whose service stops under the x86_64
    // emulation of scripts/linux-test.sh)
    let fn: (...a: unknown[]) => void;
    try {
      fn = new Function(...names, "__v", `{\n${js}\n}`) as typeof fn;
    } catch (err) {
      if (!(err instanceof SyntaxError)) throw err;
      fn = new Function(...names, "__v", `{\n${transformSync(js, { loader: "ts" }).code}\n}`) as typeof fn;
    }
    fn(...values, (v: unknown) => out.push(v));
  } catch (err) {
    // (an example that throws keeps the values before the error)
    return { values: out, error: String(err) };
  }
  return { values: out };
}

/** Every exported function with the values of its examples (and the errors of the blocks that threw) */
export function exampleValues(): { name: string; blocks: number; values: unknown[]; errors: string[] }[] {
  const root = fileURLToPath(new URL("../..", import.meta.url));
  return collectFunctions(root).map((f) => {
    const runs = f.comments.flatMap(exampleBlocks).map(blockValues);
    return { name: f.name, blocks: runs.length, values: runs.flatMap((r) => r.values), errors: runs.flatMap((r) => (r.error !== undefined ? [r.error] : [])) };
  });
}
