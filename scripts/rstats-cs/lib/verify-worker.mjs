/**
 * The worker of verify-claims.mjs: loads the bundled library (every public export in one scope, as
 * test/helpers/exampleValues.ts), records base calls of one function and runs probes. The main thread enforces a time
 * limit per request by terminating the worker.
 *
 * Requests (postMessage): { id, type: "init", fn, examples, recordings } | { id, type: "probe", base, edits }
 * | { id, type: "call", args }. Answers: { id, ... }.
 */
import { parentPort, workerData } from "node:worker_threads";
import { deserialize } from "node:v8";
import { createHash } from "node:crypto";
import { transformSync } from "esbuild";

const { scope } = await import(workerData.bundle);
const names = Object.keys(scope);
const ENGINE = /Cannot read propert|Cannot set propert|is not a function|is not iterable|Invalid array length|Maximum call stack|Cannot convert undefined|Cannot convert null|of undefined|of null|Reduce of empty array|is not a constructor/;
const origin = new WeakMap(); // object → the name of the library function that returned it (fitClass)

// every library function tags the objects it returns
const tagged = Object.fromEntries(names.map((n) => {
  const f = scope[n];
  if (typeof f !== "function") return [n, f];
  const g = function (...args) {
    const r = f.apply(this, args);
    if (r && typeof r === "object" && !origin.has(r)) origin.set(r, n);
    return r;
  };
  return [n, g];
}));

let target, fnName;
const bases = [];

function stable(v) {
  const seen = new WeakSet();
  return JSON.stringify(v, (k, x) => {
    if (k === "call" || k === "warnings") return undefined;
    if (typeof x === "number" && !Number.isFinite(x)) return `#${x}`;
    if (typeof x === "function") return "#fn";
    if (typeof x === "bigint") return `#${x}`;
    if (ArrayBuffer.isView(x)) return Array.from(x);
    if (x instanceof Map) return [...x.entries()];
    if (x && typeof x === "object") { if (seen.has(x)) return "#cycle"; seen.add(x); }
    return x;
  });
}
const hash = (v) => createHash("sha1").update(stable(v) ?? "undefined").digest("hex");
/** A hash of the numbers of a value only (rounded to 12 digits), skipping the fields named `skip`: an option the
 * result merely echoes (a grid keeping its options) does not count as a change of the result. */
function numHash(v, skip) {
  const nums = [];
  const seen = new WeakSet();
  const walk = (x, key) => {
    if (key === skip || key === "call" || key === "warnings") return;
    if (typeof x === "number") { nums.push(Number.isFinite(x) ? x.toPrecision(12) : String(x)); return; }
    if (ArrayBuffer.isView(x)) { for (const y of x) walk(Number(y)); return; }
    if (x && typeof x === "object") {
      if (seen.has(x)) return;
      seen.add(x);
      if (Array.isArray(x)) x.forEach((y) => walk(y));
      else if (x instanceof Map) for (const [k, y] of x) walk(y, k);
      else for (const k of Object.keys(x).sort()) walk(x[k], k);
    }
  };
  walk(v);
  return createHash("sha1").update(nums.join(",")).digest("hex");
}

function outcome(thunk, skip, keep) {
  const t = performance.now();
  try {
    const value = thunk();
    return { threw: false, hash: hash(value), numHash: numHash(value, skip), ms: performance.now() - t, ...(keep ? { value } : {}) };
  } catch (e) {
    const message = String(e?.message ?? e).slice(0, 300);
    return { threw: true, name: e?.name ?? "?", message, engine: ENGINE.test(message), ms: performance.now() - t };
  }
}

