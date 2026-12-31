// The R code of the ROC curves (rCode): pROC.
//
// Written for rStats.js (no ported code) from the help pages of pROC.
import { LEVEL_ORDER, orderedCode, sampleCode } from "./data.js";
import { modelFrameCode } from "./frame.js";
import { callOf, isObject, optionsOf } from "./options.js";
import { flag, kindCode, num, oneOf, simple } from "./simple.js";
import { isRef, rArg, ref } from "./text.js";
const PARTIAL = { partialAuc: { kind: "sample", name: "partial.auc" }, focus: oneOf("partial.auc.focus", "specificity", "sensitivity"), correct: flag("partial.auc.correct") };
const BOOT = { bootN: num("boot.n"), bootStratified: flag("boot.stratified") };
const BEST = { bestMethod: oneOf("best.method", "youden", "closest.topleft", "topleft"), bestWeights: { kind: "sample", name: "best.weights" } };
const ALTERNATIVE = oneOf("alternative", "two.sided", "less", "greater");
const chosen = (value, name) => typeof value === "string" && value !== "" && name.startsWith(value);
/** A curve is made without a partial area: pROC takes the arguments here only with reuse.auc = FALSE */
const partial = (call, { partialAuc }) => (partialAuc === undefined ? call : `${call.slice(0, -1)}, reuse.auc = FALSE)`);
const resampled = (draft) => {
    draft.note("random", "The resamples are random: set.seed() before the call and setSeed() of rStats.js with the same number give the same values.");
    return true;
};
/** Obuchowski's variance: pROC exchanges the standard deviations */
const obuchowski = ({ method, partialAuc }, draft) => {
    if (!chosen(method, "obuchowski"))
        return true;
    if (partialAuc !== undefined)
        return draft.refuse("different-in-r", "Obuchowski's variance of a partial area: pROC takes the limits of the specificity for those of the false positive rate.", { option: "partialAuc", difference: "D1601" }) !== undefined;
    draft.note("different-in-r", "Obuchowski's variance: pROC exchanges the two standard deviations of the binormal model, so that the values differ where these are not equal.", { option: "method", difference: "D1601" });
    return true;
};
const usesBootstrap = ({ method, partialAuc }) => (method === undefined ? partialAuc !== undefined : chosen(method, "bootstrap"));
const curve = (r, args, options, more = {}) => simple({ r: `pROC::${r}`, args: ["fit", ...args], options, data: [0], ...more });
const intervals = (r, name) => curve(r, [{ kind: "numbers", name, optional: true }], { confLevel: num("conf.level"), ...BOOT }, {
    check([, at], _options, draft) {
        if (at === undefined)
            draft.note("different-in-r", "R's points seq(0, 1, 0.1) are not exactly 0.3, 0.6 and 0.7: a point of the curve there can be missed.", { difference: "D1646" });
        return resampled(draft);
    },
});
const multiclass = simple({
    r: "pROC::multiclass.roc", args: ["vector", "columns"], options: { levels: { kind: "vector", name: "levels" }, direction: oneOf("direction", "auto", "<", ">") }, data: [1], optionsAt: () => 2,
});
const roc = {
    arity: 3,
    options: { levels: "written", direction: "written", naRm: "written" },
    data: [0],
    optionsAt: (args) => (isObject(args[0]) && !isRef(args[0]) ? 1 : 2),
    write(args, draft) {
        const [x, y] = args;
        const samples = isObject(x) && !isRef(x);
        const options = optionsOf(args[samples ? 1 : 2], draft);
        if (options === undefined)
            return undefined;
        draft.packages.add("pROC");
        const { levels, direction, naRm } = options;
        const more = [
            levels === undefined ? "" : (kindCode(levels, "vector", "levels", draft, "levels") ?? "").replace(/^(.+)$/s, "levels = $1"),
            direction === undefined ? "" : (kindCode(direction, ["auto", "<", ">"], "direction", draft, "direction") ?? "").replace(/^(.+)$/s, "direction = $1"),
            naRm === undefined ? "" : (kindCode(naRm, "boolean", "naRm", draft, "naRm") ?? "").replace(/^(.+)$/s, "na.rm = $1"),
        ];
        if (samples) {
            const { controls, cases } = x;
            return callOf("pROC::roc", [rArg("controls", sampleCode(controls, "controls", draft) ?? ""), rArg("cases", sampleCode(cases, "cases", draft) ?? ""), ...more]);
        }
        if (typeof x === "string") {
            const frame = modelFrameCode(x, y, { factorResponse: isObject(y) }, draft);
            if (isRef(y) && levels === undefined)
                draft.note("level-order", LEVEL_ORDER, { variables: [x.split("~")[0].trim()], difference: "D0450" });
            return frame && callOf("pROC::roc", [frame.formula, rArg("data", frame.data), ...more]);
        }
        return callOf("pROC::roc", [levels === undefined ? orderedCode(x, "response", draft) : kindCode(x, "vector", "response", draft), sampleCode(y, "predictor", draft), ...more]);
    },
};
const TEST = {
    method: oneOf("method", "delong", "bootstrap", "venkatraman", "specificity", "sensitivity"), specificity: num("specificity"), sensitivity: num("sensitivity"), ...PARTIAL,
    alternative: ALTERNATIVE, paired: flag("paired"), confLevel: num("conf.level"), ...BOOT,
};
const testCheck = (_args, options, draft) => {
    const { method } = options;
    if (chosen(method, "venkatraman")) {
        draft.note("different-in-r", "Venkatraman's test: with tied values pROC's result depends on the order of the rows, and for two curves of different sizes on which is first.", { option: "method", difference: "D1645" });
        return resampled(draft);
    }
    return usesBootstrap(options) || chosen(method, "specificity") || chosen(method, "sensitivity") ? resampled(draft) : true;
};
const testOfCurves = simple({ r: "pROC::roc.test", args: ["fit", "fit"], options: TEST, check: testCheck, wrap: partial });
const rocOptions = { levels: "written", direction: "written" };
const rocTest = {
    ...testOfCurves,
    options: { ...testOfCurves.options, ...rocOptions },
    arity: 4,
    data: [0, 1],
    optionsAt: (args) => (args[2] === undefined || isObject(args[2]) ? (args[3] === undefined && !isRef(args[2]) ? 2 : 3) : 3),
    write(args, draft) {
        const [response, first, second, given] = args;
        const scores = second !== undefined && (isRef(second) || !isObject(second));
        const options = optionsOf(scores ? given : second, draft);
        if (options === undefined)
            return undefined;
        const { levels, direction, ...more } = options;
        if (!scores) {
            if (levels !== undefined || direction !== undefined)
                return draft.refuse("option", "'levels' and 'direction' are for the form with scores", { option: levels === undefined ? "direction" : "levels" });
            return testOfCurves.write([response, first, more], draft);
        }
        // (the two curves first: a partial area is not taken in pROC's form with scores)
        const [one, two] = [first, second].map((x) => roc.write([response, x, { ...(levels === undefined ? {} : { levels }), ...(direction === undefined ? {} : { direction }) }], draft));
        return one === undefined || two === undefined ? undefined : testOfCurves.write([ref(one), ref(two), more], draft);
    },
};
const POWER = {
    auc: num("auc"), ncontrols: num("ncontrols"), ncases: num("ncases"), sigLevel: num("sig.level"), power: num("power"), kappa: num("kappa"), alternative: oneOf("alternative", "two.sided", "one.sided"),
};
const ONE_BOOTSTRAP = "pROC draws one bootstrap only for the three variances: its power is off or NaN.";
const PAIR = {
    ...POWER, method: oneOf("method", "delong", "bootstrap", "obuchowski"),
    ...Object.fromEntries(["bootN", "bootStratified", "partialAuc", "focus", "correct"].map((k) => [k, { refused: ONE_BOOTSTRAP, code: "different-in-r", difference: "D1353" }])),
};
const nullable = ["sigLevel", "power"];
const one = simple({ r: "pROC::power.roc.test", args: [], options: POWER, nullable, notes: [{ message: "pROC solves for the area with uniroot's default tolerance: it agrees to about 4 digits.", difference: "D0890" }] });
const oneCurve = simple({
    r: "pROC::power.roc.test", args: ["fit"], options: POWER, nullable,
    check(_args, { ncases, ncontrols }, draft) {
        const own = ncases !== undefined ? "ncases" : ncontrols !== undefined ? "ncontrols" : undefined;
        return own === undefined ? true : draft.refuse("option", "R takes the numbers of cases and controls from the curve: give its area as 'auc' instead", { option: own });
    },
});
const twoCurves = simple({
    r: "pROC::power.roc.test", args: ["fit", "fit"], options: PAIR, nullable,
    check(_args, options, draft) {
        const { method, kappa } = options;
        if (chosen(method, "bootstrap"))
            return draft.refuse("different-in-r", ONE_BOOTSTRAP, { option: "method", difference: "D1353" }) !== undefined;
        if (kappa !== undefined && !chosen(method, "obuchowski"))
            return draft.refuse("different-in-r", "pROC uses kappa for the number of controls only: its number of cases does not depend on it.", { option: "kappa", difference: "D1600" }) !== undefined;
        if (method === undefined || chosen(method, "delong"))
            draft.note("different-in-r", "for curves with different numbers of cases and controls pROC leaves the ratio out of the variance.", { difference: "D1600" });
        return obuchowski(options, draft);
    },
});
const parameters = simple({
    r: "pROC::power.roc.test", args: [{ kind: "scalars" }], options: POWER, nullable, data: [0], optionsAt: () => 1,
});
const powerRocTest = {
    ...twoCurves,
    arity: 3,
    data: [0, 1],
    optionsAt: (args) => (isRef(args[0]) ? (isRef(args[1]) ? 2 : 1) : isObject(args[0]) && args[1] !== undefined ? 1 : 0),
    write(args, draft) {
        if (isRef(args[0]))
            return (isRef(args[1]) ? twoCurves : oneCurve).write(args, draft);
        return (isObject(args[0]) && args[1] !== undefined ? parameters : one).write(args, draft);
    },
};
export const ROC = {
    roc,
    auc: curve("auc", [], PARTIAL),
    ciAuc: curve("ci.auc", [], { confLevel: num("conf.level"), method: oneOf("method", "delong", "bootstrap"), ...BOOT, ...PARTIAL }, { check: (_args, options, draft) => (usesBootstrap(options) ? resampled(draft) : true), wrap: partial }),
    varRoc: curve("var", [], { method: oneOf("method", "delong", "bootstrap", "obuchowski"), ...BOOT, ...PARTIAL }, {
        check: (_args, options, draft) => obuchowski(options, draft) && (usesBootstrap(options) ? resampled(draft) : true), wrap: partial,
    }),
    covRoc: curve("cov", ["fit"], { method: oneOf("method", "delong", "bootstrap", "obuchowski"), ...BOOT, ...PARTIAL }, {
        data: [0, 1],
        check(_args, options, draft) {
            if (chosen(options.method, "obuchowski"))
                draft.note("different-in-r", "for curves of opposite directions pROC gives the covariance the wrong sign.", { option: "method", difference: "D1602" });
            return obuchowski(options, draft) && (usesBootstrap(options) ? resampled(draft) : true);
        },
        wrap: partial,
    }),
    ciSe: intervals("ci.se", "specificities"),
    ciSp: intervals("ci.sp", "sensitivities"),
    ciThresholds: curve("ci.thresholds", [{ kind: "values", name: "thresholds", optional: true }], { confLevel: num("conf.level"), ...BOOT, ...BEST }, { check: (_args, _options, draft) => resampled(draft) }),
    ciCoords: curve("ci.coords", [{ kind: "values", name: "x" }], {
        ret: { kind: "vector", name: "ret", code: (code) => code.replace("lrPos", "lr_pos").replace("lrNeg", "lr_neg").replace("closestTopleft", "closest.topleft") }, ...BEST, bestPolicy: oneOf("best.policy", "stop", "omit", "random"), confLevel: num("conf.level"), ...BOOT, input: oneOf("input", "threshold", "specificity", "sensitivity"),
    }, {
        check(_args, { bestPolicy }, draft) {
            if (bestPolicy === "omit")
                return draft.refuse("different-in-r", "with best.policy = \"omit\" pROC mixes up the resamples.", { option: "bestPolicy", difference: "D1068" }) !== undefined;
            if (bestPolicy === "random")
                draft.note("different-in-r", "pROC can miss a tie of the best threshold, and then draws another one.", { option: "bestPolicy", difference: "D1068" });
            return resampled(draft);
        },
    }),
    coords: curve("coords", [{ kind: "values", name: "x", optional: true }], { ...BEST, input: oneOf("input", "threshold", "specificity", "sensitivity") }, {
        check([, x], _options, draft) {
            if (x === "best")
                draft.note("different-in-r", "pROC can miss a threshold tied for the best, by rounding.", { difference: "D0138" });
            return true;
        },
        wrap: (call) => `${call.slice(0, -1)}, ret = "all")`,
    }),
    rocTest,
    smoothRoc: curve("smooth", [], {
        method: oneOf("method", "binormal", "density", "fitdistr"), n: num("n"), bw: { kind: "scalar", name: "bw" }, adjust: num("adjust"), kernel: { kind: "string", name: "kernel" },
        density: { kind: "string", name: "density" }, densityControls: { kind: "string", name: "density.controls" }, densityCases: { kind: "string", name: "density.cases" },
    }, {
        check(_args, { method, density, densityControls, densityCases }, draft) {
            if (!chosen(method, "fitdistr"))
                return true;
            const used = [density, densityControls, densityCases];
            if (used.some((d) => d === "poisson" || d === "geometric"))
                return draft.refuse("different-in-r", "pROC evaluates a discrete density between the whole numbers.", { option: "density", difference: "D1604" }) !== undefined;
            if (used.some((d) => ["logistic", "cauchy", "gamma", "weibull"].includes(d)))
                draft.note("different-in-r", "MASS's fitdistr stops before the optimum: the sensitivities differ by up to 1e-4.", { option: "density", difference: "D1584" });
            return true;
        },
    }),
    multiclassRoc: {
        ...multiclass,
        write([response, predictor, options, ...more], draft) {
            const given = isObject(options) && options.levels !== undefined;
            const labels = given ? undefined : orderedCode(response, "response", draft);
            return !given && labels === undefined ? undefined : multiclass.write([labels === undefined ? response : ref(labels), predictor, options, ...more], draft);
        },
    },
    powerRocTest,
};
