// The areas of rStats.js: one entry point each in src/entries/<area>.ts, a subpath export of the package ("./<area>"
// in package.json) and a bundle of its own in dist/ (scripts/bundle.mjs). A plain module so that scripts can share the
// list without running a build; test/areas.test.ts checks it against package.json, src/entries/, src/index.ts,
// src/api-reference.ts, the README and llms.txt. Written for rStats.js (no ported code).

/** Every area (also the package's subpath exports) */
export const AREAS = ["distributions", "tests", "linalg", "descriptive", "numerics", "special", "mixed", "regression", "multivariate", "timeseries", "smoothing", "causal", "plot", "emmeans", "io", "format", "locales", "r-code"];

/** The areas that the main entry point (src/index.ts) re-exports; the others are only subpath exports */
export const MAIN_AREAS = ["special", "distributions", "tests", "linalg", "descriptive", "numerics"];
