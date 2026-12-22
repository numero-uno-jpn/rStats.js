### Added
- `survfitCoxph` on a stratified Cox fit (`strata()` in the formula, or the option `strata` of the array form): one baseline hazard per stratum and the curves of every stratum for each profile, as `survfit(coxph(... + strata(g)), newdata)`. The result gains `strata` (the stratum of each row), `strataNames`, `strataSummary` (R's table columns per stratum) and `at.strata`; `median` has one row per curve and stratum (R's table order). Strata are named as R does (the levels alone when every `strata()` variable is a factor or character, else `g=u, h=1`). Compared with R in 22 cases (fixture survfitCoxStrata).
- `survfitCoxph` on counting-process data (`Surv(start, stop, status)`, or the option `start`): the risk set at t is start < t <= stop, also at the times with only censorings, and start and stop times are merged together as in `coxph`; with strata too.

### Changed
- `survfitCoxph` no longer refuses strata and counting-process fits: the error now only names clusters (`survfitCoxph: clusters are not supported`). Fits without strata give the same output as before.

### Differences
- `survfitCoxph` still refuses newdata that names a strata variable (R then gives one stratum per row), clusters, offsets, and does not yet give the curves of one subject over several (start, stop] rows (`id`) (D0834).
