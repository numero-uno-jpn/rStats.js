// The R code of the time series functions (rCode).
//
// Written for rStats.js (no ported code) from the help pages of stats (arima, ar, StructTS, HoltWinters, stl, spectrum,
// kernel, KalmanLike, ...), forecast 9.1.0 and tseries.
import { callOf, isObject, naActionOption, optionsOf } from "./options.js";
import { flag, kindCode, none, num, oneOf, simple } from "./simple.js";
import { sampleCode } from "./data.js";
import { covariates } from "./survival.js";
import { isRef, isVector, operand, rArg, rCall, ref, rName, rString, rVector } from "./text.js";
const numbers = (name) => ({ kind: "numbers", name });
const sample = (name) => ({ kind: "sample", name });
/** Fixed values, NaN for those to estimate (R's NA) */
const partly = (name) => ({ kind: "numbers", name, code: (c) => c.replace(/\bNaN\b/g, "NA_real_") });
const COEFFICIENTS = { kind: "numbers" };
/** No coefficients, [], are numeric(0) */
const withNone = (entry) => ({ ...entry, write: (args, draft) => entry.write(args.map((v) => (isVector(v) && !isRef(v) && v.length === 0 ? ref("numeric(0)") : v)), draft) });
const TIGHT = "optim.control = list(reltol = 1e-14, maxit = 1000)";
const OPTIMUM = { message: "R's search can stop before the maximum of the likelihood, or at a lower one: rStats.js then has a higher likelihood, and other estimates and forecasts.", difference: "D0802" };
const ARIMA = [
    { message: "R's search can stop before the maximum of the likelihood, or at a lower one, even with the narrow criterion of the code.", difference: "D1034" },
    { message: "for a differenced model R's likelihood depends on the level of the series.", difference: "D1661" },
];
/** A ts() of the numbers, where the frequency matters */
function seriesCode(x, frequency, draft, always = false) {
    const code = sampleCode(x, "x", draft);
    const f = frequency === undefined ? undefined : kindCode(frequency, "number", "frequency", draft, "frequency");
    if (code === undefined || (frequency !== undefined && f === undefined))
        return undefined;
    return f === undefined || f === "1" ? (always && !isRef(x) ? rCall("ts", [code]) : code) : rCall("ts", [code, rArg("frequency", f)]);
}
/** A function of a series, with its frequency among the options */
function series({ args = [], frequency = true, always_ts: ts = false, ...spec }) {
    const inner = simple({ optionsAt: () => 1 + args.length, ...spec, args: ["data", ...args], options: spec.options ?? {}, data: [0] });
    const at = 1 + args.length;
    return {
        ...inner, arity: at + (Object.keys(spec.options ?? {}).length > 0 || frequency ? 1 : 0), optionsAt: () => at,
        options: { ...inner.options, ...(frequency ? { frequency: "written" } : {}) },
        write(given, draft) {
            const options = optionsOf(given[at], draft);
            if (options === undefined)
                return undefined;
            const { frequency: f, ...own } = options;
            const x = seriesCode(given[0], frequency ? f : undefined, draft, ts);
            return x === undefined ? undefined : inner.write([ref(x), ...given.slice(1, at), own], draft);
        },
    };
}
const forecasts = (r, options, more = {}) => series({ r: `forecast::${r}`, options: { h: num("h"), level: numbers("level"), ...options }, always_ts: true, ...more });
const ofFit = (r, pack, options = {}, more = {}) => simple({ r, args: ["fit"], data: [0], options, ...(pack === undefined ? {} : { packages: [pack], setup: [`library(${pack})`] }), ...more });
/** Regressors, one array per column */
function regressorsCode(xreg, names, draft, option = "xreg") {
    if (isRef(xreg))
        return xreg.text;
    if (!isVector(xreg) || !Array.prototype.every.call(xreg, isVector))
        return draft.refuse("value", `'${option}' must be an array of columns`, { option });
    const list = Array.from(xreg);
    const labels = isVector(names) ? Array.from(names) : list.map((_, i) => (list.length === 1 ? "xreg" : `xreg${i + 1}`));
    return rCall("cbind", list.map((v, i) => rArg(rName(String(labels[i])), rVector(v))));
}
/** Replaces the regressors by their R code, then writes the rest */
const withRegressors = (entry, at) => ({
    ...entry,
    options: { ...entry.options, xregNames: "written" },
    write(args, draft) {
        const options = args[at];
        if (!isObject(options) || isRef(options))
            return entry.write(args, draft);
        const { xreg, xregNames, ...rest } = options;
        if (xreg === undefined)
            return entry.write([...args.slice(0, at), rest], draft);
        const code = regressorsCode(xreg, xregNames, draft);
        return code === undefined ? undefined : entry.write([...args.slice(0, at), { ...rest, xreg: ref(code) }], draft);
    },
});
const XREG = { kind: "matrix", name: "xreg" };
const METHOD = oneOf("method", "CSS-ML", "ML", "CSS");
const tidy = (_args, { method }, draft) => {
    if (method === "CSS")
        draft.note("different-in-r", "with method \"CSS\", an MA part and missing values R leaves out all that follows the first missing value.", { option: "method", difference: "D1705" });
    return true;
};
const arima = withRegressors(series({
    r: "arima",
    options: {
        order: numbers("order"), seasonal: { kind: "data", name: "seasonal" }, xreg: XREG, includeMean: flag("include.mean"), transformPars: flag("transform.pars"), fixed: partly("fixed"), init: partly("init"),
        method: METHOD, nCond: num("n.cond"), kappa: num("kappa"), hessian: { ignored: true },
    },
    always: [TIGHT], notes: ARIMA, check: tidy,
}), 1);
const arimaEntry = {
    ...arima,
    options: { ...arima.options, "seasonal.order": "written", "seasonal.period": "written" },
    write([x, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const { seasonal } = options;
        let code = seasonal;
        if (isVector(seasonal))
            code = ref(rVector(seasonal));
        else if (isObject(seasonal) && !isRef(seasonal)) {
            const { order, period } = seasonal;
            const o = kindCode(order, "numbers", "seasonal.order", draft, "seasonal.order");
            const p = period === undefined ? "" : kindCode(period, "number", "seasonal.period", draft, "seasonal.period");
            if (o === undefined || p === undefined)
                return undefined;
            code = ref(rCall("list", [rArg("order", o), ...(p === "" ? [] : [rArg("period", p)])]));
        }
        if (options.hessian !== undefined)
            draft.note("different-in-r", "'hessian' has no argument in R: \"exact\" gives other standard errors than R's.", { option: "hessian" });
        return arima.write([x, { ...options, ...(code === undefined ? {} : { seasonal: code }) }], draft);
    },
};
const LAMBDA = { kind: "scalar", name: "lambda" };
const dates = (r, options = {}) => ({
    arity: 1,
    options: Object.fromEntries(["startYear", "startPeriod", "n", "frequency", ...Object.keys(options)].map((k) => [k, "written"])),
    optionsAt: () => 0,
    write([given], draft) {
        const own = optionsOf(given, draft);
        if (own === undefined)
            return undefined;
        const { startYear, startPeriod = 1, n, frequency = 12 } = own;
        const [y, p, count, f] = [startYear, startPeriod, n, frequency].map((v, i) => kindCode(v, "number", ["startYear", "startPeriod", "n", "frequency"][i], draft));
        if ([y, p, count, f].includes(undefined))
            return undefined;
        draft.packages.add("forecast");
        if (r !== "monthdays")
            draft.note("different-in-r", r === "easter" ? "before the year 1000 R's dates are wrong." : "R counts the closings of 2018-12-05 and 2025-01-09 in New York as business days.", { difference: r === "easter" ? "D1248" : "D1613" });
        return callOf(`forecast::${r}`, [`ts(seq_len(${count}), start = c(${y}, ${p}), frequency = ${f})`, ...Object.entries(options).filter(([k]) => own[k] !== undefined).map(([k, a]) => ((c) => c && rArg(a.name, c))(kindCode(own[k], a.kind, k, draft, k)))]);
    },
});
const seasonalTerms = (r, withK) => ({
    arity: 1,
    options: { frequency: "written", n: "written", h: "written", ...(withK ? { K: "written" } : { start: "written" }) },
    optionsAt: () => 0,
    write([given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const { frequency, n, start, K, h } = options;
        const code = (v, k) => (v === undefined ? "" : kindCode(v, "number", k, draft, k));
        const [f, count, s, k, ahead] = [code(frequency, "frequency"), code(n, "n"), code(start, "start"), code(K, "K"), code(h, "h")];
        if ([f, count, s, k, ahead].includes(undefined) || f === "" || count === "")
            return draft.unsupported.length > 0 ? undefined : draft.refuse("value", "'frequency' and 'n' are needed");
        draft.packages.add("forecast");
        return callOf(`forecast::${r}`, [`ts(seq_len(${count}), ${s === "" ? "" : `start = c(1, ${s}), `}frequency = ${f})`, k === "" ? "" : rArg("K", k), ahead === "" ? "" : rArg("h", ahead)]);
    },
});
/** A kernel given by its coefficients */
function kernelCode(k, draft) {
    if (isRef(k))
        return k.text;
    if (!isObject(k) || !isVector(k.coef))
        return draft.refuse("value", "the kernel must be one of kernel() or an R expression (ref)");
    return rCall("kernel", [rVector(k.coef), ...(typeof k.name === "string" ? [rArg("name", rString(k.name))] : [])]);
}
const ofKernel = (write, arity = 1) => ({
    arity, options: {}, data: [0],
    write(args, draft) {
        const k = kernelCode(args[0], draft);
        return k === undefined ? undefined : write(k, args, draft);
    },
});
const complexCode = (z, draft) => {
    if (!isObject(z) || isRef(z))
        return sampleCode(z, "z", draft);
    const [re, im] = [sampleCode(z.re, "re", draft), sampleCode(z.im, "im", draft)];
    return re && im && rCall("complex", [rArg("real", re), rArg("imaginary", im)]);
};
const inverse = (options, draft) => (options?.inverse === undefined ? "" : ((c) => c && rArg("inverse", c))(kindCode(options.inverse, "boolean", "inverse", draft, "inverse")));
/** A state-space model written out */
function modelCode(mod, draft) {
    if (isRef(mod))
        return mod.text;
    if (!isObject(mod))
        return draft.refuse("value", "the model must be an object or an R expression (ref)");
    const parts = Object.entries({ phi: "numbers", theta: "numbers", Delta: "numbers", Z: "numbers", h: "number", a: "numbers", T: "matrix", V: "matrix", P: "matrix", Pn: "matrix" })
        .filter(([k]) => mod[k] !== undefined).map(([k, kind]) => ((c) => c && rArg(k, c))(isVector(mod[k]) && mod[k].length === 0 ? "numeric(0)" : kindCode(mod[k], kind, k, draft, k)));
    return parts.includes(undefined) ? undefined : rCall("list", parts);
}
const kalman = (r, options, ahead = false) => ({
    arity: 3, data: [0, 1], optionsAt: () => 2,
    options: Object.fromEntries(Object.keys(options).map((k) => [k, "written"])),
    write([first, mod, given], draft) {
        const own = optionsOf(given, draft);
        if (own === undefined)
            return undefined;
        return callOf(r, [ahead ? kindCode(first, "number", "nAhead", draft) : sampleCode(first, "y", draft), modelCode(mod, draft), ...Object.entries(options).filter(([k]) => own[k] !== undefined).map(([k, a]) => ((c) => c && rArg(a.name, c))(kindCode(own[k], a.kind, k, draft, k)))]);
    },
});
const NIT = { kind: "number", name: "nit", code: (c) => `${c}L` };
/** na.action of the functions of a series, with na.pass and na.contiguous */
const seriesNa = (v, draft) => (v === "pass" || v === "contiguous" ? rArg("na.action", `na.${v}`) : naActionOption(v, draft));
const AR_METHODS = ["yule-walker", "burg", "ols", "mle"];
/** Several series, one array each, as the columns of a matrix */
function manyCode(x, frequency, draft) {
    if (isRef(x) || !isVector(x) || !isVector(x[0]))
        return seriesCode(x, frequency, draft);
    const code = rCall("cbind", Array.from(x, (v) => rVector(v)));
    const f = frequency === undefined ? undefined : kindCode(frequency, "number", "frequency", draft, "frequency");
    return frequency === undefined ? code : f && rCall("ts", [code, rArg("frequency", f)]);
}
const PGRAM = { spans: numbers("spans"), taper: num("taper"), pad: num("pad"), fast: flag("fast"), demean: flag("demean"), detrend: flag("detrend") };
const SPEC_AR = { nFreq: num("n.freq"), order: num("order") };
const spectrumOf = (which) => ({
    arity: 2, data: [0], optionsAt: () => 1,
    options: Object.fromEntries([
        "frequency", ...(which === "ar" ? ["nFreq", "order", "method"] : [...Object.keys(PGRAM), "kernel", "kernel.coef", "kernel.m", "kernel.name", "naAction"]), ...(which === "both" ? ["method", "nFreq", "order", "arMethod"] : []),
    ].map((k) => [k, "written"])),
    write([x, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const { frequency, kernel, naAction, method, arMethod } = options;
        const ar = which === "ar" || (which === "both" && method === "ar");
        if (which === "both" && method !== undefined && method !== "ar" && method !== "pgram")
            return draft.refuse("value", "unknown 'method'", { option: "method" });
        if (which === "ar" && isRef(x) && frequency !== undefined)
            return draft.refuse("option", "the frequency of an object of R is its own: ref(\"ts(x, frequency = 4)\")", { option: "frequency" });
        const own = ar ? SPEC_AR : PGRAM;
        const by = which === "ar" ? method : arMethod;
        return callOf(ar ? "spec.ar" : "spec.pgram", [
            manyCode(x, frequency, draft), ...Object.entries(own).filter(([k]) => options[k] !== undefined).map(([k, a]) => ((c) => c && rArg(a.name, c))(kindCode(options[k], a.kind, k, draft, k))),
            kernel === undefined || ar ? "" : ((c) => c && rArg("kernel", c))(kernelCode(kernel, draft)),
            !ar || by === undefined ? "" : ((c) => c && rArg("method", c))(kindCode(by, AR_METHODS, "method", draft, "method")),
            seriesNa(naAction, draft), "plot = FALSE",
        ]);
    },
});
const STL = {
    sWindow: { kind: "scalar", name: "s.window" }, sDegree: num("s.degree"), tWindow: num("t.window"), tDegree: num("t.degree"), lWindow: num("l.window"), lDegree: num("l.degree"), sJump: num("s.jump"), tJump: num("t.jump"), lJump: num("l.jump"),
    robust: flag("robust"), inner: num("inner"), outer: num("outer"),
};
const test = (r, options, more = {}) => simple({ r: `tseries::${r}`, args: ["sample"], options, ...more });
const DF = (_args, { type }, draft) => type !== "F" || draft.refuse("different-in-r", "tseries counts the residual degrees of freedom of its F test in another way.", { option: "type", difference: "D1665" }) !== undefined;
const DRAWN = "R draws this and returns nothing";
const CONTROL = Object.fromEntries(["maxit", "reltol", "abstol", "parscale", "fnscale", "ndeps", "alpha", "beta", "gamma", "type", "lmm", "factr", "pgtol", "temp", "tmax"].map((k) => [k, numbers(k)]));
const correlation = (r, options, ci) => {
    const two = r === "ccf";
    return {
        arity: two ? 3 : 2, data: two ? [0, 1] : [0], optionsAt: () => (two ? 2 : 1),
        options: Object.fromEntries([...Object.keys(options), "naAction", ...(ci ? ["ci"] : [])].map((k) => [k, "written"])),
        write(args, draft) {
            const own = optionsOf(args[two ? 2 : 1], draft);
            if (own === undefined)
                return undefined;
            if (own.type === "partial" && own.demean === false)
                return draft.refuse("different-in-r", "R's acf() takes the mean off for type \"partial\" in any case.", { option: "demean", difference: "D1232" });
            if (two && own.demean === false)
                return draft.refuse("different-in-r", "ccf() of R takes the means off in any case.", { option: "demean" });
            if (own.ci !== undefined)
                draft.note("different-in-r", "R's acf() returns no band: 'ci' belongs to its plot.", { option: "ci", difference: "D1231" });
            return callOf(r, [
                ...(two ? args.slice(0, 2) : args.slice(0, 1)).map((x, i) => sampleCode(x, i === 0 ? "x" : "y", draft)),
                ...Object.entries(options).filter(([k]) => own[k] !== undefined).map(([k, a]) => ((c) => c && rArg(a.name, c))(kindCode(own[k], a.kind, k, draft, k))), seriesNa(own.naAction, draft), "plot = FALSE",
            ]);
        },
    };
};
const LAG = num("lag.max");
const TYPES = (...t) => oneOf("type", ...t);
const INITIAL = oneOf("initial", "optimal", "simple");
const simpleStart = (_args, { initial }, draft) => {
    if (initial === "simple")
        draft.note("different-in-r", "the intervals differ: forecast puts another trend parameter into the variance.", { option: "initial", difference: "D0805" });
    return true;
};
const AUTO = {
    d: num("d"), D: num("D"), maxP: num("max.p"), maxQ: num("max.q"), maxSeasonalP: num("max.P"), maxSeasonalQ: num("max.Q"), maxOrder: num("max.order"), maxD: num("max.d"), maxSeasonalD: num("max.D"), startP: num("start.p"), startQ: num("start.q"),
    startSeasonalP: num("start.P"), startSeasonalQ: num("start.Q"), stationary: flag("stationary"), seasonal: flag("seasonal"), ic: oneOf("ic", "aicc", "aic", "bic"), stepwise: flag("stepwise"), nmodels: num("nmodels"), approximation: flag("approximation"),
    allowdrift: flag("allowdrift"), allowmean: flag("allowmean"), lambda: LAMBDA, biasadj: flag("biasadj"), test: oneOf("test", "kpss", "adf", "pp"), seasonalTest: oneOf("seasonal.test", "seas", "ocsb"), alpha: num("test.args", (c) => `list(alpha = ${c})`), xreg: XREG,
};
export const TIMESERIES = {
    accuracy: {
        arity: 2, data: [0], optionsAt: () => 1,
        options: { frequency: "written", test: "written", "test.y": "written", "test.forecast": "written" },
        write([training, given], draft) {
            const options = optionsOf(given, draft);
            if (options === undefined)
                return undefined;
            draft.packages.add("forecast");
            const { frequency, test: held } = options;
            let fit, y = "";
            if (isRef(training)) {
                if (frequency !== undefined || (held !== undefined && !(isObject(held) && isRef(held.y))))
                    return draft.refuse("option", "a fit has its own frequency and forecasts: give the R expression of the values held out only", { option: frequency !== undefined ? "frequency" : "test" });
                fit = training.text;
                if (isObject(held))
                    y = held.y.text;
            }
            else {
                if (!isObject(training))
                    return draft.refuse("value", "the training set must be an object with y and fitted");
                const [x, fitted] = [seriesCode(training.y, frequency, draft, true), seriesCode(training.fitted, frequency, draft, true)];
                const values = isObject(held) ? [seriesCode(held.y, frequency, draft), seriesCode(held.forecast, frequency, draft)] : [];
                if (x === undefined || fitted === undefined || values.includes(undefined))
                    return undefined;
                fit = `structure(list(x = ${x}, fitted = ${fitted}${values.length > 0 ? `, mean = ${values[1]}` : ""}), class = "forecast")`;
                y = values[0] ?? "";
            }
            return callOf("forecast::accuracy", [fit, y]);
        },
    },
    acf: correlation("acf", { type: TYPES("correlation", "covariance", "partial"), lagMax: LAG, demean: flag("demean") }, true),
    ccf: correlation("ccf", { type: TYPES("correlation", "covariance"), lagMax: LAG, demean: flag("demean") }, true),
    pacf: correlation("pacf", { lagMax: LAG }, false),
    acf2Ar: simple({ r: "acf2AR", args: ["sample"], notes: [{ message: "for a sequence that is no autocorrelation R returns coefficients without a meaning.", difference: "D0933" }] }),
    adfTest: test("adf.test", { alternative: oneOf("alternative", "stationary", "explosive"), k: num("k") }),
    kpssTest: test("kpss.test", { null: oneOf("null", "Level", "Trend"), lshort: flag("lshort") }),
    ppTest: test("pp.test", { alternative: oneOf("alternative", "stationary", "explosive"), type: TYPES("Z(alpha)", "Z(t_alpha)"), lshort: flag("lshort") }),
    poTest: test("po.test", { demean: flag("demean"), lshort: flag("lshort") }, { args: ["matrix"] }),
    jarqueBeraTest: test("jarque.bera.test", {}),
    runsTest: test("runs.test", { alternative: oneOf("alternative", "two.sided", "less", "greater") }, { args: [{ kind: "vector", code: (c) => `factor(${c})` }] }),
    terasvirtaTest: test("terasvirta.test", { lag: num("lag"), type: TYPES("Chisq", "F"), scale: flag("scale") }, { args: [{ kind: "sample", code: (c) => `ts(${c})` }], check: DF }),
    whiteTest: test("white.test", { lag: num("lag"), qstar: num("qstar"), q: num("q"), range: num("range"), type: TYPES("Chisq", "F"), scale: flag("scale"), seed: { ignored: true } }, {
        args: [{ kind: "sample", code: (c) => `ts(${c})` }],
        check(args, options, draft) {
            const { seed } = options;
            if (seed !== undefined) {
                const s = kindCode(seed, "number", "seed", draft, "seed");
                if (s === undefined)
                    return false;
                draft.setup.push(`set.seed(${s})`);
            }
            else
                draft.note("random", "The hidden units are random: the same values need the same seed, set.seed() and setSeed().");
            return DF(args, options, draft);
        },
    }),
    ar: simple({
        r: "ar", args: ["sample"], options: { method: oneOf("method", ...AR_METHODS), orderMax: num("order.max"), aic: flag("aic"), demean: flag("demean"), varMethod: num("var.method") },
        check(_args, { method }, draft) {
            if (method === "mle")
                draft.note("different-in-r", "R's search stops before the maximum of the likelihood: the estimates agree to 3 to 6 digits, and the order can differ.", { option: "method", difference: "D1035" });
            return true;
        },
    }),
    predictAr: simple({ r: "predict", args: ["fit", { kind: "number", name: "n.ahead", optional: true }], data: [0] }),
    arima: arimaEntry,
    arima0: series({ r: "arima0", options: { order: numbers("order"), seasonal: numbers("seasonal"), includeMean: flag("include.mean"), delta: num("delta") }, always: [TIGHT], notes: [ARIMA[0]] }),
    arimaSim: {
        arity: 3, data: [0], optionsAt: () => 2,
        options: { randGen: "written", sd: "written", innov: "written", nStart: "written", startInnov: "written" },
        write([model, n, given], draft) {
            const options = optionsOf(given, draft);
            if (options === undefined)
                return undefined;
            let code;
            if (isRef(model))
                code = model.text;
            else if (!isObject(model))
                return draft.refuse("value", "the model must be an object");
            else {
                const parts = ["order", "ar", "ma"].filter((k) => model[k] !== undefined && !(isVector(model[k]) && model[k].length === 0)).map((k) => ((c) => c && rArg(k, c))(kindCode(model[k], "numbers", k, draft)));
                code = parts.includes(undefined) ? undefined : rCall("list", parts);
            }
            draft.note("random", "The values are random: the same ones need the same seed, set.seed() and setSeed().");
            const table = { randGen: { kind: "function", name: "rand.gen" }, innov: sample("innov"), nStart: num("n.start"), startInnov: sample("start.innov"), sd: num("sd") };
            return callOf("arima.sim", [code, ((c) => c && rArg("n", c))(kindCode(n, "number", "n", draft)), ...Object.entries(table).filter(([k]) => options[k] !== undefined).map(([k, a]) => ((c) => c && rArg(a.name, c))(kindCode(options[k], a.kind, k, draft, k)))]);
        },
    },
    arimaorder: ofFit("forecast::arimaorder", "forecast"),
    armaAcf: withNone(simple({
        r: "ARMAacf", args: [{ kind: "numbers", name: "ar", optional: true }, { kind: "numbers", name: "ma", optional: true }], options: { lagMax: LAG, pacf: flag("pacf") }, optionsAt: () => 2,
        notes: [{ message: "R does not tell where the autoregression is not stationary.", difference: "D0933" }],
    })),
    armaToMa: withNone(simple({ r: "ARMAtoMA", args: [{ kind: "numbers", name: "ar", optional: true }, { kind: "numbers", name: "ma", optional: true }, { kind: "number", name: "lag.max" }] })),
    autoArima: withRegressors(series({
        r: "forecast::auto.arima", options: AUTO, always_ts: true, always: [TIGHT],
        notes: [...ARIMA, { message: "where a candidate's search stops at another point the two can choose different models.", difference: "D1556" }],
    }), 1),
    forecastArima: withRegressors(series({
        r: "forecast::Arima", always_ts: true, always: [TIGHT], notes: ARIMA, check: tidy,
        options: { order: numbers("order"), seasonal: numbers("seasonal"), xreg: XREG, includeMean: flag("include.mean"), includeDrift: flag("include.drift"), includeConstant: flag("include.constant"), lambda: LAMBDA, biasadj: flag("biasadj"), method: METHOD },
    }), 1),
    predictArima: {
        arity: 3, data: [0], optionsAt: () => 2, options: { newxreg: "written", sigma2: "refused" },
        write([fit, ahead, given], draft) {
            const options = optionsOf(given, draft);
            if (options === undefined)
                return undefined;
            const { newxreg, sigma2 } = options;
            if (sigma2 !== undefined)
                return draft.refuse("option", "R's predict() of an arima fit takes the variance of the fit", { option: "sigma2" });
            return callOf("predict", [kindCode(fit, "fit", "fit", draft), ahead === undefined ? "" : ((c) => c && rArg("n.ahead", c))(kindCode(ahead, "number", "nAhead", draft)), newxreg === undefined ? "" : ((c) => c && rArg("newxreg", c))(regressorsCode(newxreg, undefined, draft, "newxreg"))]);
        },
    },
    bizdays: dates("bizdays", { finCenter: oneOf("FinCenter", "New York", "London", "NERC", "Toronto", "Zurich") }),
    easter: dates("easter", { easterMon: flag("easter.mon") }),
    monthdays: dates("monthdays"),
    easterSunday: none(1, [], "R has the days of Easter by month only: forecast::easter()"),
    fourier: seasonalTerms("fourier", true),
    seasonaldummy: seasonalTerms("seasonaldummy", false),
    boxTest: simple({ r: "Box.test", args: ["sample"], options: { lag: num("lag"), type: TYPES("Box-Pierce", "Ljung-Box"), fitdf: num("fitdf") } }),
    boxCoxLambda: series({ r: "forecast::BoxCox.lambda", options: { method: oneOf("method", "guerrero", "loglik"), lower: num("lower"), upper: num("upper") }, always_ts: true }),
    boxCox: simple({ r: "forecast::BoxCox", args: ["sample", { kind: "number", name: "lambda" }] }),
    invBoxCox: simple({ r: "forecast::InvBoxCox", args: ["sample", { kind: "number", name: "lambda" }], options: { biasadj: flag("biasadj"), fvar: numbers("fvar") }, notes: [{ message: "where lambda z + 1 is below 0 the two adjust differently.", difference: "D1252" }] }),
    checkresiduals: series({ r: "forecast::checkresiduals", options: { df: { refused: "forecast takes the number of parameters from a fit: checkresiduals(fit)" } }, always_ts: true, always: ["plot = FALSE"] }),
    convolve: simple({
        r: "convolve", args: ["sample", "sample"], options: { conj: flag("conj"), type: TYPES("circular", "open", "filter") },
        check(args, { type }, draft) {
            const [, y] = args;
            return !(type === "filter" && isVector(y) && y.length < 2) || draft.refuse("different-in-r", "R loses values for a filter of one value.", { option: "type", difference: "D0924" }) !== undefined;
        },
    }),
    cpgram: none(2, ["taper", "frequency"], DRAWN, { difference: "D0928" }),
    tsdiag: none(2, ["gofLag"], DRAWN, { difference: "D0928" }),
    croston: simple({ r: "forecast::croston", args: ["sample"], options: { h: num("h"), alpha: num("alpha"), type: TYPES("croston", "sba", "sbj") } }),
    cvLm: {
        arity: 2, options: {}, data: [0, 1],
        write([x, y], draft) {
            const matrix = covariates(x, draft);
            const response = sampleCode(y, "y", draft);
            if (matrix === undefined || response === undefined)
                return undefined;
            draft.packages.add("forecast");
            return rCall("forecast::CV", [rCall("lm", [`y ~ ${matrix.terms}`, rArg("data", rCall("list", [rArg("y", response), ...matrix.columns.map(([k, c]) => rArg(k, c))]))])]);
        },
    },
    decompose: series({ r: "decompose", options: { type: TYPES("additive", "multiplicative"), filter: numbers("filter") } }),
    diffinv: simple({ r: "diffinv", args: ["sample"], options: { lag: num("lag"), differences: num("differences"), xi: numbers("xi") } }),
    dmTest: simple({ r: "forecast::dm.test", args: ["sample", "sample"], options: { alternative: oneOf("alternative", "two.sided", "less", "greater"), h: num("h"), power: num("power") }, notes: [{ message: "forecast's 'parameter' is the horizon and the power, not the degrees of freedom.", difference: "D1259" }] }),
    ets: series({
        r: "forecast::ets", always_ts: true, notes: [OPTIMUM],
        options: {
            model: { kind: "string", name: "model" }, damped: flag("damped"), alpha: num("alpha"), beta: num("beta"), gamma: num("gamma"), phi: num("phi"), additiveOnly: flag("additive.only"), allowMultiplicativeTrend: flag("allow.multiplicative.trend"), restrict: flag("restrict"),
            ic: oneOf("ic", "aicc", "aic", "bic"), lambda: LAMBDA, biasadj: flag("biasadj"), nmse: num("nmse"), optCrit: oneOf("opt.crit", "lik", "mse"),
        },
    }),
    fft: {
        arity: 2, data: [0], options: { inverse: "written" }, optionsAt: () => 1,
        write([z, given], draft) {
            const options = optionsOf(given, draft);
            return options && callOf("fft", [complexCode(z, draft), inverse(options, draft)]);
        },
    },
    mvfft: {
        arity: 2, data: [0], options: { inverse: "written" }, optionsAt: () => 1,
        write([z, given], draft) {
            const options = optionsOf(given, draft);
            if (options === undefined)
                return undefined;
            const columns = isRef(z) ? [z.text] : isVector(z) ? Array.from(z, (v) => complexCode(v, draft)) : [];
            if (columns.length === 0)
                return draft.refuse("value", "the columns must be an array of arrays");
            return columns.includes(undefined) ? undefined : callOf("mvfft", [isRef(z) ? z.text : rCall("cbind", columns), inverse(options, draft)]);
        },
    },
    nextn: simple({ r: "nextn", args: ["number", { kind: "numbers", optional: true }], notes: [{ message: "R drops the fraction of n.", difference: "D0923" }] }),
    tsFilter: simple({ r: "filter", args: ["sample", "sample"], options: { method: oneOf("method", "convolution", "recursive"), sides: num("sides"), circular: flag("circular"), init: numbers("init") } }),
    findfrequency: simple({ r: "forecast::findfrequency", args: ["sample"] }),
    forecast: {
        arity: 2, data: [0], options: { h: "written", level: "written", frequency: "written" }, optionsAt: () => 1,
        write([object, given], draft) {
            const options = optionsOf(given, draft);
            if (options === undefined)
                return undefined;
            if (isObject(object) && !isRef(object))
                return draft.refuse("value", "pass the R expression of the fit, ref(\"fit\"), not the result object");
            draft.packages.add("forecast");
            if (!isRef(object))
                draft.note("different-in-r", OPTIMUM.message, { difference: "D0802" });
            const { h, level, frequency } = options;
            return callOf("forecast::forecast", [seriesCode(object, frequency, draft, true), h === undefined ? "" : ((c) => c && rArg("h", c))(kindCode(h, "number", "h", draft, "h")), level === undefined ? "" : ((c) => c && rArg("level", c))(kindCode(level, "numbers", "level", draft, "level"))]);
        },
    },
    forecastEts: ofFit("forecast::forecast", "forecast", { h: num("h"), level: numbers("level"), npaths: num("npaths"), seed: { ignored: true }, biasadj: flag("biasadj") }, {
        check(_args, { seed }, draft) {
            if (seed !== undefined) {
                const s = kindCode(seed, "number", "seed", draft, "seed");
                if (s === undefined)
                    return false;
                draft.setup.push(`set.seed(${s})`);
            }
            draft.note("random", "The intervals of the models without a formula come from random paths, drawn in another order than R's: they agree only roughly.");
            return true;
        },
    }),
    forecastFromArima: {
        arity: 2, data: [0], options: { h: "written", level: "written", xreg: "written", biasadj: "written" }, optionsAt: () => 1,
        write([fit, given], draft) {
            const options = optionsOf(given, draft);
            if (options === undefined)
                return undefined;
            const { h, level, xreg, biasadj } = options;
            draft.packages.add("forecast");
            const write = (k, v, kind) => (v === undefined ? "" : ((c) => c && rArg(k, c))(kindCode(v, kind, k, draft, k)));
            return callOf("forecast::forecast", [kindCode(fit, "fit", "fit", draft), write("h", h, "number"), write("level", level, "numbers"), xreg === undefined ? "" : ((c) => c && rArg("xreg", c))(regressorsCode(xreg, undefined, draft)), write("biasadj", biasadj, "boolean")]);
        },
    },
    forecastStlm: ofFit("forecast::forecast", "forecast", { h: num("h"), level: numbers("level") }),
    holt: forecasts("holt", { damped: flag("damped"), exponential: flag("exponential"), initial: INITIAL }, { frequency: false, notes: [OPTIMUM], check: simpleStart }),
    hw: forecasts("hw", { seasonal: oneOf("seasonal", "additive", "multiplicative"), damped: flag("damped"), initial: INITIAL }, { notes: [OPTIMUM], check: simpleStart }),
    ses: forecasts("ses", { initial: INITIAL, alpha: num("alpha") }, { frequency: false, notes: [OPTIMUM] }),
    meanf: forecasts("meanf", {}, { frequency: false }),
    naive: forecasts("naive", {}, { frequency: false }),
    snaive: forecasts("snaive", {}),
    rwf: forecasts("rwf", { drift: flag("drift"), lag: num("lag") }, { frequency: false }),
    stlf: forecasts("stlf", {}, { notes: [OPTIMUM] }),
    thetaf: forecasts("thetaf", {}, { notes: [OPTIMUM, { message: "with a seasonal adjustment the intervals and the residuals differ.", difference: "D0805" }] }),
    holtWinters: series({
        r: "HoltWinters", always_ts: true, always: ["optim.control = list(factr = 10)"], notes: [{ message: "R's search can stop a little above the smallest sum of squares, or at another minimum.", difference: "D1036" }],
        options: {
            alpha: { kind: "scalar", name: "alpha" }, beta: { kind: "scalar", name: "beta" }, gamma: { kind: "scalar", name: "gamma" }, seasonal: oneOf("seasonal", "additive", "multiplicative"), startPeriods: num("start.periods"), lStart: num("l.start"), bStart: num("b.start"), sStart: numbers("s.start"),
        },
    }),
    predictHoltWinters: ofFit("predict", undefined, { nAhead: num("n.ahead"), predictionInterval: flag("prediction.interval"), level: num("level") }, {
        check(_args, { predictionInterval }, draft) {
            if (predictionInterval === true)
                draft.note("different-in-r", "for a multiplicative season R's intervals are wrong.", { option: "predictionInterval", difference: "D0799" });
            return true;
        },
    }),
    kalmanLike: kalman("KalmanLike", { nit: NIT, update: flag("update") }),
    kalmanRun: kalman("KalmanRun", { nit: NIT, update: flag("update") }),
    kalmanSmooth: kalman("KalmanSmooth", { nit: NIT }),
    kalmanForecast: kalman("KalmanForecast", { update: flag("update") }, true),
    makeArima: withNone(simple({
        r: "makeARIMA", args: [COEFFICIENTS, COEFFICIENTS, COEFFICIENTS],
        options: { kappa: num("kappa"), ssInit: oneOf("SSinit", "Gardner1980", "Rossignol2011") },
    })),
    kernel: simple({ r: "kernel", args: ["values"], options: { m: numbers("m"), r: num("r"), name: { kind: "string", name: "name" } } }),
    bandwidthKernel: ofKernel((k) => rCall("bandwidth.kernel", [k])),
    dfKernel: ofKernel((k) => rCall("df.kernel", [k])),
    kernelCoefficients: ofKernel((k) => `local({ k <- ${k}; k[-k$m:k$m] })`),
    kernelValue: ofKernel((k, [, i], draft) => ((c) => c && `${operand(k)}[${c}]`)(kindCode(i, "number", "i", draft)), 2),
    kernapply: {
        arity: 3, data: [0, 1], options: { circular: "written" }, optionsAt: () => 2,
        write([x, k, given], draft) {
            const options = optionsOf(given, draft);
            if (options === undefined)
                return undefined;
            const kernel = kernelCode(k, draft);
            const first = isObject(x) && !isRef(x) ? kernelCode(x, draft) : manyCode(x, undefined, draft);
            const { circular } = options;
            return callOf("kernapply", [first, kernel, circular === undefined ? "" : ((c) => c && rArg("circular", c))(kindCode(circular, "boolean", "circular", draft, "circular"))]);
        },
    },
    ma: simple({ r: "forecast::ma", args: ["sample", { kind: "number", name: "order" }], options: { centre: flag("centre") } }),
    mstl: series({ r: "forecast::mstl", options: { sWindow: { kind: "scalar", name: "s.window" }, robust: flag("robust") }, always_ts: true, check: (_a, { robust }, draft) => (robust === true && draft.note("different-in-r", "for some lengths R's weights take another median.", { option: "robust", difference: "D0800" }), true) }),
    remainder: ofFit("forecast::remainder", "forecast"),
    seasadj: ofFit("forecast::seasadj", "forecast"),
    seasonalComponent: ofFit("forecast::seasonal", "forecast"),
    trendcycle: ofFit("forecast::trendcycle", "forecast"),
    stl: series({ r: "stl", options: STL, check: (_a, { robust, outer }, draft) => ((robust === true || outer !== undefined) && draft.note("different-in-r", "for some lengths R's weights take another median.", { option: robust === true ? "robust" : "outer", difference: "D0800" }), true) }),
    stlm: series({
        r: "forecast::stlm", always_ts: true, notes: [OPTIMUM],
        options: { method: oneOf("method", "ets", "arima"), etsModel: { kind: "string", name: "etsmodel" }, sWindow: { kind: "scalar", name: "s.window" }, robust: flag("robust"), lambda: LAMBDA, biasadj: flag("biasadj") },
    }),
    naInterp: series({ r: "forecast::na.interp", options: {}, always_ts: true }),
    naKalman: {
        arity: 2, data: [0], options: { type: "written", frequency: "written" }, optionsAt: () => 1,
        write([x, given], draft) {
            const options = optionsOf(given, draft);
            if (options === undefined)
                return undefined;
            const { frequency = 1, type = typeof frequency === "number" && frequency > 1 ? "BSM" : "trend" } = options;
            const [data, kind] = [seriesCode(x, frequency, draft, true), kindCode(type, ["level", "trend", "BSM"], "type", draft, "type")];
            draft.note("different-in-r", "the code does with StructTS() what imputeTS::na_kalman(x, model = \"StructTS\") does: the values agree to about 6 digits.", { difference: "D1699" });
            return data && kind && `local({ x <- ${data}; z <- x; if (is.na(z[1])) z[1] <- x[!is.na(x)][1]; s <- tsSmooth(StructTS(z, type = ${kind})); x[is.na(x)] <- ${type === "BSM" ? '(s[, "level"] + s[, "sea"])' : type === "level" ? "s" : 's[, "level"]'}[is.na(x)]; x })`;
        },
    },
    ndiffs: simple({ r: "forecast::ndiffs", args: ["sample"], options: { alpha: num("alpha"), test: oneOf("test", "kpss", "adf", "pp"), type: TYPES("level", "trend"), maxD: num("max.d") }, notes: [{ message: "with test \"pp\" the two use different forms of the statistic.", option: "test", difference: "D0804" }] }),
    nsdiffs: series({ r: "forecast::nsdiffs", options: { test: oneOf("test", "seas", "ocsb"), maxD: num("max.D") }, always_ts: true }),
    ocsbTest: series({ r: "forecast::ocsb.test", options: { maxlag: num("maxlag"), lagMethod: oneOf("lag.method", "fixed", "AIC", "BIC", "AICc") }, always_ts: true }),
    specAr: spectrumOf("ar"),
    specPgram: spectrumOf("pgram"),
    spectrum: spectrumOf("both"),
    specTaper: simple({ r: "spec.taper", args: ["sample", { kind: "numbers", optional: true }] }),
    structTS: series({
        r: "StructTS", always_ts: true, options: { type: TYPES("level", "trend", "BSM"), init: numbers("init"), fixed: partly("fixed"), optimControl: { name: "optim.control", nested: CONTROL } },
        notes: [{ message: "with missing values R's 'loglik' is another number.", difference: "D0929" }, { message: "the variances agree to about 5 digits.", difference: "D0930" }, { message: "R's search can stop below the maximum of the likelihood.", difference: "D1718" }],
    }),
    tsSmooth: ofFit("tsSmooth", undefined),
    tsclean: series({ r: "forecast::tsclean", options: { replaceMissing: flag("replace.missing"), iterate: num("iterate") }, always_ts: true }),
    tsoutliers: series({ r: "forecast::tsoutliers", options: { iterate: num("iterate") }, always_ts: true, notes: [{ message: "R counts the positions from 1, rStats.js from 0." }] }),
    tsCV: simple({ r: "forecast::tsCV", args: ["sample", "function"], options: { h: num("h") }, notes: [{ message: "in R the function returns a forecast object, as function(y, h) forecast::naive(y, h = h)." }] }),
    tslm: {
        arity: 2, data: [0], options: { frequency: "written", trend: "written", season: "written" }, optionsAt: () => 1,
        write([y, given], draft) {
            const options = optionsOf(given, draft);
            if (options === undefined)
                return undefined;
            const { frequency, trend = true, season = typeof frequency === "number" && frequency > 1 } = options;
            if (typeof trend !== "boolean" || typeof season !== "boolean")
                return draft.refuse("value", "'trend' and 'season' must be true or false", { option: typeof trend !== "boolean" ? "trend" : "season" });
            const data = seriesCode(y, frequency, draft, true);
            draft.packages.add("forecast");
            const terms = [...(trend ? ["trend"] : []), ...(season && frequency !== undefined && frequency !== 1 ? ["season"] : [])];
            return data && `local({ y <- ${data}; forecast::tslm(y ~ ${terms.length === 0 ? "1" : terms.join(" + ")}) })`;
        },
    },
    kpssPValue: none(2, [], "the p-values of kpss.test() come with its statistic only"),
    kpssStatistic: none(3, [], "kpss.test() chooses the number of lags itself: tseries::kpss.test(x, lshort = TRUE)"),
    ocsbCritical: none(1, [], "forecast has the critical values in ocsb.test()$critical only"),
    minRootModulus: simple({ r: "polyroot", args: [{ kind: "numbers", code: (c) => `c(1, ${c})` }], wrap: (call) => `min(Mod(${call}))`, notes: [{ message: "beside a double root R's roots are less exact.", difference: "D0955" }] }),
};
