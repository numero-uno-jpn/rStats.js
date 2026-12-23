const isNumbers = (v) => Array.isArray(v) || ArrayBuffer.isView(v);
/** For each name, the key of the label when the value `v` of the object `x` is meant in the other sense */
const SENSES = {
    // (the seasonal period of holtWinters, stl and stlm, a number beside the series' values; modes' is how often its
    // `value` occurs, and paretoChart's frequencies are a vector)
    frequency: (v, x) => (typeof v === "number" && x.value === undefined && Object.values(x).some((u) => typeof u === "object" && u !== null) ? "seasonalFrequency" : undefined),
    // (survreg's and the multiple comparisons' distribution, a name; distances are numbers)
    dist: (v) => (typeof v === "string" ? "distributionName" : undefined),
    // (spectrum's densities; ets's spec is the model's specification, an object)
    spec: (v) => (isNumbers(v) ? "spectralDensity" : undefined),
    // (hclust's leaves and rmaMh's steps; a model's order is the degree of each term, beside `factors`)
    order: (v, x) => (isNumbers(v) && (x.merge !== undefined || x.slab !== undefined) ? "sequenceOrder" : undefined),
    // (blandAltman's mode, 1 or 2)
    mode: (_, x) => (x.diffs !== undefined ? "differenceMode" : undefined),
    // (auc's correct standardises a partial area; elsewhere it is a continuity correction)
    correct: (_, x) => (x.partialAuc !== undefined ? "partialAucStandardised" : undefined),
    // (clm's zeta are the coefficients of its scale; polr's are its thresholds)
    zeta: (_, x) => (typeof x.threshold === "string" ? "scaleCoefficients" : undefined),
    // (lmerStep's table of the fixed effects; rmaMv's fixed says which components were fixed)
    fixed: (_, x) => (x.random !== undefined ? "fixedEffectsSteps" : undefined),
    // (a control chart's phase, "calibration" or "new"; a spectrum's phases are angles)
    phase: (v) => (typeof v === "string" ? "qccPhase" : undefined),
};
/** The label of the property `name` of `x`, whose value is `v` */
export function labelOf(x, name, v = x[name]) {
    const sense = Object.hasOwn(SENSES, name) ? SENSES[name](v, x) : undefined;
    return sense === undefined ? { label: name } : { label: name, sense };
}
