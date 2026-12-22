## Added
- `confintRma`: `type: "HT"`, the test-based interval of Higgins and Thompson (2002, method III) for tau^2, tau, I^2 and H^2 of models without moderators (metafor's `confint(type = "HT")`; matches to 1e-9).
- `leave1outRmaMh` and `cumulRmaMh` (metafor's `leave1out()` and `cumul()` of rma.mh and rma.peto fits): the estimate, test, interval, Q, I^2 and H^2 with each study left out, or after adding the studies in the order of the sort keys `order`.
- `rmaMv`: `cvvc: true` gives `vvc` (and `vvcNames`), the variance-covariance matrix of the estimated variance and correlation components (the inverse Hessian of the log-likelihood).
- `rmaMv`: `dist: "gcd"`, great-circle distances in km on the WGS84 ellipsoid between points `~ lon + lat | outer`.

## Changed
- (none)

## Fixed
- (none)

## Differences
- D1586: `dist: "gcd"` is the exact geodesic where metafor's distances differ from it by up to 3e-5 (fits agree to about 1e-4); `cvvc: "varcov"` is not offered; `vvc` agrees to about 1e-3.
- D1587: `leave1outRmaMh` and `cumulRmaMh` have no `transf`; `order` is a vector of sort keys as metafor's; `type: "HT"` errors for moderators and equal-effects models.
- D0884 rewritten (what remains not offered).

## Warnings (to catalogue in P9)
- "Error when trying to invert the Hessian." (metafor's text): `rmaMv` with `cvvc` when the Hessian of the components cannot be inverted (a component on its bound); src/meta/rmaMv.ts.
