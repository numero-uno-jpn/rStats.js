// The densities fitted by maximum likelihood to the controls and to the cases of a ROC curve, for smoothRoc's
// "fitdistr" method (pROC's smooth(roc, method = "fitdistr"), which fits each density with MASS::fitdistr). The
// closed-form fits (normal, log-normal, exponential, geometric, Poisson) are exact, the Weibull shape is the root of its
// likelihood equation; the others (logistic, Cauchy, gamma) are found by BFGS to the optimum of the likelihood (R's
// optim stops near it: D1584). Written for
// rStats.js from the maximum likelihood equations and the output of pROC's public functions
// (experiments/w148/b2/04, 05; no ported code).
import { dcauchy1 } from "../distributions/cauchy.js";
import { dexp1 } from "../distributions/exponential.js";
import { dgamma1 } from "../distributions/gamma.js";
import { dgeom1 } from "../distributions/geometric.js";
import { dlnorm1 } from "../distributions/lognormal.js";
import { dlogis1 } from "../distributions/logistic.js";
import { dpois1 } from "../distributions/poisson.js";
import { dweibull1 } from "../distributions/weibull.js";
import { optim } from "../optim/optim.js";
import { unreported } from "../internal/warnings.js";
import { matchChoice } from "./power.js";
import { maxOf } from "../internal/extremes.js";
/** The names of the densities (MASS::fitdistr's, those that smoothRoc fits) */
export const FIT_DENSITIES = ["normal", "logistic", "lognormal", "log-normal", "exponential", "gamma", "weibull", "cauchy", "geometric", "poisson"];
const mean = (x) => x.reduce((s, v) => s + v, 0) / x.length;
const sdMle = (x) => {
    const m = mean(x);
    return Math.sqrt(x.reduce((s, v) => s + (v - m) ** 2, 0) / x.length);
};
const median = (x) => {
    const s = [...x].sort((a, b) => a - b);
    const h = s.length >> 1;
    return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
};
/**
 * The observations less their median, in units of their interquartile range (of the mean distance from the median where
 * that is 0): optim's finite-difference steps are absolute, so that a location-scale fit of the data as they are
 * depended on their units (samples in units of 1e-9 returned the starting values). `unit` is 0 for equal observations.
 */
function standardised(x) {
    const centre = median(x);
    const q = [...x].sort((a, b) => a - b);
    const n = x.length;
    const unit = q[Math.ceil(0.75 * (n - 1))] - q[Math.floor(0.25 * (n - 1))] || mean(x.map((v) => Math.abs(v - centre)));
    return { z: x.map((v) => (v - centre) / unit), centre, unit };
}
/** The negative log-likelihood minimised over log-parameters (positive ones) or plain ones */
function fit(start, nll) {
    const r = unreported(() => optim(start, (p) => {
        const v = nll(p);
        return Number.isFinite(v) ? v : 1e300;
    }, { method: "BFGS", control: { reltol: 1e-15, maxit: 2000 } }));
    return r.par;
}
/**
 * The location and the scale of largest likelihood. The search is repeated in the units of its own result while that raises
 * the likelihood: one far observation among a few makes the interquartile range, and with it optim's steps, too large for
 * the others
 */
function locationScale(x, need, startOf, density) {
    const { z, centre, unit } = standardised(x);
    need(unit > 0, "the observations are all equal");
    const nll = (at) => (p) => -at.reduce((s, v) => s + density(v, p[0], Math.exp(p[1]), true), 0);
    const [m0, s0] = startOf(z);
    let [location, logScale] = fit([m0, Math.log(s0)], nll(z));
    for (let round = 0; round < 5; round++) {
        const scale = Math.exp(logScale), before = nll(z)([location, logScale]);
        if (!(scale > 0 && Number.isFinite(before)))
            break;
        const [m, s] = fit([0, 0], nll(z.map((v) => (v - location) / scale)));
        const next = [location + scale * m, logScale + s];
        if (!(nll(z)(next) < before - 1e-9 * Math.max(1, Math.abs(before))))
            break;
        [location, logScale] = next;
    }
    return { location: centre + unit * location, scale: unit * Math.exp(logScale) };
}
/**
 * The fitted density of `x`, as a function of a grid.
 *
 * @param name A name of {@link FIT_DENSITIES} (abbreviations are accepted).
 * @param x The observations of one class.
 */
