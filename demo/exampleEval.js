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
