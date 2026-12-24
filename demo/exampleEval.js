// The evaluation of the demo's examples, shared by the page (demo/examples.js, when no worker can be used) and the
// worker (demo/exampleWorker.js): the library merged as the demo uses it, and one example run to a list of numbers.
// No DOM and no i18n here: an error that needs words is returned as an i18n key, translated by the page.
import { describeArgs } from "./inputStats.js";

/**
 * The functions of the library and its area files, as one object (the demo's ctx.lib): the area files' names over
 * the main file's, and setSeed seeding both generators (the area files share a generator of their own, apart from
 * dist/rstats.js's; mediate in causal.js draws from it)
 */
export function mergeLib(lib, areas, areaRandom) {
  return {
    ...lib,
    ...Object.assign({}, ...areas),
    ...(typeof areaRandom?.setSeed === "function" ? { setSeed: (seed) => { areaRandom.setSeed(seed); return lib.setSeed(seed); } } : {}),
  };
}

/** A returned value as numbers (nested arrays and typed arrays); null when it is not numeric */
function flatten(v) {
  if (typeof v === "number") return [v];
  if (typeof v === "boolean") return [Number(v)];
  if (ArrayBuffer.isView(v)) return Array.from(v);
  if (Array.isArray(v)) {
    const out = [];
    for (const x of v) {
      const f = flatten(x);
      if (f === null) return null;
      out.push(...f);
    }
    return out;
  }
  return null;
}

/**
 * A function that runs examples with the library's functions in scope, and the variables of `vars` beside them (the
 * columns `d` of an example's dataset, demo/datasetSource.js)
 */
export function makeRunner(lib) {
  const names = Object.keys(lib);
  const fns = names.map((n) => lib[n]);
  /** { value: number[] } or { jsError: string } or { jsErrorKey: i18n key } */
  return (js, vars = {}) => {
    try {
      const value = flatten(new Function(...names, ...Object.keys(vars), `return (${js});`)(...fns, ...Object.values(vars)));
      return value === null ? { jsErrorKey: "cmp.notNumeric" } : { value };
    } catch (e) {
      return { jsError: `${e?.name ?? "Error"}: ${e?.message ?? e}` };
    }
  };
}

// ---------- the [Run] button of the code blocks (demo/runModal.js) ----------

