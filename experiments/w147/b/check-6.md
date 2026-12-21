# check-6 — C2 / C3 / C5 follow-up

Base: 40e9fddb594efb5e8f7798c0073c28b8095a53e0.

## Production behavior verified at base
- C2: timepoints evaluates the last corner at or before each requested time; times before zero or after a curve's last follow-up become NaN. `format()` renders NaN as `NA` in distinct estimate and variance tables.
- C3: cumulative meta-analysis carries each refit's usable `k`. Heterogeneity cells tau², tau and I² are shown only when k >= 2; they are `.` when k < 2.
- C5: `exponentiate` accepts `auto`, `always`, `never`. The deprecated `backtransf` alias maps true to auto and false to never; specifying both is rejected. The shared transform is used by pooled meta, influence, subgroup and trim-fill displays.

## Regression coverage strengthened
- `test/format-w147.test.ts`: assert the two timepoints tables' exact columns and row dimensions, and all NA cells for negative and beyond-follow-up times.
- Assert the metacum k=1 row has exactly three dot placeholders for tau², tau and I², while k=2 has numeric heterogeneity values.
- Assert actual transformed numeric estimates for auto ratio measures and always non-ratio measures; unchanged values for never; both legacy alias meanings; and exponentiation in influence, subgroup and trim-fill layouts.

## Scope and verification
- The relevant production algorithms and option handling were already present at the supplied base and matched the two requested print references. The work therefore strengthens regression coverage instead of duplicating already-correct implementation logic.
- Static source review completed. TypeScript typecheck and Vitest were not run in this connector session; the updated test file must be run in the repository's external check environment.