/** Run an example with the target replaced by a recorder (the arguments of its first calls are the base calls). */
function runExample(code, record) {
  const scopeValues = names.map((n) => (n === fnName ? record : tagged[n]));
  let js = code.replace(/```(ts|js)?/g, "");
  try { js = transformSync(js, { loader: "ts" }).code; } catch { return; }
  try { new Function(...names, js)(...scopeValues); } catch { /* the calls before the error are kept */ }
}

const decode = (v) => {
  if (Array.isArray(v)) return v.map(decode);
  if (v && typeof v === "object") {
    if ("$num" in v) return Number(v.$num);
    if ("$undefined" in v) return undefined;
    if ("$call" in v) {
      const f = tagged[v.$call];
      if (typeof f !== "function") throw Object.assign(new Error(`no public function ${v.$call}`), { setup: true });
      try { return f(...decode(v.args ?? [])); } catch (e) { throw Object.assign(new Error(`setup call ${v.$call} threw: ${e?.message}`), { setup: true }); }
    }
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, decode(x)]));
  }
  return v;
};

/** A copy of args with `value` at path (shallow copies along the path; an array gets the value in element 0). */
function withEdit(args, { position, keys, value, element }) {
  const out = args.slice();
  while (out.length < position) out.push(undefined);
  if (keys.length === 0) {
    const cur = out[position - 1];
    if (element && !(Array.isArray(cur) && cur.length > 0)) throw new Error("no array in the base call to put the value in");
    out[position - 1] = element ? [value, ...cur.slice(1)] : value;
    return out;
  }
  const root = { ...(out[position - 1] ?? {}) };
  out[position - 1] = root;
  let node = root;
  for (const k of keys.slice(0, -1)) { node[k] = { ...(node[k] ?? {}) }; node = node[k]; }
  const last = keys.at(-1);
  if (value === undefined) delete node[last];
  else if (element && !(Array.isArray(node[last]) && node[last].length > 0)) throw new Error("no array in the base call to put the value in");
  else node[last] = element ? [value, ...node[last].slice(1)] : value;
  return out;
}

parentPort.on("message", (msg) => {
  try {
    if (msg.type === "init") {
      fnName = msg.fn;
      target = tagged[fnName];
      const raw = [];
      const record = function (...args) { if (raw.length < 6) raw.push({ args, source: "example" }); return target.apply(this, args); };
      for (const code of msg.examples ?? []) runExample(code, record);
      for (const b64 of msg.recordings ?? []) {
        try { raw.push({ args: deserialize(Buffer.from(b64, "base64")), source: "fuzz1351" }); } catch {}
      }
      for (const r of raw) {
        const a = outcome(() => target(...r.args), undefined, true);
        if (a.threw) continue;
        const b = outcome(() => target(...r.args));
        const first = r.args.find((x) => x && typeof x === "object" && !Array.isArray(x) && origin.has(x));
        bases.push({ args: r.args, value: a.value, source: r.source, hash: a.hash, deterministic: a.hash === b.hash, fitClass: first ? origin.get(first) : undefined,
          shape: r.args.map((x) => (x === undefined ? "undefined" : Array.isArray(x) ? "array" : x === null ? "null" : typeof x === "object" ? (origin.has(x) ? `result:${origin.get(x)}` : "object") : typeof x)) });
        if (bases.length >= 4) break;
      }
      parentPort.postMessage({ id: msg.id, bases: bases.map(({ args, value, ...b }) => ({ ...b, options: args.map((x) => (x && typeof x === "object" && !Array.isArray(x) && !origin.has(x) ? Object.keys(x) : null)) })), recorded: raw.length });
    } else if (msg.type === "probe") {
      const b = bases[msg.base];
      const args = withEdit(b.args, msg.edit);
      const skip = msg.edit.keys.at(-1);
      parentPort.postMessage({ id: msg.id, ...outcome(() => target(...args), skip), baseHash: b.hash, baseNumHash: numHash(b.value, skip) });
    } else if (msg.type === "values") {
      // the primitive values of an argument of a base call (for applicability conditions)
      const b = bases[msg.base];
      const v = b.args[msg.position - 1];
      const out = {};
      if (v && typeof v === "object" && !Array.isArray(v)) for (const [k, x] of Object.entries(v)) if (["string", "number", "boolean"].includes(typeof x)) out[k] = x;
      parentPort.postMessage({ id: msg.id, values: out, present: v !== undefined });
    } else if (msg.type === "call") {
      let args;
      try { args = decode(msg.args); } catch (e) { parentPort.postMessage({ id: msg.id, setupFailed: String(e.message).slice(0, 300) }); return; }
      parentPort.postMessage({ id: msg.id, ...outcome(() => target(...args)) });
    }
  } catch (e) {
    parentPort.postMessage({ id: msg.id, internal: String(e?.stack ?? e).slice(0, 500) });
  }
});
parentPort.postMessage({ ready: true });
