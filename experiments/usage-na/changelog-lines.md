### Fixed

- `lmer` and `glmer`: `dataUsage` recorded a row left out for a missing `offset` (glmer: also `mustart`, `etastart`) as `"missingWeight"` of `"(weights)"`; it is now `"missing"` of `"(offset)"` (`"(mustart)"`, `"(etastart)"`). The rows used and the estimates are unchanged.
- `cumulRmaMh` with a missing key in `order` (NaN or null): the study is left out of the steps, as metafor's `cumul()` does, and `dataUsage` records it. Before, null was read as 0 and NaN left the studies in a wrong order, without an error.
- `ciSe` (`specificities`) and `ciSp` (`sensitivities`) given `null`: a RangeError that says the values must be numbers, instead of a TypeError from inside.
