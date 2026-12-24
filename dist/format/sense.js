const isNumbers = (v) => Array.isArray(v) || ArrayBuffer.isView(v);
/** For each name, the key of the label when the value `v` of the object `x` is meant in the other sense */
const sameValues = (a, b) => {
    if (!isNumbers(a) || !isNumbers(b))
        return Object.is(a, b);
    const [u, v] = [a, b];
    return u.length === v.length && Array.from(u).every((w, i) => Object.is(w, v[i]));
};
/** What a p-value stands beside: its test statistic, or the estimate or interval it is about */
const TESTED = ["statistic", "statisticName", "z", "t", "f", "F", "chisq", "Chisq", "stat", "tValue", "zValue", "estimate", "effect", "ci", "confInt", "wald", "F.ratio", "t.ratio", "z.ratio", "W", "Q", "lrt", "LRT", "deltaDeviance"];
/** Whether the coefficients of a metafor model are compared with a t distribution (robust's always are) */
const tTests = (x) => x.test === "t" || x.test === "knha" || (x["cluster.sizes"] !== undefined && x.ddf !== undefined);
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
    // (a property `p` is a p-value beside a test or an estimate, with no p-value of another name; elsewhere it is a count
    // of coefficients (rma, rma.mv), a proportion (ssizeEpi, selectionDesign) or a power of a distance, shown as "p")
    // (coxph and coxZph have the same p-values under both names)
    p: (v, x) => {
        const other = x.pValue ?? x.pval ?? x["p.value"];
        return (other === undefined ? TESTED.some((k) => x[k] !== undefined) : sameValues(v, other)) ? undefined : "symbolP";
    },
    // (rma.mv, rma.glmm and robust with t tests: the statistics are t, and the omnibus test's is an F)
    zval: (_, x) => (tTests(x) ? "tval" : undefined),
    QM: (_, x) => (tTests(x) ? "QMF" : undefined),
    // (cohensD's `ci` is the level of its interval ciLow, ciHigh)
    ci: (v) => (typeof v === "number" ? "confLevel" : undefined),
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
