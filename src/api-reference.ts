// The entry point of the API reference (typedoc.json): the main entry point and the areas that are not in it
// (/mixed, /regression, /multivariate, /timeseries, /smoothing, /causal, /plot, /emmeans, /io, /format, /locales,
// /r-code).
// Not part of the build (tsconfig.build.json excludes it).
//
// Provenance (audit of 2026-12-08, briefs/precleanroom-audit.ja.md): written for rStats.js, no ported code. Its
// lines from 2026-10-24 to 11-09 are fixes from the external reviews and issues (docs/review-logs) and API
// documentation, made from R's output and the reports, not from R's source.
export * from "./index.js";
export * from "./entries/mixed.js";
export * from "./entries/regression.js";
export * from "./entries/multivariate.js";
export * from "./entries/timeseries.js";
export * from "./entries/smoothing.js";
export * from "./entries/causal.js";
export * from "./entries/plot.js";
export * from "./entries/emmeans.js";
export * from "./entries/io.js";
export * from "./entries/format.js";
export * from "./entries/locales.js";
export * from "./entries/r-code.js";
