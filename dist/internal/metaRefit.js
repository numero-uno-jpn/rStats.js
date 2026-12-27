// The refits of a meta-analysis on a subset of its studies, for the fits that are not pooled by the inverse variance
// alone (metabin and metainc with Mantel-Haenszel, metabin with Peto, metapropGlmm): metacum and metainf pool each step with the
// fit's own method, as meta does (1.34.0, experiments/check134-meta2-log.md, a). The result keeps what the refit is
// made of (its field `refitInputs`: the function's name, the tables and the options, plain data), and metaextra.ts
// refits from it; a refit does not pass its warnings to the handler (unreported).
//
// Written for rStats.js (no ported code).
export {};
