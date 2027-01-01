// The R code of the other tests and of reliability (rCode): scale and distribution tests, G test, rates and
// proportions, equivalence tests, multiple comparisons, agreement, factor analysis and method comparison.
//
// Written for rStats.js (no ported code) from the help pages of stats, car (leveneTest), DescTools (CochranQTest, GTest,
// ScheffeTest), PMCMRplus, dunn.test, multcomp (glht), BSDA (z.test), nortest (pearson.test), outliers (pgrubbs,
// qgrubbs), psych (alpha, ICC, omega), irr (icc, kendall), polycor (polyserial), equivalence (tost), TOSTER,
// BlandAltmanLeh and mcr.
import { groupCode, sampleCode, testFrameCode } from "./data.js";
import { formulaOption } from "./frame.js";
import { alternativeOption, allPairsCode, labelledFrame, P_ADJUST } from "./means.js";
import { callOf, isObject, naActionOption, optionsOf } from "./options.js";
import { blockTestCode, kSampleCode, samplesCode } from "./ranks.js";
import { flag, inFull, kindCode, none, num, oneOf, simple } from "./simple.js";
import { isRef, isVector, rArg, rCall, ref } from "./text.js";
import { binomialAdds, isTwoSided, poissonAdds, tieNote } from "./ties.js";
const ALTERNATIVE = oneOf("alternative", "two.sided", "less", "greater");
const confLevel = num("conf.level");
const same = (options) => Object.fromEntries(Object.keys(options).map((k) => [k, "written"]));
/** Whether R's p-value of poissonTest has more outcomes; undefined where a value is an R expression */
function poissonTies(x, { T = 1, r = 1, alternative }) {
    const counts = isVector(x) ? Array.from(x) : [x], times = isVector(T) ? Array.from(T) : counts.map(() => T);
    if (isRef(alternative) || ![...counts, ...times, r].every((v) => typeof v === "number"))
        return undefined;
    const [x1, x2] = counts, [t1, t2] = times;
    return counts.length === 1 ? poissonAdds(x1, r * t1) : binomialAdds(x1, x1 + x2, (r * t1) / (r * t1 + t2));
}
/** The options of a table as arguments; undefined where one is refused */
function written(table, options, draft) {
    const out = Object.entries(table).filter(([key]) => options[key] !== undefined).map(([key, a]) => {
        const code = options[key] === null ? "NULL" : kindCode(options[key], a.kind, key, draft, key);
        return code === undefined || a.name === undefined ? code : rArg(a.name, a.code === undefined ? code : a.code(code, options[key]));
    });
    return out.includes(undefined) ? undefined : out;
}
/** A test of two samples: (x, y, options) and (formula, data, options) */
const twoSamples = (fn, table, check, second = "sample") => ({
    arity: 3,
    options: { ...same(table), levels: "written", naAction: "written" },
    write([x, y, given], draft) {
        const options = optionsOf(given, draft);
        const shared = options && written(table, options, draft);
        if (options === undefined || shared === undefined)
            return undefined;
        check?.(options, draft);
        const { levels, naAction } = options;
        if (typeof x === "string") {
            const frame = testFrameCode(x, y, { levels }, draft);
            return frame && callOf(fn, [frame.formula, rArg("data", frame.data), ...shared, naActionOption(naAction, draft)]);
        }
        if (levels !== undefined)
            return draft.refuse("option", "'levels' is for the form with a formula", { option: "levels" });
        if (naAction !== undefined)
            return draft.refuse("option", "'naAction' is for the form with a formula", { option: "naAction" });
        return callOf(fn, [sampleCode(x, "x", draft), typeof y === "function" ? kindCode(y, "function", "y", draft) : kindCode(y, second, "y", draft), ...shared]);
    },
});
const TIES = "deviations and ranges that are equal but for the rounding of the computer are ties in rStats.js, not in R: the values can differ for data with decimals.";
const tiesNoted = ({ write, ...entry }) => ({
    ...entry,
    arity: 3,
    write(args, draft) {
        draft.note("different-in-r", TIES, { difference: "D1650" });
        return write(args, draft);
    },
});
/** The comparisons of PMCMRplus with (x, g, options), the control group first */
const manyToOne = (fn, table, check) => ({
    arity: 3,
    options: { ...same(table), levels: "written" },
    write(args, draft) {
        const [x, g, given] = args;
        const all = optionsOf(given, draft);
        const options = all && inFull(table, all);
        const shared = options && written(table, options, draft);
        if (options === undefined || shared === undefined || check?.(args, options, draft) === false)
            return undefined;
        draft.packages.add("PMCMRplus");
        return callOf(`PMCMRplus::${fn}`, [sampleCode(x, "x", draft), groupCode(g, options.levels, draft), ...shared]);
    },
});
const ADJUST = oneOf("p.adjust.method", "single-step", ...P_ADJUST);
const SIMULATED = "R integrates with random numbers here: the p-values differ by up to about 1e-3, and from run to run.";
const singleStep = (_args, { pAdjustMethod }, draft) => {
    if (pAdjustMethod === undefined || pAdjustMethod === "single-step")
        draft.note("different-in-r", SIMULATED, { option: "pAdjustMethod", difference: "D0127" });
    return true;
};
/** The comparisons after a Friedman test: a matrix of blocks by treatments, or (y, groups, blocks) */
const blocked = (fn, table, levelled, check) => {
    const at = (args) => (args.length <= 2 && !isRef(args[1]) && !isVector(args[1]) ? 1 : 3);
    const options = { ...same(table), ...(levelled ? { levels: "written" } : {}) };
    return {
        arity: Object.keys(options).length > 0 ? 4 : 3,
        options,
        optionsAt: at,
        write(args, draft) {
            const given = optionsOf(args[at(args)], draft);
            const shared = given && written(table, given, draft);
            if (given === undefined || shared === undefined)
                return undefined;
            check?.(given, draft);
            draft.packages.add("PMCMRplus");
            const { levels } = given;
            if (at(args) === 1) {
                if (levels !== undefined)
                    return draft.refuse("option", "'levels' is for the form with groups and blocks", { option: "levels" });
                // (its form with a matrix fails without the names of the rows and the columns)
                const matrix = kindCode(args[0], "matrix", "y", draft);
                return matrix && `local({ y <- ${matrix}; ${callOf(`PMCMRplus::${fn}`, ["as.vector(y)", "factor(col(y))", "factor(row(y))", ...shared])} })`;
            }
            return callOf(`PMCMRplus::${fn}`, [sampleCode(args[0], "y", draft), groupCode(args[1], levels, draft, "groups"), groupCode(args[2], undefined, draft, "blocks"), ...shared]);
        },
    };
};
const BOUNDS = { eqb: { kind: "numbers", name: "eqb" }, lowEqbound: num("low_eqbound"), highEqbound: num("high_eqbound") };
const EQUIVALENCE = { hypothesis: oneOf("hypothesis", "EQU", "MET"), paired: flag("paired"), varEqual: flag("var.equal"), alpha: num("alpha") };
const STANDARDISED = {
    mu: num("mu"), eqboundType: oneOf("eqbound_type", "raw", "SMD"), biasCorrection: flag("bias_correction"), rmCorrection: flag("rm_correction"), glass: oneOf("glass", "glass1", "glass2"), smdCi: oneOf("smd_ci", "nct", "goulet", "t", "z"),
};
const NCT = { message: "TOSTER finds the limits of the standardised difference by a search: they agree to about 8 digits.", difference: "D0132" };
/** TOSTER applies mu to some of the values only, and scales the intervals of Glass's delta as for equal deviations */
const toster = (_args, { mu, glass, smdCi, eqboundType }, draft) => {
    if (mu !== undefined && mu !== 0)
        return draft.refuse("different-in-r", "TOSTER takes mu off the estimate, but not off the bounds, the interval and the standardised difference.", { option: "mu", difference: "D0498" }) !== undefined;
    if (glass !== undefined && smdCi !== "t" && smdCi !== "z")
        return draft.refuse("different-in-r", "TOSTER's interval of Glass's delta is that of equal standard deviations. smdCi \"t\" or \"z\" agree.", { option: "glass", difference: "D1655" }) !== undefined;
    if (eqboundType === "SMD")
        draft.note("different-in-r", "TOSTER prints a message that bounds on the standardised difference inflate the error rates.", { option: "eqboundType" });
    return true;
};
const RATINGS = { kind: "matrix" };
/** Whether an option is the choice `name`, whole or shortened */
const chosen = (value, name) => typeof value === "string" && value !== "" && name.startsWith(value);
const htest = (r, args, options, more = {}) => simple({ r, args, ...(options === undefined ? {} : { options }), ...more });
/** Unequal numbers of observations per group; undefined where the labels are not known */
function unequalGroups(x, g) {
    if (!isVector(g) || !isVector(x))
        return undefined;
    const counts = new Map();
    for (let i = 0; i < g.length; i++)
        if (typeof x[i] === "number" && !Number.isNaN(x[i]))
            counts.set(String(g[i]), (counts.get(String(g[i])) ?? 0) + 1);
    return new Set(counts.values()).size > 1;
}
const scheffePostHoc = {
    arity: 3,
    options: { contrasts: "written", confLevel: "written" },
    nullable: ["confLevel"],
    write([x, g, given], draft) {
        const options = optionsOf(given, draft);
        const frame = labelledFrame(x, g, draft);
        if (options === undefined || frame === undefined)
            return undefined;
        const { contrasts, confLevel: level } = options;
        const more = written({ contrasts: { kind: "matrix", name: "contrasts" } }, options, draft);
        const conf = level === undefined ? [] : [rArg("conf.level", level === null ? "NA" : (kindCode(level, "number", "confLevel", draft, "confLevel") ?? ""))];
        if (more === undefined || draft.unsupported.length > 0)
            return undefined;
        if (contrasts !== undefined && !isRef(contrasts) && !isVector(contrasts))
            return undefined;
        draft.packages.add("DescTools");
        return rCall("DescTools::ScheffeTest", [rCall("aov", ["x ~ g", rArg("data", frame)]), ...more, ...conf]);
    },
};
const glhtDunnett = {
    arity: 3,
    options: { alternative: "written", levels: "written" },
    write([x, g, given], draft) {
        const options = optionsOf(given, draft);
        const side = options && alternativeOption(options, draft);
        const values = sampleCode(x, "x", draft);
        const labels = options && groupCode(g, options.levels, draft);
        if (side === undefined || values === undefined || labels === undefined)
            return undefined;
        draft.packages.add("multcomp");
        draft.note("different-in-r", SIMULATED, { difference: "D0127" });
        const fit = rCall("aov", ["x ~ g", rArg("data", rCall("data.frame", [rArg("x", values), rArg("g", labels)]))]);
        return rCall("summary", [callOf("multcomp::glht", [fit, 'linfct = multcomp::mcp(g = "Dunnett")', side])]);
    },
};
const mauchly = {
    arity: 2,
    options: { group: "written", idata: "written", M: "written", X: "written" },
    write([y, given], draft) {
        const options = optionsOf(given, draft);
        const matrix = kindCode(y, "matrix", "y", draft);
        if (options === undefined || matrix === undefined)
            return undefined;
        const { group, idata, M, X } = options;
        const formula = (v, key) => (v === undefined ? "" : isRef(v) ? rArg(key, v.text) : typeof v === "string" && /^\s*~/.test(v) ? ((f) => f && rArg(key, f))(formulaOption(v, key, false, draft)) : draft.refuse("value", `'${key}' must be a formula, "~ 1"`, { option: key }));
        if (M !== undefined || X !== undefined) {
            const why = "R's p-value on contrasts takes the number of measurements for the dimension tested: it is up to 2e-3 off.";
            if (isRef(y))
                draft.note("different-in-r", `with more than three measurements ${why}`, { option: X === undefined ? "M" : "X", difference: "D1697" });
            else if (isVector(y) && isVector(y[0]) && y[0].length > 3)
                return draft.refuse("different-in-r", why, { option: X === undefined ? "M" : "X", difference: "D1697" });
        }
        const parts = [formula(M, "M"), formula(X, "X"), idata === undefined ? "" : (kindCode(idata, "frame", "idata", draft, "idata") ?? undefined)];
        const labels = group === undefined ? undefined : groupCode(group, undefined, draft, "group");
        if (draft.unsupported.length > 0)
            return undefined;
        const fit = rCall("lm", [`${matrix} ~ ${labels ?? "1"}`]);
        return callOf("mauchly.test", [fit, parts[0], parts[1], parts[2] === "" ? "" : rArg("idata", parts[2])]);
    },
};
const FREE1WAY = {
    link: oneOf("link", "logit", "probit", "cloglog", "loglog"), mu: { kind: "numbers", name: "mu" }, exact: flag("exact"), nbins: num("nbins"), MPL_Jeffreys: { kind: "scalar", name: "MPL_Jeffreys" }, B: num("B"),
};
const free1way = {
    arity: 3,
    options: { ...same(FREE1WAY), levels: "written", blocks: "written", event: "written", weights: "written" },
    write([y, groups, given], draft) {
        const options = optionsOf(given, draft);
        const shared = options && written(FREE1WAY, options, draft);
        if (options === undefined || shared === undefined)
            return undefined;
        const { levels, blocks, mu, B, exact, MPL_Jeffreys: penalty } = options;
        if (typeof B === "number" && B > 0)
            return draft.refuse("different-in-r", "the random permutations of rStats.js are not those of R.", { option: "B", difference: "D0941" });
        if (mu !== undefined && mu !== 0 && exact === true)
            return draft.refuse("different-in-r", "under a shift R permutes the residuals, rStats.js gives the asymptotic p-value.", { option: "mu", difference: "D0942" });
        if (penalty !== undefined && penalty !== false)
            draft.note("different-in-r", "where the classes hold few observations the penalised likelihood is flat, and the two stop at different points.", { option: "MPL_Jeffreys", difference: "D0948" });
        const columns = [
            rArg("y", sampleCode(y, "y", draft) ?? ""), rArg("groups", groupCode(groups, levels, draft, "groups") ?? ""),
            ...(blocks === undefined ? [] : [rArg("blocks", groupCode(blocks, undefined, draft, "blocks") ?? "")]),
        ];
        const more = written({ event: { kind: "vector", name: "event" }, weights: { kind: "sample", name: "weights" } }, options, draft);
        if (draft.unsupported.length > 0 || more === undefined)
            return undefined;
        draft.note("r-version", "free1way() is in R since 4.6.0.");
        return rCall("free1way", [`y ~ groups${blocks === undefined ? "" : " | blocks"}`, rArg("data", rCall("data.frame", columns)), ...more, ...shared]);
    },
};
const factanal = {
    arity: 3,
    options: { covmat: "written", nObs: "written", rotation: "written", scores: "written", control: "written", "control.lower": "written", "control.start": "written" },
    write([x, factors, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const { control, rotation, scores } = options;
        if (rotation === "promax" && scores === "regression")
            return draft.refuse("different-in-r", "R's regression scores leave out the correlations of the factors after a promax rotation.", { option: "scores", difference: "D1677" });
        const shared = written({
            covmat: { kind: "matrix", name: "covmat" }, nObs: num("n.obs"), rotation: oneOf("rotation", "varimax", "promax", "none"), scores: oneOf("scores", "none", "regression", "Bartlett"),
        }, options, draft);
        if (control !== undefined && !isObject(control))
            return draft.refuse("value", "'control' must be an object", { option: "control" });
        const { start, lower } = control ?? {};
        const first = start === undefined ? undefined : kindCode(start, "sample", "control.start", draft, "control.start");
        const bound = lower === undefined ? undefined : kindCode(lower, "number", "control.lower", draft, "control.lower");
        if (start === undefined)
            draft.note("different-in-r", "R's search can stop at a lower maximum of the likelihood.", { difference: "D1716" });
        const data = x === null || x === undefined ? "" : kindCode(x, "matrix", "x", draft);
        const count = kindCode(factors, "number", "factors", draft);
        if (shared === undefined || draft.unsupported.length > 0)
            return undefined;
        return callOf("factanal", [data, rArg("factors", count), ...shared, first === undefined ? "" : rArg("start", first), bound === undefined ? "" : rArg("control", rCall("list", [rArg("lower", bound)]))]);
    },
};
const MCR = {
    methodReg: oneOf("method.reg", "LinReg", "WLinReg", "Deming", "WDeming", "PaBa", "PaBaLarge", "PBequi", "TS"), methodCi: oneOf("method.ci", "bootstrap", "jackknife", "analytical", "nestedbootstrap"),
    methodBootstrapCi: oneOf("method.bootstrap.ci", "quantile", "Student", "BCa", "tBoot"), errorRatio: num("error.ratio"), confLevel: num("alpha", (code) => `1 - ${code}`), slopeMeasure: oneOf("slope.measure", "radian", "tangent"),
    nsamples: num("nsamples"), nnested: num("nnested"), rngSeed: num("rng.seed"), iterMax: num("iter.max"), threshold: num("threshold"), naRm: flag("na.rm"), nBins: num("NBins"),
};
const grubbs = (name) => {
    const one = simple({ r: `outliers::${name}`, args: ["numbers", "number", { kind: "number", name: "type", optional: true }] });
    return {
        ...one,
        write([q, ...more], draft) {
            // (pgrubbs takes one value)
            if (typeof q === "number")
                return one.write([q, ...more], draft);
            const values = kindCode(q, "numbers", "argument 1", draft);
            const call = one.write([ref("q"), ...more], draft);
            return values && call && rCall("sapply", [values, `function(q) ${call}`]);
        },
    };
};
export const TESTS = {
    ansariTest: twoSamples("ansari.test", { alternative: ALTERNATIVE, exact: flag("exact"), confInt: flag("conf.int"), confLevel }, ({ confInt }, draft) => {
        draft.note("different-in-r", TIES, { difference: "D1650" });
        if (confInt === true)
            draft.note("different-in-r", "in the normal approximation R finds the limits and the estimate to a tolerance of 1e-4, and can take the end of the range for the estimate.", { option: "confInt", difference: "D1652" });
    }),
    moodTest: twoSamples("mood.test", { alternative: ALTERNATIVE }),
    varTest: twoSamples("var.test", { ratio: num("ratio"), alternative: ALTERNATIVE, confLevel }),
    ksTest: twoSamples("ks.test", { alternative: ALTERNATIVE, exact: flag("exact") }),
    bartlettTest: { ...kSampleCode("bartlett.test"), arity: 3 },
    flignerTest: tiesNoted(kSampleCode("fligner.test")),
    quadeTest: tiesNoted(blockTestCode("quade.test")),
    leveneTest: {
        arity: 3,
        options: { center: "written" },
        write([y, g, given], draft) {
            const options = optionsOf(given, draft);
            const center = options && written({ center: { ...oneOf("center", "median", "mean"), code: (code) => code.replaceAll('"', "") } }, options, draft);
            const values = sampleCode(y, "y", draft);
            const labels = groupCode(g, undefined, draft);
            if (center === undefined || values === undefined || labels === undefined)
                return undefined;
            draft.packages.add("car");
            return rCall("car::leveneTest", [values, labels, ...center]);
        },
    },
    cochranQTest: {
        arity: 2,
        options: { levels: "refused" },
        write: (args, draft) => {
            const [y, given] = args;
            if (isObject(given) && given.levels !== undefined)
                return draft.refuse("option", "DescTools' CochranQTest has no levels: give the outcomes as 0 and 1.", { option: "levels" });
            const code = kindCode(y, "matrix", "y", draft);
            if (code === undefined)
                return undefined;
            draft.packages.add("DescTools");
            return rCall("DescTools::CochranQTest", [code]);
        },
    },
    gTest: htest("DescTools::GTest", ["table"], { correct: oneOf("correct", "none", "williams", "yates"), p: { kind: "sample", name: "p" }, rescaleP: flag("rescale.p") }, { notes: [{ message: "R's p-value is 0 below about 1e-16.", difference: "D0072" }] }),
    poissonTest: htest("poisson.test", ["numbers"], { T: { kind: "numbers", name: "T" }, r: num("r"), alternative: ALTERNATIVE, confLevel }, {
        check([x], options, draft) {
            const { r } = options;
            if (isTwoSided(options))
                tieNote(draft, poissonTies(x, options));
            if (r !== undefined && r !== 1 && !(typeof x === "number" || (isVector(x) && x.length === 1)))
                draft.note("different-in-r", "R's expected count of two rates is that of the ratio 1 / r; the p-value and the interval agree.", { option: "r", difference: "D1657" });
            return true;
        },
    }),
    propTest: {
        ...simple({
            r: "prop.test", args: ["operand", { kind: "numbers", optional: true }], options: { p: { kind: "numbers", name: "p" }, alternative: ALTERNATIVE, confLevel, correct: flag("correct") },
            check([x], { p, correct }, draft) {
                if (p !== undefined && correct !== false && !(typeof x === "number" || (isVector(x) && x.length !== 2))) {
                    draft.note("different-in-r", "for two groups close to p R's continuity correction exceeds the distance.", { option: "p", difference: "D1656" });
                }
                return true;
            },
        }),
    },
    pairwisePropTest: htest("pairwise.prop.test", ["sample", "sample"], { pAdjustMethod: oneOf("p.adjust.method", ...P_ADJUST), correct: flag("correct") }),
    pAdjust: {
        ...simple({ r: "p.adjust", args: ["sample", { kind: P_ADJUST, name: "method", optional: true }], options: { method: oneOf("method", ...P_ADJUST), n: num("n") } }),
        arity: 2,
    },
    pearsonTest: htest("nortest::pearson.test", ["sample"], { nClasses: num("n.classes"), adjust: flag("adjust") }),
    pgrubbs: grubbs("pgrubbs"),
    qgrubbs: grubbs("qgrubbs"),
    zTest: htest("BSDA::z.test", ["sample", { kind: "sample", name: "y", optional: true }], { sigmaX: num("sigma.x"), sigmaY: num("sigma.y"), mu: num("mu"), alternative: ALTERNATIVE, confLevel }, { check: (_args, { alternative }, draft) => { if (alternative !== undefined && !chosen(alternative, "two.sided"))
            draft.note("different-in-r", "R gives NA for the limit that is infinite.", { option: "alternative" }); return true; } }),
    tamhaneT2Test: {
        arity: 3,
        options: { welch: "written", levels: "written" },
        optionsAt: (args) => (isObject(args[1]) ? 1 : 2),
        write(args, draft) {
            const listed = isObject(args[1]) || args[1] === undefined;
            const options = optionsOf(isObject(args[1]) ? args[1] : args[2], draft);
            const welch = options && written({ welch: flag("welch") }, options, draft);
            if (options === undefined || welch === undefined)
                return undefined;
            draft.packages.add("PMCMRplus");
            if (!listed)
                return callOf("PMCMRplus::tamhaneT2Test", [sampleCode(args[0], "x", draft), groupCode(args[1], options.levels, draft), ...welch]);
            if (options.levels !== undefined)
                return draft.refuse("option", "'levels' is for the form with labels", { option: "levels" });
            return callOf("PMCMRplus::tamhaneT2Test", [samplesCode(args[0], draft), ...welch]);
        },
    },
    dscfAllPairsTest: { ...allPairsCode("dscfAllPairsTest"), arity: 3 },
    scheffeTest: { ...allPairsCode("scheffeTest"), arity: 3 },
    scheffePostHoc,
    glhtDunnett,
    dunnTest: {
        arity: 3,
        options: { method: "written", altp: "written", levels: "written" },
        write([x, g, given], draft) {
            const options = optionsOf(given, draft);
            const shared = options && written({ method: oneOf("method", "none", "bonferroni", "sidak", "holm", "hs", "hochberg", "bh", "by"), altp: flag("altp") }, options, draft);
            if (options === undefined || shared === undefined)
                return undefined;
            if (["holm", "hs", "hochberg", "bh", "by"].includes(options.method))
                draft.note("different-in-r", "equal p-values get different adjusted values in dunn.test, the same in rStats.js.", { option: "method", difference: "D1329" });
            draft.packages.add("dunn.test");
            return callOf("dunn.test::dunn.test", [sampleCode(x, "x", draft), groupCode(g, options.levels, draft), ...shared, "kw = FALSE", "table = FALSE"]);
        },
    },
    kwManyOneDunnTest: manyToOne("kwManyOneDunnTest", { alternative: ALTERNATIVE, pAdjustMethod: ADJUST }, singleStep),
    kwManyOneConoverTest: manyToOne("kwManyOneConoverTest", { alternative: ALTERNATIVE, pAdjustMethod: ADJUST }, singleStep),
    manyOneUTest: manyToOne("manyOneUTest", { alternative: ALTERNATIVE, pAdjustMethod: ADJUST }, (args, options, draft) => {
        const unequal = unequalGroups(args[0], args[1]);
        const why = "with groups of unequal size PMCMRplus centres the U statistics wrongly.";
        if (unequal === true)
            return draft.refuse("different-in-r", why, { difference: "D1596" }) !== undefined;
        if (unequal === undefined)
            draft.note("different-in-r", why, { difference: "D1596" });
        return singleStep(args, options, draft);
    }),
    williamsTest: manyToOne("williamsTest", { alternative: oneOf("alternative", "greater", "less") }),
    shirleyWilliamsTest: {
        ...manyToOne("shirleyWilliamsTest", { alternative: ALTERNATIVE, method: oneOf("method", "look-up", "boot") }, (_args, { alternative, method }, draft) => {
            if (alternative === undefined || "two.sided".startsWith(String(alternative)) || method === "boot") {
                return draft.refuse("different-in-r", "the permutation test of PMCMRplus takes the upward statistic only. The alternatives \"greater\" and \"less\" with the look-up method agree.", { option: "alternative", difference: "D1658" }) !== undefined;
            }
            return true;
        }),
        options: { alternative: "written", method: "written", nperm: "refused", levels: "written" },
    },
    frdAllPairsNemenyiTest: blocked("frdAllPairsNemenyiTest", {}, false),
    frdAllPairsConoverTest: blocked("frdAllPairsConoverTest", { pAdjustMethod: ADJUST }, true),
    frdManyOneNemenyiTest: blocked("frdManyOneNemenyiTest", { alternative: ALTERNATIVE }, true, (_options, draft) => draft.note("different-in-r", SIMULATED, { difference: "D0885" })),
    free1way,
    free1waySummary: htest("summary", ["fit"], { test: oneOf("test", "Permutation", "Wald", "LRT", "Rao"), alternative: ALTERNATIVE }, {
        data: [0],
        check(_args, { test, alternative }, draft) {
            if (alternative === undefined || chosen(alternative, "two.sided"))
                return true;
            const why = "the p values of the coefficients are one-sided in R and two-sided in rStats.js";
            if (test === undefined)
                return draft.refuse("different-in-r", `${why}.`, { option: "alternative" });
            draft.note("different-in-r", `${why}; that of the test agrees.`, { option: "alternative" });
            return true;
        },
    }),
    free1wayConfint: htest("confint", ["fit"], { test: oneOf("test", "Permutation", "Wald", "LRT", "Rao"), level: num("level"), what: oneOf("what", "shift", "PI", "AUC", "OVL") }, {
        data: [0],
        check(_args, { test }, draft) {
            if (test === undefined || chosen(test, "Permutation"))
                return draft.refuse("different-in-r", "the interval of the permutation test, the default, is another one in R: rStats.js inverts the test at every shift. Give another 'test', such as \"Wald\".", { option: "test", difference: "D0942" });
            if (!chosen(test, "Wald"))
                draft.note("different-in-r", "R's search for these limits stops after about 5 digits.", { option: "test" });
            return true;
        },
    }),
    mauchlyTest: mauchly,
    cronbachAlpha: htest("psych::alpha", [RATINGS]),
    ICC: simple({
        r: "psych::ICC", args: [RATINGS], options: { alpha: num("alpha"), confLevel: num("alpha", (code) => `1 - ${code}`), lmer: flag("lmer") },
        check(_args, { alpha, confLevel: level, lmer }, draft) {
            if (alpha !== undefined && level !== undefined)
                return draft.refuse("option", "give 'alpha' or 'confLevel', not both", { option: "confLevel" }) !== undefined;
            if (lmer !== false)
                draft.note("different-in-r", "psych takes the mean squares from a fit of lme4 that stops early: every value is about 1e-5 to 1e-4 off. With lmer: false they agree.", { option: "lmer", difference: "D0130" });
            return true;
        },
    }),
    icc: htest("irr::icc", [RATINGS], { model: oneOf("model", "oneway", "twoway"), type: oneOf("type", "consistency", "agreement"), unit: oneOf("unit", "single", "average"), r0: num("r0"), confLevel }),
    kendallW: htest("irr::kendall", [RATINGS], { correct: flag("correct") }),
    omega: {
        arity: 2,
        options: { nfactors: "written", covmat: "written" },
        write([x, given], draft) {
            const options = optionsOf(given, draft);
            if (options === undefined)
                return undefined;
            const { covmat, nfactors } = options;
            const data = kindCode(covmat ?? x, "matrix", covmat === undefined ? "x" : "covmat", draft);
            const count = nfactors === undefined ? undefined : kindCode(nfactors, "number", "nfactors", draft, "nfactors");
            draft.note("different-in-r", "psych's search can stop at a minimum of the residual sum of squares that is not the smallest.", { difference: "D1719" });
            if (draft.unsupported.length > 0)
                return undefined;
            draft.packages.add("psych");
            draft.note("different-in-r", "where a uniqueness reaches its lower bound psych's fit stops above the minimum.", { difference: "D0135" });
            return rCall("psych::omega", [data, count && rArg("nfactors", count), "plot = FALSE"]);
        },
    },
    factanal,
    polyserial: htest("polycor::polyserial", ["sample", "sample"], { ML: flag("ML"), stdErr: flag("std.err") }, {
        check(_args, { ML, stdErr }, draft) {
            if (ML === true || stdErr === true)
                draft.note("different-in-r", "polycor's search stops earlier: the estimate agrees to about 3 digits.", { option: ML === true ? "ML" : "stdErr" });
            return true;
        },
    }),
    blandAltman: htest("BlandAltmanLeh::bland.altman.stats", ["sample", "sample"], {
        two: num("two"), mode: num("mode"), confLevel: num("conf.int"), ciMethod: { ignored: true },
    }, {
        check(_args, { ciMethod }, draft) {
            return !(typeof ciMethod === "string" && "exact".startsWith(ciMethod)) || draft.refuse("not-in-r", "BlandAltmanLeh has the approximate interval of the limits only.", { option: "ciMethod", difference: "D0503" }) !== undefined;
        },
    }),
    blandAltmanRegression: none(3, ["two", "mode"], "BlandAltmanLeh has no limits of agreement by regression."),
    blandAltmanRepeated: none(4, ["trueValue", "ySubject", "two", "mode", "method", "confLevel"], "BlandAltmanLeh has no limits of agreement for repeated measurements."),
    mcreg: simple({
        r: "mcr::mcreg", args: ["sample", "sample"], options: MCR,
        check(_args, { methodCi, methodReg, rngSeed }, draft) {
            if (methodCi === "bootstrap" || methodCi === "nestedbootstrap") {
                if (rngSeed === undefined)
                    draft.note("random", "The resamples are random: the same limits need the same rngSeed (rng.seed).", { option: "rngSeed" });
            }
            if (methodReg === "PBequi" && (methodCi === undefined || methodCi === "analytical")) {
                draft.note("different-in-r", "for data far from a line the analytical standard errors can differ; the coefficients agree.", { option: "methodReg" });
            }
            if (methodReg === "Deming")
                draft.note("different-in-r", "for an error ratio far below 1 mcr's slope loses digits.", { option: "errorRatio", difference: "D0083" });
            return true;
        },
        // (mcr's default is the bootstrap)
        wrap: (call, { methodCi, methodReg }) => (methodCi === undefined ? `${call.slice(0, -1)}, method.ci = "${methodReg === "WDeming" ? "jackknife" : "analytical"}")` : call),
    }),
    tost: htest("equivalence::tost", ["sample", "sample"], { epsilon: num("epsilon"), paired: flag("paired"), varEqual: flag("var.equal"), confLevel, alpha: num("conf.level", (code) => `1 - ${code}`) }, {
        check(_args, { alpha, confLevel: level }, draft) {
            return alpha === undefined || level === undefined || draft.refuse("option", "give 'alpha' or 'confLevel', not both", { option: "confLevel" }) !== undefined;
        },
    }),
    tTOST: htest("TOSTER::t_TOST", [{ kind: "sample", name: "x" }, { kind: "sample", name: "y", optional: true }], { ...BOUNDS, ...EQUIVALENCE, ...STANDARDISED }, { check: toster, notes: [NCT] }),
    tsumTOST: {
        arity: 2,
        data: [0],
        options: same({ ...BOUNDS, ...EQUIVALENCE, ...STANDARDISED }),
        write([stats, given], draft) {
            if (!isObject(stats))
                return draft.refuse("form", "the statistics must be an object, { m1, sd1, n1, ... }");
            const names = ["m1", "sd1", "n1", "m2", "sd2", "n2", "r12"].filter((k) => stats[k] !== undefined);
            return htest("TOSTER::tsum_TOST", names.map((name) => ({ kind: "number", name })), { ...BOUNDS, ...EQUIVALENCE, ...STANDARDISED }, { check: toster, notes: [NCT] }).write([...names.map((k) => stats[k]), given], draft);
        },
    },
    logTOST: htest("TOSTER::log_TOST", [{ kind: "sample", name: "x" }, { kind: "sample", name: "y" }], { eqb: { kind: "numbers", name: "eqb" }, ...EQUIVALENCE, null: num("null") }, {
        check(_args, { null: ratio }, draft) {
            return ratio === undefined || ratio === 1 || draft.refuse("different-in-r", "TOSTER takes the ratio of the null hypothesis off some of the values only.", { option: "null", difference: "D0498" }) !== undefined;
        },
    }),
    wilcoxTOST: htest("TOSTER::wilcox_TOST", [{ kind: "sample", name: "x" }, { kind: "sample", name: "y", optional: true }], {
        ...BOUNDS, hypothesis: oneOf("hypothesis", "EQU", "MET"), paired: flag("paired"), ses: oneOf("ses", "rb", "odds", "logodds", "cstat"), alpha: num("alpha"), mu: num("mu"),
        digitsRank: { refused: "TOSTER's wilcox_TOST has no digits.rank." },
    }, {
        check([, y], { mu, ses, paired }, draft) {
            if (mu !== undefined && mu !== 0)
                return draft.refuse("different-in-r", "TOSTER does not take mu off the bounds.", { option: "mu", difference: "D1072" }) !== undefined;
            if (ses === "logodds")
                return draft.refuse("different-in-r", "TOSTER stops for the log odds.", { option: "ses", difference: "D1072" }) !== undefined;
            if (paired === true || y === undefined)
                draft.note("different-in-r", "TOSTER's effect size of pairs and of one sample has the opposite sign (rank-biserial), or is that of y against x; the tests and the location agree.", { option: "ses", difference: "D1072" });
            draft.note("different-in-r", "differences that are equal but for the rounding of the computer are ties in rStats.js, not in R.", { difference: "D1650" });
            return true;
        },
    }),
    bootTTOST: none(3, ["eqb", "lowEqbound", "highEqbound", "hypothesis", "paired", "varEqual", "alpha", "mu", "eqboundType", "biasCorrection", "rmCorrection", "glass", "R", "bootCi"], "TOSTER takes the variance of a resample about its mean moved to the null, not about its own.", { code: "different-in-r", difference: "D1082" }),
    binomDiffEquivalenceTest: none(5, ["margin", "method", "alpha"], "no package used here has the equivalence test of two proportions with these methods.", { difference: "D0500" }),
};
