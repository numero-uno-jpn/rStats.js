// The R code of the distributions, the random numbers and the special functions (rCode).
//
// Written for rStats.js (no ported code) from the help pages of base and stats, extraDistr, mvtnorm, MASS (mvrnorm,
// rnegbin), parallel (nextRNGStream) and pracma (erfinv, erfcinv, gammainc).
import { flag, none, num, oneOf, simple } from "./simple.js";
import { isRef, isVector, operand, rArg, rCall, rScalar } from "./text.js";
/** A parameter: a number, or an array recycled as in R */
const each = (name) => ({ kind: "numbers", name });
/** Of each distribution: how many parameters go by place, the names of the others, "package::" and more */
const FAMILIES = {
    beta: { places: 2, named: ["ncp"] },
    binom: { places: 2 },
    cauchy: { places: 0, named: ["location", "scale"] },
    chisq: { places: 1, named: ["ncp"] },
    exp: { places: 0, named: ["rate"] },
    f: { places: 2, named: ["ncp"] },
    gamma: { places: 1, named: ["rate", "scale"] },
    geom: { places: 1 },
    hyper: { places: 3 },
    invgamma: { places: 1, named: ["beta"], of: "extraDistr::" },
    kumar: { places: 2, of: "extraDistr::" },
    laplace: { places: 0, named: ["mu", "sigma"], of: "extraDistr::" },
    lnorm: { places: 0, named: ["meanlog", "sdlog"] },
    logis: { places: 0, named: ["location", "scale"] },
    nbinom: { places: 1, named: ["prob", "mu"] },
    norm: { places: 0, named: ["mean", "sd"] },
    pareto: { places: 0, named: ["a", "b"], of: "extraDistr::" },
    pois: { places: 1 },
    signrank: { places: 1 },
    t: { places: 1, named: ["ncp"] },
    triang: { places: 0, named: ["a", "b", "c"], of: "extraDistr::" },
    unif: { places: 0, named: ["min", "max"] },
    weibull: { places: 1, named: ["scale"] },
    wilcox: { places: 2 },
};
const TAILS = { lowerTail: flag("lower.tail"), logP: flag("log.p") };
const RANDOM = { code: "random", message: "the numbers are those of rStats.js after the same seed: set.seed(1) in R, setSeed(1) in rStats.js. The last digits can depend on the machine R runs on." };
function families() {
    const out = {};
    for (const [family, { places, named = [], of = "" }] of Object.entries(FAMILIES)) {
        const parameters = Array.from({ length: places }, () => "numbers");
        const options = Object.fromEntries(named.map((name) => [name, each(name)]));
        const check = (_args, { ncp }, draft) => {
            if (ncp !== undefined)
                draft.note("different-in-r", "R computes the noncentral distributions to fewer digits, far tails to none.", { option: "ncp", difference: "D0003" });
            return true;
        };
        out[`d${family}`] = simple({ r: `${of}d${family}`, args: ["numbers", ...parameters], options: { ...options, log: flag("log") }, check });
        for (const kind of ["p", "q"])
            out[`${kind}${family}`] = simple({ r: `${of}${kind}${family}`, args: ["numbers", ...parameters], options: { ...options, ...TAILS }, check });
        out[`r${family}`] = simple({ r: `${of}r${family}`, args: ["number", ...parameters], options, notes: [RANDOM] });
    }
    return out;
}
/** The arcsine distribution on (a, b): beta(1/2, 1/2) moved */
const arcsine = (kind) => {
    const written = simple({ r: `${kind}beta`, args: ["numbers"], options: { a: num("a"), b: num("b"), ...(kind === "d" ? { log: flag("log") } : TAILS) } });
    return {
        ...written,
        write([x, given], draft) {
            const { a = 0, b = 1, ...rest } = (given ?? {});
            for (const [option, v] of Object.entries({ a, b }))
                if (typeof v !== "number" && !isRef(v))
                    return draft.refuse("value", `'${option}' must be a number`, { option });
            if (a === b)
                return draft.refuse("value", "'a' must be below 'b'", { option: "a" });
            const call = written.write([kind === "q" || (a === 0 && b === 1) ? x : 0, rest], draft);
            if (call === undefined || (a === 0 && b === 1))
                return call;
            const [from, to] = [a, b].map((v) => (isRef(v) ? operand(v.text) : rScalar(v)));
            if (kind === "q")
                return `${from} + (${to} - ${from}) * ${call}`;
            const values = isRef(x) ? operand(x.text) : simple({ r: "c", args: ["numbers"] }).write([x], draft)?.replace(/^c\((.*)\)$/s, "$1");
            if (values === undefined)
                return undefined;
            const moved = call.replace(/^(\w+)\([^,)]*/, (_, fn) => `${fn}((${values} - ${from}) / (${to} - ${from})`);
            if (kind === "p")
                return moved;
            return rest.log === true ? `${moved} - log(${to} - ${from})` : `${moved} / (${to} - ${from})`;
        },
    };
};
const arcsineShapes = (entry) => ({
    ...entry,
    write: (args, draft) => {
        const call = entry.write(args, draft);
        // (the shapes after the value: dbeta(x, 0.5, 0.5, log = TRUE))
        return call === undefined ? undefined : insertShapes(call);
    },
});
/** Puts the shapes 0.5, 0.5 after the first argument of the call of dbeta, pbeta or qbeta */
function insertShapes(call) {
    const start = call.search(/[dpq]beta\(/) + 6;
    let depth = 0;
    for (let i = start; i < call.length; i++) {
        const c = call[i];
        if (c === "(")
            depth++;
        else if ((c === "," || c === ")") && depth === 0)
            return `${call.slice(0, i)}, 0.5, 0.5${call.slice(i)}`;
        else if (c === ")")
            depth--;
    }
    return call;
}
/** The integration of mvtnorm, whose maxpts counts all the points, that of rStats.js those of each of 12 shifts */
function mvtOptions(options, abseps) {
    const { maxpts, abseps: given = abseps } = options;
    const points = maxpts === undefined ? "1e6" : isRef(maxpts) ? `12 * (${maxpts.text})` : rScalar(12 * maxpts);
    return rArg("algorithm", rCall("mvtnorm::GenzBretz", [rArg("maxpts", points), rArg("abseps", rScalar(given))]));
}
const MONTE_CARLO = "mvtnorm integrates by Monte Carlo from three dimensions on: its values change with the seed and agree within the tolerance 'abseps' only.";
const mvt = (r, args, quantile) => {
    const entry = simple({
        r: `mvtnorm::${r}`, args,
        options: { corr: { kind: "matrix", name: "corr" }, sigma: { kind: "matrix", name: "sigma" }, ...(quantile ? { tail: oneOf("tail", "both.tails", "lower.tail", "upper.tail") } : {}) },
    });
    return {
        ...entry,
        options: { ...entry.options, abseps: "written", maxpts: "written" },
        write(given, draft) {
            const at = args.length;
            const { abseps, maxpts, ...rest } = (given[at] ?? {});
            for (const [option, v] of Object.entries({ abseps, maxpts }))
                if (v !== undefined && typeof v !== "number" && !isRef(v))
                    return draft.refuse("value", `'${option}' must be a number`, { option });
            if (rest.corr !== undefined && rest.sigma !== undefined)
                return draft.refuse("option", "give 'corr' or 'sigma', not both", { option: "corr" });
            // (the default of mvtnorm is "lower.tail")
            if (quantile && rest.tail === undefined)
                rest.tail = "both.tails";
            const call = entry.write([...given.slice(0, at), rest], draft);
            if (call === undefined)
                return undefined;
            draft.note("random", MONTE_CARLO, { difference: "D0837" });
            return call.replace(/\)$/, `, ${mvtOptions({ abseps, maxpts }, quantile ? 1e-5 : 1e-6)})${quantile ? "$quantile" : ""}`);
        },
    };
};
const SMIRNOV = { z: { kind: "sample", name: "z" }, alternative: oneOf("alternative", "two.sided", "less", "greater") };
const SIMULATED = { exact: flag("exact"), simulate: flag("simulate"), B: num("B") };
const smirnovNotes = (_args, { simulate }, draft) => {
    if (simulate !== undefined && simulate !== false)
        draft.note("random", RANDOM.message, { option: "simulate" });
    return true;
};
const COMPATIBLE = { rCompatible: { refused: "the other values at the edge cases are not those of R", code: "different-in-r" } };
/** Functions with rCompatible: only its default, true, is R's */
const compatible = (entry) => ({
    ...entry,
    options: { rCompatible: "refused" },
    write(args, draft) {
        const last = args.at(-1);
        return entry.write(typeof last === "object" && last !== null && last.rCompatible === true ? args.slice(0, -1) : args, draft);
    },
});
const special = (r, count = 1, options) => simple({ r, args: Array.from({ length: count }, () => "number"), ...(options === undefined ? {} : { options }) });
/** A formula of base R in the place of a function: `code` of the values of the arguments */
const formula = (count, code, note) => ({
    arity: count,
    options: {},
    write(args, draft) {
        const values = Array.from({ length: count }, (_, i) => args[i]).map((v, i) => {
            if (isRef(v))
                return `(${v.text})`;
            if (typeof v !== "number")
                return draft.refuse("value", `argument ${i + 1} must be a number or an R expression`);
            return v < 0 ? `(${rScalar(v)})` : rScalar(v);
        });
        if (values.includes(undefined))
            return undefined;
        if (note !== undefined)
            draft.note("different-in-r", note);
        return code(...values);
    },
});
const SAMPLE = { size: num("size"), replace: flag("replace"), prob: { kind: "sample", name: "prob" } };
/** sample(x): R takes a single number x for 1:x */
const sampleCode = {
    ...simple({ r: "sample", args: ["vector"], options: SAMPLE }),
    write(args, draft) {
        const written = simple({ r: "sample", args: ["vector"], options: SAMPLE, notes: [RANDOM] });
        const x = args[0];
        if (isRef(x))
            draft.note("different-in-r", "where the vector has a single number, R samples from 1 to that number.");
        if (isVector(x) && x.length === 1 && typeof x[0] === "number")
            return draft.refuse("different-in-r", "R's sample of a single number x samples from 1:x");
        return written.write(args, draft);
    },
};
const birthday = { classes: num("classes"), coincident: num("coincident"), exact: { kind: "boolean" } };
const birthdayEntry = (r, argument) => {
    const entry = simple({ r, args: [argument], options: birthday });
    return {
        ...entry,
        options: { classes: "written", coincident: "written", exact: "refused" },
        write([n, given], draft) {
            const { exact, ...rest } = (given ?? {});
            if (exact !== undefined && exact !== false)
                return draft.refuse("option", "R has only the approximation for three or more coincident", { option: "exact", difference: "D0900" });
            return entry.write([n, rest], draft);
        },
    };
};
const stateCode = (v, draft) => simple({ r: "as.integer", args: ["sample"] }).write([v], draft);
export const DISTRIBUTIONS = {
    ...families(),
    darcsine: arcsineShapes(arcsine("d")),
    parcsine: arcsineShapes(arcsine("p")),
    qarcsine: arcsineShapes(arcsine("q")),
    rarcsine: none(2, ["a", "b"], "no package of R that rStats.js is compared with has random numbers of the arcsine distribution."),
    distSummary: none(2, [], "R has no function for the mean, the variance, the mode and so on of a distribution."),
    dmultinom: simple({ r: "dmultinom", args: ["sample", { kind: "sample", name: "prob" }], options: { size: num("size"), log: flag("log") } }),
    ptukey: simple({ r: "ptukey", args: ["numbers", "numbers", "numbers"], options: { nranges: each("nranges"), ...TAILS }, notes: [{ message: "R computes this distribution to fewer digits (an error up to about 1e-8, more with few degrees of freedom).", difference: "D0005" }] }),
    qtukey: simple({ r: "qtukey", args: ["numbers", "numbers", "numbers"], options: { nranges: each("nranges"), ...TAILS }, notes: [{ message: "R's search for the quantile stops at about 4 digits.", difference: "D0005" }] }),
    pbirthday: birthdayEntry("pbirthday", { kind: "number" }),
    qbirthday: birthdayEntry("qbirthday", { kind: "number", optional: true }),
    psmirnov: simple({ r: "psmirnov", args: ["numbers", { kind: "sample", name: "sizes" }], options: {
            ...SMIRNOV, ...SIMULATED, lowerTail: flag("lower.tail"),
            logP: { refused: "R's psmirnov with log.p = TRUE gives a simulated approximation.", code: "different-in-r", difference: "D0898" },
        }, check(args, options, draft) {
            if (options.exact === false && options.lowerTail === false)
                return draft.refuse("different-in-r", "R's upper tail of the limiting distribution is 0 far from the centre.", { option: "exact", difference: "D1003" }) !== undefined;
            if (options.exact === false)
                draft.note("different-in-r", "R sums the limiting distribution to about 6 digits.", { option: "exact", difference: "D1002" });
            return smirnovNotes(args, options, draft);
        } }),
    qsmirnov: simple({ r: "qsmirnov", args: ["numbers", { kind: "sample", name: "sizes" }], options: { ...SMIRNOV, ...SIMULATED }, check: smirnovNotes, notes: [{ message: "at p = 0 and p = 1 R can give -1 and Inf, rStats.js the ends of the support.", difference: "D0897" }] }),
    rsmirnov: simple({ r: "rsmirnov", args: ["number", { kind: "sample", name: "sizes" }], options: SMIRNOV, notes: [RANDOM] }),
    pbvnorm: {
        arity: 3, options: {}, write: ([lower, upper, rho], draft) => {
            const r = isRef(rho) ? rho.text : typeof rho === "number" ? rScalar(rho) : draft.refuse("value", "'rho' must be a number");
            if (r === undefined)
                return undefined;
            return simple({ r: "mvtnorm::pmvnorm", args: [{ kind: "sample", name: "lower" }, { kind: "sample", name: "upper" }], always: [rArg("corr", `matrix(c(1, ${r}, ${r}, 1), nrow = 2)`)] }).write([lower, upper], draft);
        },
    },
    pmvnorm: mvt("pmvnorm", [{ kind: "sample", name: "lower" }, { kind: "sample", name: "upper" }], false),
    pmvt: mvt("pmvt", [{ kind: "sample", name: "lower" }, { kind: "sample", name: "upper" }, { kind: "number", name: "df" }], false),
    qmvnorm: mvt("qmvnorm", ["number"], true),
    qmvt: mvt("qmvt", ["number", { kind: "number", name: "df" }], true),
    mvrnorm: simple({ r: "MASS::mvrnorm", args: ["number", "sample", "matrix"], options: { tol: num("tol") }, notes: [RANDOM] }),
    rmultinom: simple({ r: "rmultinom", args: ["number", "number", "sample"], notes: [RANDOM] }),
    rnegbin: simple({ r: "MASS::rnegbin", args: ["number", { kind: "numbers", name: "mu" }, { kind: "numbers", name: "theta" }], notes: [RANDOM] }),
    rWishart: simple({ r: "rWishart", args: ["number", "number", "matrix"], notes: [RANDOM] }),
    r2dtable: simple({ r: "r2dtable", args: ["number", "sample", "sample"], notes: [RANDOM] }),
    sampleInt: simple({
        r: "sample.int", args: ["number"], options: SAMPLE, notes: [RANDOM],
        wrap: (call) => `${call} - 1`, // (the indices of rStats.js count from 0)
    }),
    sample: sampleCode,
    setSeed: simple({ r: "set.seed", args: ["number"] }),
    getRandomSeed: { arity: 0, options: {}, write: () => ".Random.seed" },
    setRandomSeed: { arity: 1, options: {}, write: ([state], draft) => ((code) => code && `assign(".Random.seed", ${code}, envir = globalenv())`)(stateCode(state, draft)) },
    nextRNGStream: { arity: 1, options: {}, write: ([state], draft) => ((code) => { draft.packages.add("parallel"); return code && `parallel::nextRNGStream(${code})`; })(stateCode(state, draft)) },
    nextRNGSubStream: { arity: 1, options: {}, write: ([state], draft) => ((code) => { draft.packages.add("parallel"); return code && `parallel::nextRNGSubStream(${code})`; })(stateCode(state, draft)) },
    RNGkind: simple({
        r: "RNGkind", args: [], options: {
            kind: oneOf("kind", "default", "Mersenne-Twister", "L'Ecuyer-CMRG", "Wichmann-Hill", "Marsaglia-Multicarry", "Super-Duper", "Knuth-TAOCP", "Knuth-TAOCP-2002"),
            normalKind: oneOf("normal.kind", "default", "Inversion", "Box-Muller", "Kinderman-Ramage"), sampleKind: oneOf("sample.kind", "default", "Rejection", "Rounding"),
        },
    }),
    setWarningHandler: none(1, [], "R has its own handling of warnings (withCallingHandlers)."),
};
const DIGITS = "near 0 the formula of R keeps fewer digits.";
export const SPECIAL = {
    besselI: special("besselI", 2, { exponScaled: flag("expon.scaled") }),
    besselJ: special("besselJ", 2),
    besselK: special("besselK", 2, { exponScaled: flag("expon.scaled") }),
    besselY: special("besselY", 2),
    beta: special("beta", 2),
    lbeta: special("lbeta", 2),
    choose: compatible(special("choose", 2, COMPATIBLE)),
    lchoose: compatible(special("lchoose", 2, COMPATIBLE)),
    factorial: special("factorial"),
    lfactorial: special("lfactorial"),
    gamma: special("gamma"),
    lgamma: special("lgamma"),
    digamma: special("digamma"),
    trigamma: compatible(special("trigamma", 1, COMPATIBLE)),
    psigamma: compatible(simple({ r: "psigamma", args: ["number", { kind: "number", name: "deriv", optional: true }], options: COMPATIBLE })),
    erfinv: special("pracma::erfinv"),
    erfcinv: special("pracma::erfcinv"),
    gammainc: special("pracma::gammainc", 2),
    erf: formula(1, (x) => `sign(${x}) * pchisq(2 * ${x}^2, df = 1)`),
    erfc: formula(1, (x) => `2 * pnorm(${x} * sqrt(2), lower.tail = FALSE)`),
    lgamma1p: formula(1, (x) => `lgamma(1 + ${x})`, DIGITS),
    log1mexp: formula(1, (x) => `pexp(${x}, log.p = TRUE)`),
    log1pexp: formula(1, (x) => `-plogis(-${x}, log.p = TRUE)`),
    log1pmx: formula(1, (x) => `log1p(${x}) - ${x}`, DIGITS),
    perm: formula(2, (n, k) => `choose(${n}, ${k}) * factorial(${k})`, "for a k that is no whole number the values differ."),
};
