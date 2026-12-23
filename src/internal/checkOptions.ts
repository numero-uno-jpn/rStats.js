// The check that an options object has no key the function does not know: a misspelt key ({ lowertail: false })
// would otherwise be ignored and give a wrong result without a sign. The key lists are generated from the option
// types by scripts/option-keys.mjs.
//
// Provenance (audit of 2026-12-08, briefs/precleanroom-audit.ja.md): written for rStats.js, no ported code. Its
// lines from 2026-10-24 to 11-09 are fixes from the external reviews and issues (docs/review-logs) and API
// documentation, made from R's output and the reports, not from R's source.

import { NAN_OPTIONS, NULLABLE_OPTIONS } from "./nullableOptions.js";

/**
 * The functions whose value for the arguments of a Set's forEach, (x, x, set), is that of f(x): cor(x, x), or a second
 * argument that belongs to another form of the call and is left out
 */
const ONE_ARGUMENT: readonly string[] = ["bartlettTest", "cor", "cov", "friedmanTest", "mcnemarTest", "pageTest", "propTest", "quadeTest"];

/** The Sets whose forEach {@link notOptions} let through, with the function called: it sees the Set as its options */
const passedSets = new WeakMap<object, string>();

/**
 * Throws a TypeError if `options` is a Set, and a RangeError if it has an enumerable key that is not in `keys`, or a key whose value is null where the
 * option's type does not allow null (src/internal/nullableOptions.ts). `undefined` and `null` options, and
 * values that are not objects, are left to the function. A key whose value is `undefined` is still checked. `path` is
 * the key of a nested options object (such as `"control"`), written before the unknown key in the message.
 */
export function checkOptions(
  options: unknown,
  keys: ReadonlySet<string> | readonly string[],
  fnName: string,
  path?: string,
): void {
  if (typeof options !== "object" || options === null) return;
  // (1.49.2: a Set's forEach calls (value, value, set): tTest(a, a, set) is no test of a against itself)
  if (options instanceof Set && !ONE_ARGUMENT.includes(fnName) && passedSets.get(options) !== fnName) {
    throw new TypeError(`${fnName}: the options must be an object, not a Set. In a callback write (x) => ${fnName}(x)`);
  }
  for (const key in options) {
    const name = path === undefined ? key : `${path}.${key}`;
    if (Array.isArray(keys) ? (keys as readonly string[]).includes(key) : (keys as ReadonlySet<string>).has(key)) {
      // 1.44.3: an option given as null is R's NA, an error, unless its type allows null (a meaning of its own, such as
      // the quantity a power function solves for): it silently became the default in 583 pairs of a function and an
      // option (experiments/review1443-log.md 16; the user's decision of 2026-12-13). Leaving the option out (or
      // undefined) still gives its default
      if ((options as Record<string, unknown>)[key] === null && !NULLABLE_OPTIONS[fnName]?.includes(name)) {
        throw new RangeError(`option '${name}' of ${fnName} is null (R's NA); leave it out for its default`);
      }
      // 1.44.5: a NaN number is R's NA too, as JavaScript users write a missing value: it silently became the default in
      // 65 pairs of a function and an option, or failed inside (experiments/nan1445-log.md; the user left the sweep to
      // Claude, 2026-12-14). Not for a distribution's parameter (NaN propagates) or a NaN of its own meaning (NAN_OPTIONS)
      const v = (options as Record<string, unknown>)[key];
      if (typeof v === "number" && Number.isNaN(v) && !NAN_OPTIONS[fnName]?.includes(name) && !NAN_OPTIONS[fnName]?.includes("*")) {
        throw new RangeError(`option '${name}' of ${fnName} is NaN (R's NA); leave it out for its default`);
      }
      continue;
    }
    throw new RangeError(`unknown option '${name}' for ${fnName} (known: ${[...keys].join(", ")})`);
  }
}

/**
 * Whether `object` holds `value` (NaN as itself) under `key`: an array or typed array at an index, a Map or an object
 * under a key, a Set under the value itself (its forEach passes the value twice)
 */
function holds(object: unknown, key: unknown, value: unknown): boolean {
  if (typeof object !== "object" || object === null) return false;
  if (object instanceof Set) return Object.is(key, value) && object.has(value);
  if (object instanceof Map) return object.has(key) && Object.is(object.get(key), value);
  return (typeof key === "string" || typeof key === "number") && Object.hasOwn(object, key) && Object.is((object as Record<string, unknown>)[key], value);
}