export function fittedDensity(name, x) {
    const d = matchChoice(name, FIT_DENSITIES, "density");
    const n = x.length;
    const need = (ok, what) => {
        if (!ok)
            throw new RangeError(`the ${d} density cannot be fitted: ${what}`);
    };
    // (from the observations themselves: the standard deviation of equal logarithms can be rounding)
    const varied = x.some((v) => v !== x[0]);
    if (n < 2)
        throw new RangeError("the density cannot be fitted to fewer than two observations");
    switch (d) {
        case "normal": {
            const m = mean(x);
            const s = sdMle(x);
            need(varied && s > 0, "the observations are all equal");
            return (g) => g.map((t) => Math.exp(-0.5 * ((t - m) / s) ** 2) / (s * Math.sqrt(2 * Math.PI)));
        }
        case "lognormal":
        case "log-normal": {
            need(x.every((v) => v > 0), "the observations must be positive");
            const l = x.map(Math.log);
            const m = mean(l);
            const s = sdMle(l);
            need(varied && s > 0, "the observations are all equal");
            return (g) => g.map((t) => dlnorm1(t, m, s, false));
        }
        case "exponential": {
            need(x.every((v) => v >= 0), "the observations must not be negative");
            const rate = 1 / mean(x);
            need(Number.isFinite(rate), "the mean is 0");
            return (g) => g.map((t) => dexp1(t, rate, false));
        }
        case "geometric": {
            need(x.every((v) => v >= 0 && Number.isInteger(v)), "the observations must be non-negative integers");
            const p = 1 / (1 + mean(x));
            return (g) => g.map((t) => dgeom1(t, p, false));
        }
        case "poisson": {
            need(x.every((v) => v >= 0 && Number.isInteger(v)), "the observations must be non-negative integers");
            const lambda = mean(x);
            return (g) => g.map((t) => dpois1(t, lambda, false));
        }
        case "logistic": {
            const { location, scale } = locationScale(x, need, (z) => [mean(z), (Math.sqrt(3) * sdMle(z)) / Math.PI], dlogis1);
            return (g) => g.map((t) => dlogis1(t, location, scale, false));
        }
        case "cauchy": {
            const { location, scale } = locationScale(x, need, (z) => {
                const q = [...z].sort((a, b) => a - b);
                const iqr = q[Math.ceil(0.75 * (n - 1))] - q[Math.floor(0.25 * (n - 1))];
                return [median(z), Math.max(iqr / 2, 1e-8)];
            }, dcauchy1);
            return (g) => g.map((t) => dcauchy1(t, location, scale, false));
        }
        case "gamma": {
            need(x.every((v) => v > 0), "the observations must be positive");
            const m = mean(x);
            const v = x.reduce((s, t) => s + (t - m) ** 2, 0) / n;
            need(varied && v > 0, "the observations are all equal");
            const [lsh, lsc] = fit([Math.log((m * m) / v), Math.log(v / m)], (p) => -x.reduce((s, t) => s + dgamma1(t, Math.exp(p[0]), Math.exp(p[1]), true), 0));
            const shape = Math.exp(lsh);
            const scale = Math.exp(lsc);
            return (g) => g.map((t) => dgamma1(t, shape, scale, false));
        }
        case "weibull": {
            need(x.every((v) => v > 0), "the observations must be positive");
            const l = x.map(Math.log);
            const sl = sdMle(l);
            need(varied && sl > 0, "the observations are all equal");
            // the profile equation of the shape c on z = log(x), centred and in units of its standard deviation: with weights
            // exp(c z), the weighted mean of z is 1/c. Its left side less its right side increases in c, from below 0. (A search
            // of the likelihood over log c and log scale stops early for a small relative spread, where c is in the hundreds.)
            // The logarithms are those of x / m, m the median, so that close observations keep their differences
            const m = median(x);
            const lm = x.map((v) => (Math.abs(v - m) < m / 2 ? Math.log1p((v - m) / m) : Math.log(v / m)));
            const centre = mean(lm);
            const unit = sdMle(lm);
            const z = lm.map((v) => (v - centre) / unit);
            const top = maxOf(z);
            const g = (c) => {
                let sw = 0;
                let sz = 0;
                for (const v of z) {
                    const w = Math.exp(c * (v - top));
                    sw += w;
                    sz += w * v;
                }
                return sz / sw - 1 / c;
            };
            let [lo, hi] = [0, 1];
            while (g(hi) < 0)
                [lo, hi] = [hi, 2 * hi];
            for (let c = (lo + hi) / 2; c > lo && c < hi; c = (lo + hi) / 2) {
                if (g(c) < 0)
                    lo = c;
                else
                    hi = c;
            }
            const shape = hi / unit;
            const scale = m * Math.exp(centre + unit * (top + Math.log(mean(z.map((v) => Math.exp(hi * (v - top))))) / hi));
            return (g) => g.map((t) => dweibull1(t, shape, scale, false));
        }
    }
}
