// The martingale, deviance, Schoenfeld, scaled Schoenfeld and partial residuals of a Cox fit (survival's
// residuals.coxph; 1.48.0). Written for rStats.js from Therneau, Grambsch and Fleming (1990) for the martingale and
// deviance residuals, Schoenfeld (1982) and Grambsch and Therneau (1994) for the (scaled) Schoenfeld residuals, and
// the output of R's public functions (no ported code). They are computed from the sorted data the fit keeps for
// coxZph (`coxZphData`), directly on the (start, stop] risk sets of each event time (O(n) per event time).
// Efron's ties: at a time with d deaths the hazard is split into d steps (step m: f = m / d, risk sum S0 - f E0); a
// death shares in step m with the weight 1 - f, a row at risk that does not die with the weight 1.
import { survInfoOf } from "./survivalFormula.js";
import { ldexp } from "../internal/summary.js";
import { dot } from "../internal/denseHelpers.js";
import { rowOnBasis } from "./designBasis.js";
import { solveUpper } from "./mixedBasis.js";
export const COXPH_MORE_TYPES = ["martingale", "deviance", "schoenfeld", "scaledsch", "partial"];
/**
 * The residuals of type martingale, deviance, schoenfeld, scaledsch or partial, one row per observation used
 * (martingale, deviance: one column; partial: one column per term) or per event (Schoenfeld, in the order of the
 * strata and the event times; the rows of tied counting-process events in reverse order, as coxZph).
 */
export function coxphMoreRows(fit, type, weighted) {
    const data = fit.coxZphData;
    if (data === undefined && fit.nevent === 0) {
        // no events: the martingale and deviance residuals are 0, there are no Schoenfeld rows, the terms are 0
        const rows = fit.linearPredictors.length;
        if (type === "schoenfeld" || type === "scaledsch")
            return [];
        const cols = type === "partial" ? (survInfoOf(fit) === undefined ? fit.coefficients.length : new Set(survInfoOf(fit).assign).size) : 1;
        return Array.from({ length: rows }, () => new Array(cols).fill(0));
    }
    if (data === undefined) {
        const why = fit.residualInputs?.unsupported;
        throw new RangeError(`the ${type} residuals of ${why ?? "this fit"} are not supported`);
    }
    const n = data.sortedTime.length;
    const p = fit.coefficients.length;
    // (a fit in the orthogonal basis of nearly collinear covariates: its rows and coefficients there)
    const basis = data.basis, X = basis?.x ?? data.sortedX, offset = basis === undefined ? data.sortedOffset : basis.offset;
    // (a coefficient on its way to infinity, whose information vanished, is NaN in the result, but the log-likelihood and
    // the linear predictors are those of its last value; it was 0 here. 1.49.3. For counting-process data the linear
    // predictors take it as 0, as R's)
    const beta = basis?.beta ?? data.betaScaled.map((b, j) => (Number.isNaN(fit.coefficients[j]) && data.sortedStart !== undefined ? 0 : b));
    const eta = (j) => {
        let e = offset?.[j] ?? 0;
        for (let k = 0; k < p; k++)
            e += beta[k] * X[j][k];
        return e;
    };
    const efron = data.ties === "efron";
    const hazard = new Array(n).fill(0); // the cumulative hazard of each sorted row over its interval
    const schoenfeld = [];
    const wantSchoenfeld = type === "schoenfeld" || type === "scaledsch";
    const wantMartingale = type === "martingale" || type === "deviance" || type === "partial";
    const etas = Array.from({ length: n }, (_, j) => eta(j));
    for (let lo = 0; lo < n;) {
        let hi = lo;
        while (!data.stratumEnd[hi])
            hi++;
        for (let i = lo; i <= hi;) {
            const t = data.sortedTime[i];
            let end = i;
            while (end < hi && data.sortedTime[end + 1] === t)
                end++;
            const deaths = [];
            for (let j = i; j <= end; j++)
                if (data.sortedEvent[j])
                    deaths.push(j);
            if (deaths.length > 0) {
                const risk = [];
                let shift = -Infinity;
                for (let j = lo; j <= hi; j++) {
                    const atRisk = data.sortedStart === undefined ? data.sortedTime[j] >= t : data.sortedStart[j] < t && data.sortedTime[j] >= t;
                    if (!atRisk)
                        continue;
                    risk.push(j);
                    shift = Math.max(shift, etas[j]);
                }
                if (risk.length > 0 && Number.isFinite(shift)) {
                    let s0 = 0;
                    let e0 = 0;
                    const s1 = new Array(p).fill(0);
                    const e1 = new Array(p).fill(0);
                    const r = new Map();
                    for (const j of risk) {
                        const rj = Math.exp(etas[j] - shift);
                        r.set(j, rj);
                        const wr = data.sortedWeight[j] * rj;
                        s0 += wr;
                        const dies = data.sortedEvent[j] && data.sortedTime[j] === t;
                        if (dies)
                            e0 += wr;
                        if (wantSchoenfeld) {
                            for (let k = 0; k < p; k++) {
                                s1[k] += wr * X[j][k];
                                if (dies)
                                    e1[k] += wr * X[j][k];
                            }
                        }
                    }
                    let dw = 0;
                    for (const j of deaths)
                        dw += data.sortedWeight[j];
                    const steps = efron ? deaths.length : 1;
                    const xbar = new Array(p).fill(0);
                    for (let m = 0; m < steps; m++) {
                        const f = m / steps;
                        const denom = s0 - f * e0;
                        const lambda = dw / steps / denom;
                        if (wantMartingale) {
                            for (const j of risk) {
                                const dies = data.sortedEvent[j] && data.sortedTime[j] === t;
                                hazard[j] += (dies ? 1 - f : 1) * r.get(j) * lambda;
                            }
                        }
                        if (wantSchoenfeld)
                            for (let k = 0; k < p; k++)
                                xbar[k] += (s1[k] - f * e1[k]) / denom / steps;
                    }
                    if (wantSchoenfeld) {
                        for (const j of deaths) {
                            const row = new Array(p);
                            const d = X[j].map((v, k) => v - xbar[k]);
                            for (let k = 0; k < p; k++)
                                row[k] = (basis === undefined ? d[k] : d.reduce((s, v, i) => (i > k ? s : s + v * basis.r[i][k]), 0)) * data.inverseCovariateScale[k];
                            schoenfeld.push({ input: data.sortedToInput[j], row });
                        }
                    }
                }
            }
            i = end + 1;
        }
        lo = hi + 1;
    }
    // the weights of the fit in the order of the input rows (the sorted ones are in units of a power of 2)
    const weightOf = (input) => data.weights[input];
    if (wantSchoenfeld) {
        let rows = schoenfeld.map((s) => (weighted ? s.row.map((v) => v * weightOf(s.input)) : s.row));
        if (type === "scaledsch") {
            const timesV = timesModelVariance(fit);
            const nd = schoenfeld.length;
            rows = rows.map((row) => timesV(row).map((sum, l) => {
                return sum * nd + (Number.isNaN(fit.coefficients[l]) ? 0 : fit.coefficients[l]);
            }));
        }
        return rows;
    }
    // martingale: the event indicator minus the cumulative hazard times exp(eta), per row in input order
    const martingale = new Array(n);
    const status = new Array(n);
    for (let j = 0; j < n; j++) {
        const input = data.sortedToInput[j];
        status[input] = data.sortedEvent[j] ? 1 : 0;
        martingale[input] = status[input] - hazard[j];
    }
    if (type === "martingale")
        return martingale.map((m, i) => [weighted ? m * weightOf(i) : m]);
    if (type === "deviance") {
        return martingale.map((m0, i) => {
            // weighted: sqrt(w) d, whose squares add up to the weighted deviance (1.49.2). R puts w m into the formula in
            // place of m, which is the same for a censored row but not for an event (NaN with a warning where w m > 1)
            const e = status[i];
            const d = Math.sign(m0) * Math.sqrt(-2 * (m0 + (e === 0 ? 0 : e * Math.log(e - m0))));
            return [weighted ? d * Math.sqrt(weightOf(i)) : d];
        });
    }
    // partial: the martingale residual plus the centred term of the linear predictor, one column per term
    const sinfo = survInfoOf(fit);
    const groups = sinfo === undefined ? fit.coefficients.map((_, j) => [j]) : [...new Set(sinfo.assign)].map((a) => sinfo.assign.flatMap((t, j) => (t === a ? [j] : [])));
    return martingale.map((m, i) => groups.map((cols) => {
        let term = 0;
        for (const j of cols) {
            const b = fit.coefficients[j];
            if (!Number.isNaN(b))
                term += b * (data.x[i][j] - fit.means[j]);
        }
        return (weighted ? m * weightOf(i) : m) + term;
    }));
}
/**
 * A row vector times the model-based variance V (naiveVar of a robust fit, else var). Where V itself leaves the doubles
 * (a covariate near 1e200 has a variance near 1e-400) it is taken in the fit's units, var_ij = unit_ij 2^(-e_i - e_j).
 */