/** The `const { a, b } = await import("url");` lines of the demo's code: the names are already in scope here */
const IMPORT_LINE = /^[ \t]*(?:const|let|var)\s*\{[^}]*\}\s*=\s*await\s+import\(\s*(["'`])[^"'`]*\1\s*\)\s*;?[ \t]*$/gm;
const installed = new Set();

/**
 * The fields of results that hold the state later functions need (formula information, residual inputs, ...): the
 * library's STATE_FIELDS (src/internal/fitState.ts; test/fitState.test.ts checks that the two lists agree). They are
 * for the functions, not the reader: the demo shows a result without them, as format() does, and does not post them.
 */
export const STATE_FIELDS = new Set([
  "formulaInfo", "formulaState", "fitOptions", "inputRowCount", "usedRows", "weightExponent",
  "survInfo", "logBfitj", "residualInputs", "coxFrame", "varUnits", "coxZphData", "formulaParts", "numericState", "waldState",
  "clmState", "clmmState", "polrCovariance", "standardErrors", "loessState",
  "scaledTable", "strataState", "summaryWarnings", "scaledVcov",
  "refitInputs", "mhTables", "mvModel", "escalcMeasure",
  "rocData", "timeRocData", "scaledFit", "arScale",
]);

/**
 * A value that survives postMessage: functions, errors and cycles become { __rs } markers, the fields of STATE_FIELDS
 * are left out, the rest is copied
 */
export function sanitize(v, seen = new Set(), depth = 0) {
  if (typeof v === "function") return { __rs: "function", name: v.name || "" };
  if (v === null || typeof v !== "object") return v;
  if (ArrayBuffer.isView(v) || v instanceof ArrayBuffer || v instanceof Date) return v;
  if (seen.has(v)) return { __rs: "circular" };
  if (depth > 40) return { __rs: "deep" };
  seen.add(v);
  let out;
  if (v instanceof Error) out = { __rs: "error", name: v.name, message: v.message };
  else if (Array.isArray(v)) out = v.map((x) => sanitize(x, seen, depth + 1));
  else if (v instanceof Map) out = new Map([...v].map(([k, x]) => [sanitize(k, seen, depth + 1), sanitize(x, seen, depth + 1)]));
  else if (v instanceof Set) out = new Set([...v].map((x) => sanitize(x, seen, depth + 1)));
  else {
    out = {};
    for (const k of Object.keys(v)) {
      if (STATE_FIELDS.has(k)) continue;
      let x;
      try {
        x = v[k];
      } catch (e) {
        x = { __rs: "error", name: e?.name ?? "Error", message: String(e?.message ?? e) };
      }
      out[k] = sanitize(x, seen, depth + 1);
    }
  }
  seen.delete(v);
  return out;
}

/** A result that format lays out: an object (a test, a model, a list of values), not numbers, arrays, maps or errors */
const isResult = (v) =>
  v !== null && typeof v === "object" && !Array.isArray(v) && !ArrayBuffer.isView(v) && !(v instanceof Map || v instanceof Set || v instanceof Date || v instanceof Error || v instanceof Promise);

/** The languages of format: [code, the locale function of the library (null for English)] */
export const LOCALES = [["en", null], ["ja", "localeJa"], ["zh", "localeZh"], ["ko", "localeKo"], ["es", "localeEs"], ["de", "localeDe"], ["fr", "localeFr"], ["pt", "localePt"]];

/** The results shown one by one on the Readable tab, and the calls recorded at most */
const MAX_SHOWN = 8;
const MAX_RECORDED = 200;

/**
 * The calls of the library's functions made by the code of a [Run]: while `recording` is an array, each outermost call
 * (not those a callback of the code makes inside a function, such as integrate's integrand) that returns a result is
 * pushed with its arguments. The functions are put in scope as proxies of the library's (made once), so that their
 * properties and `new` work as before.
 */
let recording = null;
let depth = 0;
const proxies = new Map();
function recorded(name, f) {
  let p = proxies.get(f);
  if (!p) {
    p = new Proxy(f, {
      apply(target, self, args) {
        depth++;
        let v;
        try {
          v = Reflect.apply(target, self, args);
        } finally {
          depth--;
        }
        if (recording && depth === 0 && recording.length < MAX_RECORDED && isResult(v)) recording.push({ name, args, value: v });
        return v;
      },
    });
    proxies.set(f, p);
  }
  return p;
}

/**
 * The Readable tab of the [Run] modal (from 1.39.0): each result of the recorded calls (and the last value, when it is
 * a result of its own) as format prints it, in English and Japanese, with the descriptions of the data given to the
 * call (demo/inputStats.js); null when there is none or the loaded release has no format
 */
function readableOf(lib, calls, value) {
  if (typeof lib.format !== "function") return null;
  const items = isResult(value) && !calls.some((c) => c.value === value) ? [...calls, { name: null, args: [], value }] : calls;
  const entries = [];
  for (const c of items.slice(0, MAX_SHOWN)) {
    try {
      // the text in every language the loaded release has (Japanese from 1.39.0, the other six from 1.40.0), as text
      // and as Markdown: the modal switches between them without running the code again
      const out = {};
      for (const [lang, fn] of LOCALES) {
        if (fn !== null && typeof lib[fn] !== "function") continue;
        const locale = fn === null ? {} : { locale: lib[fn]() };
        out[`${lang}|text`] = lib.format(c.value, locale);
        out[`${lang}|markdown`] = lib.format(c.value, { ...locale, as: "markdown" });
      }
      entries.push({
        name: c.name,
        out,
        en: out["en|text"],
        ja: out["ja|text"] ?? null,
        // the hints for the programmer (from 1.40.1 outside format's text, in English): shown under the text
        hints: typeof lib.toBlocks === "function" ? lib.toBlocks(c.value).flatMap((b) => (b.type === "note" && b.developer === true && typeof b.text === "string" ? [b.text] : [])) : [],
        inputs: describeArgs(c.args),
      });
    } catch {
      // a result format cannot lay out: left out
    }
  }
  return entries.length ? { entries, more: items.length - Math.min(items.length, MAX_SHOWN) } : null;
}

/**
 * Runs code as it would run pasted into a console that has the library's functions in scope: statements, then the value
 * of the last expression is the result (a global eval, whose completion value that is). The import lines of the demo's
 * code are dropped (the names are in scope already); `vars` are globals during the run (the texts a sample dataset's
 * load line fetched, already replaced in the code by their names). Returns { ok: true, value, readable, logs, ms } or { ok: false,
 * name, message, logs, ms }; the value can be posted (sanitize), readable is readableOf's.
 */
export function runCode(lib, code, vars = {}) {
  for (const n of Object.keys(lib)) {
    if (installed.has(n) || !(n in globalThis)) {
      globalThis[n] = typeof lib[n] === "function" ? recorded(n, lib[n]) : lib[n];
      installed.add(n);
    }
  }
  // the texts fetched before the run (resolveFetches in demo/datasetSource.js), as globals the code reads
  for (const [k, v] of Object.entries(vars)) globalThis[k] = v;
  const logs = [];
  const saved = {};
  for (const m of ["log", "info", "warn", "error", "debug"]) {
    saved[m] = console[m];
    console[m] = (...a) => {
      if (logs.length < 200) logs.push({ level: m, text: a.map((x) => (typeof x === "string" ? x : safeString(x))).join(" ") });
    };
  }
  recording = [];
  depth = 0;
  const t0 = performance.now();
  try {
    const src = code.replace(IMPORT_LINE, "");
    const trimmed = src.trim();
    let value;
    try {
      value = (0, eval)(trimmed.startsWith("{") && trimmed.endsWith("}") ? `(${trimmed})` : src);
    } catch (e) {
      if (!(e instanceof SyntaxError) || !trimmed.startsWith("{")) throw e;
      value = (0, eval)(src);
    }
    const ms = performance.now() - t0;
    const calls = recording;
    recording = null;
    return { ok: true, value: sanitize(value), readable: readableOf(lib, calls, value), logs, ms };
  } catch (e) {
    return { ok: false, name: e?.name ?? "Error", message: String(e?.message ?? e), logs, ms: performance.now() - t0 };
  } finally {
    for (const [m, f] of Object.entries(saved)) console[m] = f;
    for (const k of Object.keys(vars)) delete globalThis[k];
    recording = null;
  }
}

function safeString(x) {
  try {
    return typeof x === "object" && x !== null ? JSON.stringify(sanitize(x)) : String(x);
  } catch {
    return String(x);
  }
}
