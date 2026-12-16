// Inverse Gaussian random variates (internal: simulateGlmer's inverse.gaussian family; 1.35.0).
//
// The generator of Michael, Schucany & Haas (1976), "Generating random variates using transformations with multiple
// roots" (The American Statistician 30(2), 88-90): with ν = Z² a χ²₁ variate, the smaller root of the quadratic
// λ(x − μ)² = μ²xν,
//   x₁ = μ + μ²ν/(2λ) − (μ/(2λ)) √(4μλν + μ²ν²),
// is returned with probability μ/(μ + x₁), otherwise the other root μ²/x₁. x₁ is computed as μ / (1 + a + √(a(2 + a))),
// a = μν/(2λ) (the same number: the two roots multiply to μ²), which does not cancel for large a.
//
// R itself has no inverse Gaussian generator; lme4's simulate uses statmod's rinvgauss, which is not available to the
// oracle (oracle/mixedsimulate-behaviour.md, "1.35.0"). The order of the random numbers is therefore a choice: all n
// standard normals of a call first (R's norm_rand, the default inversion), then the n uniforms, as a vectorised R
// generator draws them (rnorm(n) then runif(n)). It is not verified against statmod.
// Written for rStats.js from the paper (no ported code).
import { normRand, unifRand } from "./rng.js";
/**
 * n inverse Gaussian variates with means `mean[i]` and shapes `shape[i]` (λ; the variance is μ³/λ, the dispersion
 * 1/λ), one standard normal per variate first, then one uniform per variate. A mean or shape that is not positive and
 * finite gives NaN (and still consumes its random numbers, so that the stream does not depend on the values); an
 * infinite shape (dispersion 0) gives the mean.
 */
export function rinvgaussVector(mean, shape) {
    const n = mean.length;
    const nu = Array.from({ length: n }, () => {
        const z = normRand();
        return z * z;
    });
    const u = Array.from({ length: n }, () => unifRand());
    return nu.map((v, i) => {
        const mu = mean[i];
        const lambda = shape[i];
        if (!(mu > 0 && mu < Infinity) || !(lambda > 0))
            return NaN;
        if (lambda === Infinity)
            return mu;
        const a = (mu * v) / (2 * lambda);
        // (a = Infinity for a huge ν/λ: x₁ = 0, which is accepted with probability 1)
        const x1 = mu / (1 + a + Math.sqrt(a * (2 + a)));
        return u[i] <= mu / (mu + x1) ? x1 : (mu / x1) * mu;
    });
}
