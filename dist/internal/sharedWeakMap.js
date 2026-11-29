// A WeakMap shared by every copy of the library on a page (1.23.0): dist/rstats.js and the per-area bundles are
// separate module sets, so a module-level WeakMap of one does not see the fits made by the other (an lm fit from
// dist/rstats.js given to emmeans from dist/emmeans.js lost its formula information). The map is kept on globalThis
// under a registered symbol, so that all copies use the same one.
//
// Written for rStats.js (no ported code).
export function sharedWeakMap(name) {
    const key = Symbol.for(`@numero-uno-jpn/rstats:${name}`);
    const g = globalThis;
    let m = g[key];
    if (m === undefined) {
        m = new WeakMap();
        Object.defineProperty(globalThis, key, { value: m, enumerable: false, configurable: false, writable: false });
    }
    return m;
}
