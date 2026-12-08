// The evaluation of the demo's examples, shared by the page (demo/examples.js, when no worker can be used) and the
// worker (demo/exampleWorker.js): the library merged as the demo uses it, and one example run to a list of numbers.
// No DOM and no i18n here: an error that needs words is returned as an i18n key, translated by the page.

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

/** A function that runs examples with the library's functions in scope */
export function makeRunner(lib) {
  const names = Object.keys(lib);
  const fns = names.map((n) => lib[n]);
  /** { value: number[] } or { jsError: string } or { jsErrorKey: i18n key } */
  return (js) => {
    try {
      const value = flatten(new Function(...names, `return (${js});`)(...fns));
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

/** A value that survives postMessage: functions, errors and cycles become { __rs } markers, the rest is copied */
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

/**
 * The result as format prints it (rStats.js/format, from 1.39.0), in English and Japanese, for the [Run] modal's
 * "Readable" tab: only for an object (a test, a model, a list of values), not for numbers, arrays, maps or errors; null
 * when the loaded release has no format or format throws
 */
function readableText(lib, value) {
  if (typeof lib.format !== "function" || value === null || typeof value !== "object") return null;
  if (Array.isArray(value) || ArrayBuffer.isView(value) || value instanceof Map || value instanceof Set || value instanceof Date || value instanceof Error) return null;
  try {
    return { en: lib.format(value), ja: typeof lib.localeJa === "function" ? lib.format(value, { locale: lib.localeJa() }) : null };
  } catch {
    return null;
  }
}

/**
 * Runs code as it would run pasted into a console that has the library's functions in scope: statements, then the value
 * of the last expression is the result (a global eval, whose completion value that is). The import lines of the demo's
 * code are dropped (the names are in scope already). Returns { ok: true, value, readable, logs, ms } or { ok: false,
 * name, message, logs, ms }; the value can be posted (sanitize), readable is readableText's.
 */
export function runCode(lib, code) {
  for (const n of Object.keys(lib)) {
    if (installed.has(n) || !(n in globalThis)) {
      globalThis[n] = lib[n];
      installed.add(n);
    }
  }
  const logs = [];
  const saved = {};
  for (const m of ["log", "info", "warn", "error", "debug"]) {
    saved[m] = console[m];
    console[m] = (...a) => {
      if (logs.length < 200) logs.push({ level: m, text: a.map((x) => (typeof x === "string" ? x : safeString(x))).join(" ") });
    };
  }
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
    return { ok: true, value: sanitize(value), readable: readableText(lib, value), logs, ms };
  } catch (e) {
    return { ok: false, name: e?.name ?? "Error", message: String(e?.message ?? e), logs, ms: performance.now() - t0 };
  } finally {
    for (const [m, f] of Object.entries(saved)) console[m] = f;
  }
}

function safeString(x) {
  try {
    return typeof x === "object" && x !== null ? JSON.stringify(sanitize(x)) : String(x);
  } catch {
    return String(x);
  }
}
