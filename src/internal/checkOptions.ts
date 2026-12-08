// The check that an options object has no key the function does not know: a misspelt key ({ lowertail: false })
// would otherwise be ignored and give a wrong result without a sign. The key lists are generated from the option
// types by scripts/option-keys.mjs.
//
// Provenance (audit of 2026-12-08, briefs/precleanroom-audit.ja.md): written for rStats.js, no ported code. Its
// lines from 2026-10-24 to 11-09 are fixes from the external reviews and issues (docs/review-logs) and API
// documentation, made from R's output and the reports, not from R's source.

/**
 * Throws a RangeError if `options` has an enumerable key that is not in `keys`. `undefined` and `null` options, and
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
  for (const key in options) {
    if (Array.isArray(keys) ? (keys as readonly string[]).includes(key) : (keys as ReadonlySet<string>).has(key)) continue;
    const name = path === undefined ? key : `${path}.${key}`;
    throw new RangeError(`unknown option '${name}' for ${fnName} (known: ${[...keys].join(", ")})`);
  }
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
