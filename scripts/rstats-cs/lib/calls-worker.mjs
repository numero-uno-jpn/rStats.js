/**
 * The worker of export-base-calls.mjs: loads the bundled library (every public export in one scope, as verify-worker.mjs),
 * records the base calls of one function from its TSDoc @example blocks (or replays fuzz1351 recordings) and encodes their
 * arguments as JSON.
 *
 * Requests (postMessage): { id, type: "record", fn, examples, recordings, max }. Answer: { id, calls, skipped, recorded }.
 *
 * Encoding (decoded by rstats-ui's round-trip test):
 * - a finite number, string, boolean or null as itself; -0, NaN and the infinities as { $num: "-0" | "NaN" | ... };
 *   undefined as { $undefined: true }; a typed array as { $typed: "Float64Array", values }; an array element-wise;
 * - a non-array object returned by a library function (a fitted model, a grid ...) as { $call: name, args } (the call
 *   that produced it, its arguments encoded the same way); another plain object by its fields.
 * A function, a Map, a class instance or an object field named with "$" cannot be encoded (the call is skipped with the
 * reason). A call is kept only when the decoded arguments give the same result (the stable hash of verify-worker.mjs)
 * as the recorded ones; `deterministic` says whether two runs of the call agree.
 */
import { parentPort, workerData } from "node:worker_threads";
import { deserialize } from "node:v8";
import { createHash } from "node:crypto";
import { transformSync } from "esbuild";

const { scope } = await import(workerData.bundle);
const names = Object.keys(scope);
let origin = new WeakMap(); // object -> { name, args } of the library call that returned it

const tagged = Object.fromEntries(names.map((n) => {
  const f = scope[n];
  if (typeof f !== "function") return [n, f];
  const g = function (...args) {
    const r = f.apply(this, args);
    if (r && typeof r === "object" && !Array.isArray(r) && !ArrayBuffer.isView(r) && !origin.has(r)) origin.set(r, { name: n, args });
    return r;
  };
  return [n, g];
}));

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

class Unencodable extends Error {}
const TYPED = ["Float64Array", "Float32Array", "Int32Array", "Int16Array", "Int8Array", "Uint32Array", "Uint16Array", "Uint8Array", "Uint8ClampedArray"];

function encode(v, depth = 0) {
  if (depth > 40) throw new Unencodable("nested too deeply");
  if (v === undefined) return { $undefined: true };
  if (v === null || typeof v === "string" || typeof v === "boolean") return v;
  if (typeof v === "number") {
    if (Object.is(v, -0)) return { $num: "-0" };
    return Number.isFinite(v) ? v : { $num: String(v) };
  }
  if (typeof v === "function") throw new Unencodable("a function argument");
  if (typeof v === "bigint" || typeof v === "symbol") throw new Unencodable("a " + typeof v + " argument");
  if (ArrayBuffer.isView(v)) {
    const type = v.constructor?.name;
    if (!TYPED.includes(type)) throw new Unencodable("a " + type + " argument");
    return { $typed: type, values: Array.from(v, (x) => encode(x, depth + 1)) };
  }
  if (Array.isArray(v)) return v.map((x) => encode(x, depth + 1));
  if (origin.has(v)) {
    const producer = origin.get(v);
    try {
      return { $call: producer.name, args: producer.args.map((x) => encode(x, depth + 1)) };
    } catch (e) {
      if (!(e instanceof Unencodable)) throw e;
      // the producing call cannot be encoded: the object by its fields
    }
  }
  const proto = Object.getPrototypeOf(v);
  if (proto !== Object.prototype && proto !== null) throw new Unencodable("a " + (v.constructor?.name ?? "class") + " instance");
  const out = {};
  for (const [k, x] of Object.entries(v)) {
    if (k.startsWith("$")) throw new Unencodable("an object field named " + k);
    out[k] = encode(x, depth + 1);
  }
  return out;
}

function decode(v) {
  if (Array.isArray(v)) return v.map(decode);
  if (v && typeof v === "object") {
    if ("$num" in v) return v.$num === "-0" ? -0 : Number(v.$num);
    if ("$undefined" in v) return undefined;
    if ("$typed" in v) return new globalThis[v.$typed](v.values.map(decode));
    if ("$call" in v) return scope[v.$call](...decode(v.args));
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, decode(x)]));
  }
  return v;
}

function runExample(code, record) {
  const scopeValues = names.map((n) => (n === record.fnName ? record : tagged[n]));
  let js = code.replace(/```(ts|js)?/g, "");
  try { js = transformSync(js, { loader: "ts" }).code; } catch { return; }
  try { new Function(...names, js)(...scopeValues); } catch { /* the calls before the error are kept */ }
}

parentPort.on("message", (msg) => {
  try {
    if (msg.type !== "record") return;
    origin = new WeakMap();
    const fnName = msg.fn;
    const target = tagged[fnName];
    if (typeof target !== "function") { parentPort.postMessage({ id: msg.id, calls: [], skipped: [{ reason: "not a public function" }], recorded: 0 }); return; }
    const raw = [];
    const record = function (...args) { if (raw.length < 8) raw.push({ args, source: "example" }); return target.apply(this, args); };
    record.fnName = fnName;
    for (const code of msg.examples ?? []) runExample(code, record);
    for (const b64 of msg.recordings ?? []) {
      try { raw.push({ args: deserialize(Buffer.from(b64, "base64")), source: "fuzz1351" }); } catch {}
    }
    const calls = [];
    const skipped = [];
    const seen = new Set();
    for (const r of raw) {
      if (calls.length >= (msg.max ?? 3)) break;
      let first;
      try { first = hash(target(...r.args)); } catch (e) { skipped.push({ source: r.source, reason: "the recorded call throws: " + String(e?.message ?? e).slice(0, 120) }); continue; }
      let args;
      try { args = r.args.map((x) => encode(x)); } catch (e) {
        if (e instanceof Unencodable) { skipped.push({ source: r.source, reason: e.message }); continue; }
        throw e;
      }
      const text = JSON.stringify(args);
      if (seen.has(text)) continue;
      seen.add(text);
      if (text.length > 60000) { skipped.push({ source: r.source, reason: "arguments larger than 60 kB" }); continue; }
      let again;
      try { again = hash(target(...decode(args))); } catch (e) { skipped.push({ source: r.source, reason: "the decoded call throws: " + String(e?.message ?? e).slice(0, 120) }); continue; }
      let second;
      try { second = hash(target(...decode(args))); } catch { second = null; }
      const deterministic = again === second;
      if (deterministic && again !== first) {
        skipped.push({ source: r.source, reason: "the decoded arguments give another result (a modified object)" });
        continue;
      }
      const fitArg = r.args.find((x) => x && typeof x === "object" && !Array.isArray(x) && origin.has(x));
      calls.push({ args, source: r.source, deterministic, ...(fitArg ? { fitClass: origin.get(fitArg).name } : {}) });
    }
    parentPort.postMessage({ id: msg.id, calls, skipped, recorded: raw.length });
  } catch (e) {
    parentPort.postMessage({ id: msg.id, internal: String(e?.stack ?? e).slice(0, 500) });
  }
});
parentPort.postMessage({ ready: true });