/**
 * Whether the arguments of a call are those of a callback, (value, index, array), (value, key, object), a Map's
 * forEach or a Set's (value, value, set), its second argument then not meant for the function
 */
export function isCallbackCall(all: ArrayLike<unknown>): boolean {
  return holds(all[2], all[1], all[0]);
}

/**
 * Throws a TypeError for a number, string or boolean given where the options object belongs (1.49.2): R's positional
 * arguments, pnorm(1, 5, 2) or tTest(x, y, "less"), would otherwise be ignored and the defaults used. Where `value` is
 * the second argument of the function, `next` is all its arguments, and a callback is let through: (value, index, array)
 * with array[index] the first argument, so that xs.map(mean) keeps working, and (value, key, object) or the forEach of a Map
 * or a Set with the first argument under that key, as lodash's mapValues(groups, sd) calls it. Else `next` is the argument after
 * `value`, and everything is an error. `examples` are keys for the message, for a number, a string and a boolean; one
 * with a colon is written as it is. `argument` is the name of the argument where the position is not only the options
 * (data in another form of the call).
 *
 * null in the place of the options is no options, {}.
 *
 * A value that is let through comes back as {}, or as undefined with `argument`, which the generated line assigns: the
 * function behaves as without it, and what it passes its arguments on to is not given the value.
 */
export function notOptions<T>(value: T, next: unknown, fnName: string, examples: readonly string[], argument?: string): T {
  const set = Object.prototype.toString.call(next) === "[object Arguments]" ? (next as ArrayLike<unknown>)[2] : undefined;
  if (set instanceof Set && isCallbackCall(next as ArrayLike<unknown>)) {
    passedSets.set(set, fnName);
    return (argument === undefined ? {} : undefined) as T;
  }
  // (options given as null: none, as undefined)
  if (value === null && argument === undefined) return {} as T;
  const kinds = ["number", "string", "boolean"];
  const kind = typeof value;
  const at = kinds.indexOf(kind);
  if (at < 0) return value;
  if (Object.prototype.toString.call(next) === "[object Arguments]") {
    if (isCallbackCall(next as ArrayLike<unknown>)) return (argument === undefined ? {} : undefined) as T;
  }
  const shown = kind === "string" ? JSON.stringify(value) : String(value);
  const key = examples[at]!;
  const example = key === "" ? "" : `, such as { ${key.includes(":") ? key : `${key}: ${shown}`} }`;
  // (only an index comes from a callback: Array.from(xs, mean))
  const callback = at === 0 ? `. In a callback write (x) => ${fnName}(x)` : "";
  throw new TypeError(
    argument !== undefined
      ? `${fnName}: ${argument} must be an array or an object, not the ${kind} ${shown}${callback}`
      : `${fnName}: the options must be an object${example}, not the ${kind} ${shown}${callback}`,
  );
}

/**
 * Throws a RangeError for a string option outside the values of its type (1.49.2: `{ method: "banana" }` silently took
 * another method). A prefix of one of `prefixes` is let through, for R's partial matching where the function has it.
 * Other values (a number, an array, null) are left to the function.
 */
export function checkOptionChoice(options: unknown, key: string, values: readonly string[] | ReadonlySet<string>, fnName: string, prefixes?: readonly string[]): void {
  if (typeof options !== "object" || options === null) return;
  const value = (options as Record<string, unknown>)[key];
  if (typeof value !== "string") return;
  const all = [...values];
  if (all.includes(value) || (value !== "" && (prefixes ?? all).some((c) => c.startsWith(value)))) return;
  throw new RangeError(`${fnName}: option '${key}' must be one of ${all.map((v) => `"${v}"`).join(", ")}, not ${JSON.stringify(value)}`);
}

/**
 * The nested options object at `path` (keys joined by dots, as `"family.link"`) of `options`, or `undefined` where a
 * step is not an object (a family given by name) or is an array (a seasonal order given as `[0, 1, 1]`, which the
 * option's type allows besides an object): what checkOptions is called with for a nested object.
 */
export function nestedOptions(options: unknown, path: string): unknown {
  let v = options;
  for (const key of path.split(".")) {
    if (typeof v !== "object" || v === null || Array.isArray(v)) return undefined;
    v = (v as Record<string, unknown>)[key];
  }
  // an array is a value of its own form (arima's seasonal order), not an options object whose keys are its indices
  return Array.isArray(v) ? undefined : v;
}
