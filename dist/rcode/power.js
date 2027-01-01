// The R code of power and sample size (rCode).
//
// Written for rStats.js (no ported code) from the help pages of stats (power.*.test, power.free1way.test, rfree1way),
// pwr, epiR (epi.ss*), TrialSize, powerSurvEpi, WebPower, clinfun (ph2simon, ph2single, gsdesign.*) and exact2x2
// (powerPaired2x2).
import { eventCode } from "./frame.js";
import { isObject, optionsOf } from "./options.js";
import { flag, kindCode, none, num, oneOf, simple } from "./simple.js";
import { survivalPackage } from "./survival.js";
import { isRef, isVector, rArg, rCall, rVector } from "./text.js";
const SOLVED = { message: "R finds the quantity left out by a search with a tolerance of about 1e-4: it can differ from the third or fourth digit on.", difference: "D1631" };
const sigLevel = num("sig.level");
const power = num("power");
const TWO = oneOf("alternative", "two.sided", "less", "greater");
const ONE = oneOf("alternative", "two.sided", "one.sided");
const numeric = (...names) => names.map((name) => ({ kind: "number", name }));
/** A function of one object of options, where null stands for the quantity to solve */
const solver = (r, options, unknown, more = {}) => simple({ r, args: [], options, nullable: unknown, notes: [SOLVED], ...more });
/** An effect size: a number, or "small", "medium", "large" */
const effect = (name) => ({ kind: "scalar", name });
const pwr = (name, options, more = {}) => solver(`pwr::pwr.${name}.test`, { ...options, sigLevel, power }, [...Object.keys(options).filter((k) => k !== "type" && k !== "alternative"), "sigLevel", "power"], more);
/** The functions of epiR: what is solved for is NA, and has no default */
function epi(name, args, options, check, absent = {}) {
    return simple({
        r: `epiR::epi.${name}`, args: args.map((a) => ({ kind: a === "delta" ? "scalar" : "number", name: a })), nullable: ["n", "power"],
        options: { n: num("n"), power, r: num("r"), nfractional: flag("nfractional"), alpha: num("alpha"), ...options },
        ...(check === undefined ? {} : { check }),
        wrap(call, given) {
            const { n, power: p } = given;
            const written = call.replace(/\b(n|power) = NULL/g, "$1 = NA");
            return `${written.slice(0, -1)}${n === undefined ? ", n = NA" : ""}${p === undefined ? ", power = NA" : ""}${Object.entries(absent).map(([k, code]) => (given[k] === undefined ? `, ${code}` : "")).join("")})`;
        },
    });
}
const ONE_SIDED = { sidedTest: "sided.test = 1" };
const NOT_USED = { ignored: true };
const isEqual = (r) => r === undefined || r === 1;
const ROUNDED = "without nfractional epiR and rStats.js can round the sizes of unequal groups differently.";
const trialSize = (name, ...args) => simple({ r: `TrialSize::${name}`, args: args.map(() => "number") });
/** The columns of a pilot study; labels with levels are coded 0 and 1 */
function pilotColumn(pilot, key, levels, draft, group = false) {
    const column = pilot[key];
    const given = isObject(levels) ? levels[`pilot.${key}`] : undefined;
    const code = kindCode(column, "vector", `pilot.${key}`, draft);
    if (code === undefined)
        return undefined;
    if (given !== undefined && (!isVector(given) || given.length !== 2))
        return draft.refuse("value", "the levels must be two values", { option: "levels" });
    if (group)
        return rCall("factor", [code, rArg("levels", rVector(given ?? ["C", "E"])), rArg("labels", rVector(["C", "E"]))]);
    return given === undefined ? code : eventCode(code, given);
}
/** A function of powerSurvEpi with a pilot study in the place of the parameters */
function withPilot(name, plain, more, survival) {
    const direct = simple({ r: `powerSurvEpi::${name}.default`, args: numeric(...plain), options: { alpha: num("alpha") } });
    const isPilot = (args) => isObject(args[0]) && !isRef(args[0]);
    return {
        arity: plain.length + 1,
        options: { alpha: "written", levels: "written" },
        data: [0],
        optionsAt: (args) => (isPilot(args) ? more.length + 1 : plain.length),
        write(args, draft) {
            if (!isPilot(args))
                return direct.write(args, draft);
            const pilot = args[0];
            const options = optionsOf(args[more.length + 1], draft);
            if (options === undefined)
                return undefined;
            const { alpha, levels } = options;
            const numbers = more.map((n, i) => {
                const code = kindCode(args[i + 1], "number", n, draft);
                return code && rArg(n, code);
            });
            const level = alpha === undefined ? undefined : kindCode(alpha, "number", "alpha", draft, "alpha");
            const columns = survival
                ? ["time", "status", "group"].map((k) => [k, pilotColumn(pilot, k, levels, draft, k === "group")])
                : [["x1", "X1"], ["x2", "X2"], ...(name === "numDEpi" ? [] : [["failureFlag", "failureFlag"]])].map(([k, r]) => [r, pilotColumn(pilot, k, levels, draft)]);
            if (draft.unsupported.length > 0)
                return undefined;
            const written = columns.map(([k, code]) => rArg(k, code));
            draft.packages.add("powerSurvEpi");
            if (survival)
                survivalPackage(draft);
            return rCall(`powerSurvEpi::${name}`, [
                ...(survival ? ["Surv(time, status) ~ group", rArg("dat", rCall("data.frame", written))] : written),
                ...numbers, ...(level === undefined ? [] : [rArg("alpha", level)]),
            ]);
        },
    };
}
/** powerEpiInt and ssizeEpiInt: the function of R depends on what is known of the two covariates */
function interaction(name, first) {
    const forms = [
        { r: `${name}.default0`, keys: ["p", "G", "rho2"] },
        { r: `${name}.default1`, keys: ["p00", "p01", "p10", "p11"] },
        { r: `${name}2`, keys: ["mya", "myb", "myc", "myd"] },
    ];
    return {
        arity: 5,
        options: { alpha: "written" },
        data: [3],
        write(args, draft) {
            const [known] = args.slice(3);
            const form = isObject(known) ? forms.find(({ keys }) => keys.every((k) => known[k] !== undefined)) : undefined;
            if (form === undefined)
                return draft.refuse("form", "the covariates must be { p, G, rho2 }, { p00, p01, p10, p11 } or { mya, myb, myc, myd }");
            const spec = simple({ r: `powerSurvEpi::${form.r}`, args: numeric(first, "theta", "psi", ...form.keys), options: { alpha: num("alpha") } });
            return spec.write([...args.slice(0, 3), ...form.keys.map((k) => known[k]), args[4]], draft);
        },
    };
}
const STRATIFY = [
    { kind: "number", name: "timeUnit" }, { kind: "sample", name: "gVec" }, { kind: "sample", name: "PVec" }, { kind: "number", name: "HR" }, { kind: "sample", name: "lambda0Vec" },
];
const DESIGN = {
    prob: { kind: "table", name: "prob", code: (code) => (code.startsWith("matrix(") ? `t(${code})` : code) }, allocRatio: { kind: "numbers", name: "alloc_ratio" }, blocks: num("blocks"),
    strataRatio: { kind: "numbers", name: "strata_ratio" }, delta: { kind: "numbers", name: "delta" }, link: oneOf("link", "logit", "probit", "cloglog", "loglog"),
};
const SEQUENTIAL = { r: num("r"), sigLevel, power, deltaEb: num("delta.eb"), deltaFb: num("delta.fb"), alternative: ONE };
const LOOKS = { message: "R finds the boundaries by a search with a coarse tolerance and, from three looks on, with random numbers: they agree to 3 or 4 digits.", difference: "D1074" };
export const POWER = {
    powerTTest: solver("power.t.test", {
        n: num("n"), delta: num("delta"), sd: num("sd"), sigLevel, power, type: oneOf("type", "two.sample", "one.sample", "paired"), alternative: ONE, strict: flag("strict"), tol: num("tol"),
    }, ["n", "delta", "sd", "sigLevel", "power"]),
    powerPropTest: solver("power.prop.test", { n: num("n"), p1: num("p1"), p2: num("p2"), sigLevel, power, alternative: ONE, strict: flag("strict"), tol: num("tol") }, ["n", "p1", "p2", "sigLevel", "power"], {
        check(_args, { p1, p2 }, draft) {
            if ((p1 ?? null) === null || (p2 ?? null) === null)
                draft.note("different-in-r", "R can return a proportion above 1 or one on the other side.", { option: (p1 ?? null) === null ? "p1" : "p2", difference: "D1683" });
            return true;
        },
    }),
    powerAnovaTest: solver("power.anova.test", { groups: num("groups"), n: num("n"), betweenVar: num("between.var"), withinVar: num("within.var"), sigLevel, power }, ["groups", "n", "betweenVar", "withinVar", "sigLevel", "power"]),
    pwrTTest: pwr("t", { n: num("n"), d: effect("d"), type: oneOf("type", "two.sample", "one.sample", "paired"), alternative: TWO }),
    pwrT2nTest: pwr("t2n", { n1: num("n1"), n2: num("n2"), d: effect("d"), alternative: TWO }),
    pwrNormTest: pwr("norm", { d: effect("d"), n: num("n"), alternative: TWO }),
    pwrPTest: pwr("p", { h: effect("h"), n: num("n"), alternative: TWO }),
    pwr2pTest: pwr("2p", { h: effect("h"), n: num("n"), alternative: TWO }),
    pwr2p2nTest: pwr("2p2n", { h: effect("h"), n1: num("n1"), n2: num("n2"), alternative: TWO }),
    pwrAnovaTest: pwr("anova", { k: num("k"), n: num("n"), f: effect("f") }),
    pwrChisqTest: pwr("chisq", { w: effect("w"), N: num("N"), df: num("df") }),
    pwrF2Test: pwr("f2", { u: num("u"), v: num("v"), f2: effect("f2") }),
    pwrRTest: pwr("r", { n: num("n"), r: effect("r"), alternative: TWO }, {
        check(_args, { alternative, sigLevel: level }, draft) {
            if (typeof level === "number" && level > 0.5 && alternative !== undefined && alternative !== "two.sided")
                return draft.refuse("different-in-r", "R gives the power of 1 - sigLevel for a one-sided test with a level above 0.5.", { option: "sigLevel", difference: "D1606" }) !== undefined;
            return true;
        },
    }),
    esW1: simple({ r: "pwr::ES.w1", args: ["sample", "sample"] }),
    cohenES: simple({
        r: "pwr::cohen.ES", args: [{ kind: ["p", "t", "r", "anov", "chisq", "f2"], name: "test", optional: true }, { kind: ["small", "medium", "large"], name: "size", optional: true }], options: { size: oneOf("size", "small", "medium", "large") },
    }),
    epiSsequb: epi("ssequb", ["treat", "control", "delta"], { type: oneOf("type", "equivalence", "equality"), sidedTest: NOT_USED }, (_args, { power: p, type, r, nfractional }, draft) => {
        if ((p ?? null) === null && type !== "equality")
            return draft.refuse("different-in-r", "epiR's power of the equivalence test of proportions is not that of the two one-sided tests.", { option: "n", difference: "D0658" }) !== undefined;
        if (type === "equality" && !isEqual(r))
            return draft.refuse("different-in-r", "epiR does not put the allocation ratio into the variance.", { option: "r", difference: "D0659" }) !== undefined;
        if (nfractional !== true)
            draft.note("different-in-r", ROUNDED, { option: "nfractional", difference: "D1314" });
        return true;
    }),
    epiSsequc: epi("ssequc", ["treat", "control", "sigma", "delta"], { type: oneOf("type", "equivalence", "equality"), sidedTest: NOT_USED }, (_args, { power: p, type, nfractional }, draft) => {
        if ((p ?? null) === null && type === "equality")
            return draft.refuse("different-in-r", "epiR stops for the power of the equality test of means.", { option: "type", difference: "D0660" }) !== undefined;
        if ((p ?? null) === null)
            return draft.refuse("different-in-r", "epiR's power of the equivalence test is not that of the two one-sided tests, and can be negative.", { option: "n", difference: "D0658" }) !== undefined;
        if (nfractional !== true)
            draft.note("different-in-r", ROUNDED, { option: "nfractional", difference: "D1314" });
        return true;
    }),
    epiSsninfb: epi("ssninfb", ["treat", "control", "delta"], { type: NOT_USED, sidedTest: NOT_USED }, (_args, { power: p, r, nfractional }, draft) => {
        if (!isEqual(r) && nfractional !== true)
            draft.note("different-in-r", ROUNDED, { option: "r", difference: "D1314" });
        if ((p ?? null) === null && !isEqual(r))
            draft.note("different-in-r", "where the groups' sizes are rounded the powers differ in the third decimal.", { option: "r" });
        return true;
    }),
    epiSsninfc: epi("ssninfc", ["treat", "control", "sigma", "delta"], { type: NOT_USED, sidedTest: NOT_USED }, (_args, { r, nfractional }, draft) => {
        if (!isEqual(r) && nfractional !== true)
            draft.note("different-in-r", ROUNDED, { option: "r", difference: "D1314" });
        return true;
    }),
    epiSssupb: epi("sssupb", ["treat", "control", "delta"], { type: NOT_USED, sidedTest: num("sided.test") }, (_args, { power: p, r, nfractional }, draft) => {
        if (!isEqual(r) && nfractional !== true)
            draft.note("different-in-r", ROUNDED, { option: "r", difference: "D1314" });
        if ((p ?? null) === null && !isEqual(r))
            return draft.refuse("different-in-r", "epiR's power with unequal groups follows another formula.", { option: "r", difference: "D0661" }) !== undefined;
        draft.note("different-in-r", "the power of epiR has the rejections in the other direction too: a little higher, much for a treatment worse than the margin.", { difference: "D1599" });
        return true;
    }, ONE_SIDED),
    epiSssupc: epi("sssupc", ["treat", "control", "sigma", "delta"], { type: NOT_USED, sidedTest: num("sided.test") }, (args, { r, nfractional }, draft) => {
        if (!isEqual(r) && nfractional !== true)
            draft.note("different-in-r", ROUNDED, { option: "r", difference: "D1314" });
        draft.note("different-in-r", "the power of epiR has the rejections in the other direction too: a little higher, much for a treatment worse than the margin.", { difference: "D1599" });
        return args.length > 0;
    }, ONE_SIDED),
    epiSssimpleestb: simple({
        r: "epiR::epi.sssimpleestb", args: numeric("Py", "epsilon"), options: { N: num("N"), error: oneOf("error", "relative", "absolute"), se: num("se"), sp: num("sp"), nfractional: flag("nfractional"), confLevel: num("conf.level") },
        wrap: (call, options) => epiDefaults(call, options, { se: "1", sp: "1" }),
    }),
    epiSssimpleestc: simple({
        r: "epiR::epi.sssimpleestc", args: numeric("xbar", "sigma", "epsilon"), options: { N: num("N"), error: oneOf("error", "relative", "absolute"), nfractional: flag("nfractional"), confLevel: num("conf.level") },
        notes: [{ message: "without N epiR takes a population of 10^7: 3e-6 relative off.", difference: "D1077" }],
        wrap: (call, options) => epiDefaults(call, options, {}),
    }),
    coxEquality: trialSize("Cox.Equality", "alpha", "beta", "loghr", "p1", "d"),
    coxEquivalence: trialSize("Cox.Equivalence", "alpha", "beta", "loghr", "p1", "d", "delta"),
    coxNis: trialSize("Cox.NIS", "alpha", "beta", "loghr", "p1", "d", "delta"),
    mcnemarSampleSize: trialSize("McNemar.Test", "alpha", "beta", "psai", "paid"),
    twoSampleMeanEquality: trialSize("TwoSampleMean.Equality", "alpha", "beta", "sigma", "k", "margin"),
    twoSampleMeanEquivalence: trialSize("TwoSampleMean.Equivalence", "alpha", "beta", "sigma", "k", "delta", "margin"),
    twoSampleMeanNis: trialSize("TwoSampleMean.NIS", "alpha", "beta", "sigma", "k", "delta", "margin"),
    twoSampleProportionEquality: trialSize("TwoSampleProportion.Equality", "alpha", "beta", "p1", "p2", "k"),
    twoSampleProportionEquivalence: trialSize("TwoSampleProportion.Equivalence", "alpha", "beta", "p1", "p2", "k", "delta", "margin"),
    twoSampleProportionNis: trialSize("TwoSampleProportion.NIS", "alpha", "beta", "p1", "p2", "k", "delta", "margin"),
    twoSampleSurvivalEquality: trialSize("TwoSampleSurvival.Equality", "alpha", "beta", "lam1", "lam2", "k", "ttotal", "taccrual", "gamma"),
    twoSampleSurvivalEquivalence: trialSize("TwoSampleSurvival.Equivalence", "alpha", "beta", "lam1", "lam2", "k", "ttotal", "taccrual", "gamma", "margin"),
    twoSampleSurvivalNis: trialSize("TwoSampleSurvival.NIS", "alpha", "beta", "lam1", "lam2", "k", "ttotal", "taccrual", "gamma", "margin"),
    numDEpi: withPilot("numDEpi", ["power", "theta", "p", "rho2"], ["power", "theta"], false),
    powerEpi: withPilot("powerEpi", ["n", "theta", "p", "psi", "rho2"], ["n", "theta"], false),
    ssizeEpi: withPilot("ssizeEpi", ["power", "theta", "p", "psi", "rho2"], ["power", "theta"], false),
    powerCT: withPilot("powerCT", ["nE", "nC", "pE", "pC", "RR"], ["nE", "nC", "RR"], true),
    ssizeCT: withPilot("ssizeCT", ["power", "k", "pE", "pC", "RR"], ["power", "k", "RR"], true),
    powerEpiInt: interaction("powerEpiInt", "n"),
    ssizeEpiInt: interaction("ssizeEpiInt", "power"),
    ssizeStratify: simple({ r: "powerSurvEpi::ssize.stratify", args: [{ kind: "number", name: "power" }, ...STRATIFY], options: { alpha: num("alpha") }, always: ["verbose = FALSE"] }),
    powerStratify: none(7, ["alpha"], "powerSurvEpi's power.stratify() stops at any power whose rounded sample size is n.", { code: "different-in-r", difference: "D1075" }),
    powerPaired2x2: simple({
        r: "exact2x2::powerPaired2x2", args: numeric("pb", "pc", "npairs"),
        options: { sigLevel, alternative: ONE, strict: flag("strict"), nullOddsRatio: num("nullOddsRatio"), errbound: num("errbound"), tsmethod: oneOf("tsmethod", "central", "minlike", "blaker") },
        check(_args, { nullOddsRatio, errbound }, draft) {
            if (nullOddsRatio !== undefined && nullOddsRatio !== 1)
                return draft.refuse("different-in-r", "exact2x2 takes the tail by the order of pb and pc, whatever the null odds ratio.", { option: "nullOddsRatio", difference: "D1598" }) !== undefined;
            if (errbound === 0)
                return draft.refuse("different-in-r", "exact2x2's value for errbound = 0 is not the exact power.", { option: "errbound", difference: "D0663" }) !== undefined;
            draft.note("different-in-r", "the powers differ by up to errbound (1e-6 unless given).", { option: "errbound", difference: "D0663" });
            return true;
        },
    }),
    ssizePaired2x2: none(4, ["nmax", "sigLevel", "alternative", "strict", "nullOddsRatio", "errbound", "tsmethod"], "exact2x2 has the power of the test only (powerPaired2x2).", { difference: "D1078" }),
    gsdesignNormal: simple({ r: "clinfun::gsdesign.normal", args: ["sample", { kind: "number", name: "delta" }], options: { sd: num("sd"), ...SEQUENTIAL }, notes: [LOOKS] }),
    gsdesignBinomial: simple({ r: "clinfun::gsdesign.binomial", args: ["sample", ...numeric("pC", "pE")], options: { ...SEQUENTIAL, pooledVariance: flag("pooled.variance"), CPS: flag("CPS") }, notes: [LOOKS] }),
    gsdesignSurvival: simple({ r: "clinfun::gsdesign.survival", args: ["sample", { kind: "number", name: "haz.ratio" }], options: SEQUENTIAL, notes: [LOOKS] }),
    ph2simon: simple({ r: "clinfun::ph2simon", args: numeric("pu", "pa", "ep1", "ep2"), options: { nmax: num("nmax") } }),
    ph2single: simple({ r: "clinfun::ph2single", args: numeric("pu", "pa", "ep1", "ep2"), options: { nsoln: num("nsoln"), nmax: { ignored: true } } }),
    selectionDesign: none(1, ["p", "D", "k", "n", "probability", "nMax"], "no package of R has the design of Simon, Wittes and Ellenberg for selection among arms."),
    powerFree1wayTest: simple({
        r: "power.free1way.test", args: [{ kind: "scalar", name: "n", code: (code) => (code === "NA" ? "NULL" : code) }],
        options: { ...DESIGN, mu: { kind: "numbers", name: "mu" }, sigLevel, power, alternative: TWO },
        always: ["nsim = 1000", "seed = 1"],
        notes: [{ code: "random", message: "R averages the information over simulated samples (nsim): its power is up to 1% off that of rStats.js, which is exact.", difference: "D0947" }],
        check(_args, { alternative, delta }, draft) {
            if (alternative === "less" && delta === undefined)
                return draft.refuse("different-in-r", "R cannot solve for the shift of this alternative.", { option: "alternative", difference: "D1605" }) !== undefined;
            return true;
        },
    }),
    rfree1way: simple({ r: "rfree1way", args: ["number"], options: DESIGN, notes: [{ code: "random", message: "The same values need the same seed: set.seed() and setSeed()." }] }),
    wpCorrelation: solver("WebPower::wp.correlation", { n: num("n"), r: num("r"), power, p: num("p"), rho0: num("rho0"), alpha: num("alpha"), alternative: TWO }, ["n", "r", "power", "alpha"], {
        check(_args, { r }, draft) {
            if (typeof r === "number" && r < 0)
                return draft.refuse("different-in-r", "WebPower takes the absolute value of r.", { option: "r", difference: "D1597" }) !== undefined;
            return true;
        },
    }),
    wpRmanova: solver("WebPower::wp.rmanova", { n: num("n"), ng: num("ng"), nm: num("nm"), f: num("f"), nscor: num("nscor"), alpha: num("alpha"), power, type: num("type") }, ["n", "f", "power"]),
};
/** The arguments without a default of epi.sssimpleest*() */
function epiDefaults(call, options, defaults) {
    const absent = Object.entries({ N: "NA", ...defaults }).filter(([k]) => options[k] === undefined).map(([k, v]) => rArg(k, v));
    if (options.error === undefined)
        absent.push('error = "relative"');
    return absent.length === 0 ? call : `${call.slice(0, -1)}, ${absent.join(", ")})`;
}