export function timesModelVariance(fit) {
    const v = fit.naiveVar ?? fit.var;
    const inBasis = fit.varUnits?.basis;
    if (inBasis !== undefined) {
        // l' r^-1 U r^-T in units of powers of 2
        const e = fit.varUnits.exp, U = inBasis.naive ?? inBasis.unit;
        return (row) => {
            const g = rowOnBasis(inBasis.r, row.map((value, j) => ldexp(value, -e[j])));
            return solveUpper(inBasis.r, U.map((u) => dot(u, g))).map((value, l) => ldexp(value, -e[l]));
        };
    }
    const units = varianceOutOfRange(fit) ? (fit.naiveVar === undefined ? fit.varUnits : fit.varUnits?.naive) : undefined;
    if (units === undefined)
        return (row) => v.map((_, l) => row.reduce((sum, value, j) => sum + value * v[j][l], 0));
    return (row) => {
        const scaled = row.map((value, j) => ldexp(value, -units.exp[j]));
        return v.map((_, l) => ldexp(scaled.reduce((sum, value, j) => sum + value * units.unit[j][l], 0), -units.exp[l]));
    };
}
/** Whether a variance of an estimated coefficient underflowed or overflowed */
export function varianceOutOfRange(fit) {
    const v = fit.naiveVar ?? fit.var;
    return fit.coefficients.some((b, j) => !Number.isNaN(b) && !(v[j][j] > 2 ** -1000 && v[j][j] < 2 ** 1000));
}
