# 1.35.0 mcrfix: mcr's analytical intervals of PBequi and TS, from Dufey (2020), the outside reader's account and R's output

Clean room with the reader and the implementer separated: an outside reader (ChatGPT) read Dufey (2020) and mcr 1.3.3.1's
source and described the steps in words and formulas (`experiments/papers135-chatgpt-answer.md`, item 1; it left open the
order statistics of the median's SE, x0, the making of ρ and the finite differences). The implementer (Claude, this log)
read no R or package code and opened no URL of the answer. Read: the answer, mcr's help pages
(experiments/feat135-diag2-help2.txt), the output of `mcreg` (`@para`, `@xmean`) and the paper itself: Dufey F (2020),
Derivation of Passing-Bablok regression from Kendall's tau, Int J Biostat 16(2):20190157, doi 10.1515/ijb-2019-0157,
open access under CC BY 4.0 (the copy of the Deutsche Nationalbibliothek, found by one web search on 2026-12-03; read as
text, sections 3 and 4: equations 9-13 and the regularised differences after equation 13). The answer's steps were used
as candidates only; each one was taken once R's output agreed with it. R 4.6.2 in `rstats-oracle-amd64:4.6.2` with
`--network none --memory 1200m`. The comparisons were made in JavaScript from the saved JSON (temporary scripts in the
job's directory, not kept).

Notation: n points, N = n(n − 1)/2, m̂ and b̂ mcr's estimates, U = y + m̂x and V = y − m̂x (PBequi) or U = x and V = y − m̂x
(TS), a_ij = sign(U_j − U_i) sign(V_j − V_i), t_i = Σ_j a_ij, q = qt(0.975, n − 2), z₀ = 1.4.

## 2026-12-03

1. **The paper** (sections 3, 4). Slope: σ_m ≈ [τ⁻¹(z σ_τ) − τ⁻¹(−z σ_τ)]/(2z) (McKean-Schrader regularised difference,
   eq. 9); Var τ by Daniels-Kendall / Cliff-Charlin (eq. 11) or the simple 2(2n + 5)/(9n(n − 1)) (eq. 10). Intercept:
   ζ(b, m) = Σ sign(y_i − m x_i − b); σ_b ≈ [F⁻¹(½ + zσ_F) − F⁻¹(½ − zσ_F)]/(2z); x0 = −∂b/∂m ≈ −[b(m + zσ_m) −
   b(m − zσ_m)]/(2zσ_m); cov(ζ, τ) = Σ_{i<j}(sign y″_i + sign y″_j) τ_ij, also written with the Kendall correlations of
   the points with positive and with negative residuals; Var(B_c) = σ_b²(1 − cor²) + σ_m²(x_c − x_c^min)² with
   x_c^min = x0 − (σ_b/σ_m) cor(ζ, τ). The intercept is B_c at x_c = 0.

2. `feat135-mcrfix1.R` (`.json`): 4 designed and 10 random data sets (n 6 to 50, two decimals; one with y × 1000), PBequi
   and TS, alpha 0.05, 0.1, 0.01, 0.3, methodlarge TRUE (and FALSE at 0.05). Findings:
   - The half widths are q_α SE for both coefficients (q_α = qt(1 − α/2, n − 2)), but **the SEs do not depend on alpha**:
     mcr's SE comes from a fixed level (0.05) and only the final interval uses alpha.
   - **The slope's SE is (s_(kU) − s_(kL))/(2q)** with s the sorted slopes (TS: dy/dx without the pairs tied in x;
     PBequi: |dy/dx| with a vertical pair as Inf), kL = round((M − C)/2), kU = round((M + C)/2), M the number of slopes,
     C = q σ_τ N and σ_τ² = max(1e-5, (4 Σ t_i² − 2n(n − 1))/(n(n − 1)(n − 2)(n − 3))) at m̂ (Cliff-Charlin at τ = 0; the
     answer's form): all 26 fits at alpha 0.05 except one matched to 1e-15 (positions 9/36, 10/35, ..., 482/743). The
     floor 1e-5 shows in r6 (negative estimate, positions 7/8). The simple variance (eq. 10) and normal quantiles do not
     give the positions.
   - **mcr's quasilinear TS is wrong for r20big** (y × 1000): slope 1147.116 = tan of the mean angle of the 94th and 95th
     slopes instead of the 95th and 96th; methodlarge = FALSE (and rStats.js) give 1158.043, the median. A new finding
     (r-bug candidate; one data set, not probed further).
   - methodlarge = FALSE: SEs differ by up to 10% and are not differences of order statistics (interpolated); not pursued
     (rStats.js follows mcr's default).
   - x0 candidates −[b(m̂ ± h)]/(2h) with h the half width or with the slope's limits: not @xmean.

3. `feat135-mcrfix2.R` (`.json`): x shifted by c ∈ {−16, −8, 0, 8, 16, 64} on dyadic data (n 10, 13, 20, 31). @xmean
   moves by exactly c, and **SE(b)² = A + σ_m²(xw + c)² with xw = @xmean** (the quadratic's c² coefficient is σ_m² and its
   centre @xmean, to 1e-6 and the 64 shift predicted to 1e-8). So @xmean is the answer's x_w (the paper's x_c^min), and
   SE(b)² = σ_b²(1 − ρ²) + σ_m² x_w² (A can be negative: s10 PBequi, A = −23.9, i.e. |ρ| > 1 is not clipped).

4. Separating σ_b, x0 and ρ (JavaScript on 2-3): with σ_b = (r_(jU) − r_(jL))/(2z₀), jL/U = round((n + 1)/2 ∓ z₀√n/2), r
   the sorted residuals y − m̂x − b̂, and **x0 = −[b(m̂ + z₀σ_m) − b(m̂ − z₀σ_m)]/(2z₀σ_m)** with b(m) = median(y − m x),
   the implied ρ = (x0 − x_w)σ_m/σ_b satisfies σ_b²(1 − ρ²) = A to 1e-13 in every case but r6 (degenerate): both
   candidates are right. ρ = cov/(√n σ_τ) with cov = Σ_{i<j}(s_i + s_j) a_ij/N (s_i the residual's sign) matched where
   M is even (no pair at m̂), e.g. r8, r9, r12, r20, neg TS, s13, s20 PBequi. PBequi with a negative slope needs −ρ (mcr
   works on −x there: x_w = x0 + (σ_b/σ_m)ρ).

5. The cases with M odd (one pair has slope exactly m̂, so its V values tie): tried in turn (a) that pair's a = −1, 0,
   +1 in cov and in σ_τ, (b) Cliff-Charlin with −2Σa² or the τ² term, (c) Kendall's τ_b in each residual group,
   (d) the zero residuals. **Matched: cov = 2[C(n₊,2) τ_b₊ − C(n₋,2) τ_b₋]/N with τ_b the Kendall correlation (tie
   corrected) of (U, V) among the points with positive (negative) residuals, ties judged exactly (the pair at m̂ is a
   tie in V; a pair tied in x a tie in U for TS); σ_τ for ρ with that pair's a = 0 and the term −2n(n − 1); residuals tied
   with the median residual have sign 0.** This matched d10, d11 (both), r7, r15 PBequi, r30, r50, s31 PBequi, r6 and s10
   PBequi (floor 1e-5) and all even cases. Not: decimal data whose exact ties R sees only partly (r15 TS: of two points at
   the median one is classed negative by R, d11 TS has both at 0; `ties` with three points on the line of slope 1 in
   decimals): rounding in mcr's arithmetic, not reproducible; the exact semantics is kept.

6. TS with pairs tied in x (s10, s20, s31 of 3): the slope's variance fits a = +1 for those pairs in s10 (positions 19/25
   need it; a = 0 gives the floor), a = 0 in s20 (61/128; +1 gives 60/129), either in s31. ρ fits +1 in s10, s20, s31.

7. `feat135-mcrfix3.R` (`.json`): designed dyadic data: one pair tied in x with dy > 0, with dy < 0, the same in another row
   order, two tied pairs, and the `ties` data in eighths. PBequi matches everywhere (vertical pairs a = +1 as |dy/dx| =
   Inf, three-way ties exact). TS with tied x: the slope fits +1 in all four (not sign(dy), not the row order), ρ fits
   a = 0 in the three one-pair cases and neither 0 nor +1 with two pairs, but +1 in ties8 and in s10-s31. No single rule;
   two designed experiments on this detail, left open. Decided (behaviour section, choice mcrfix 5): a = +1, mcr's
   behaviour in most of these cases (Kendall's 0 agrees less often and drives Var τ to the floor in s10).

8. Implementation (`equiAnalytic` in src/htest/mcreg.ts) checked on 1-3 (172 fits): all agree to 1e-12 except TS with
   tied x (s20, the xtie designs), the decimal `ties`, r15 TS and r20big TS (mcr's wrong estimate): 26 of 172.

9. mcreg2 (diag2's fixture) now compared for PBequi/TS: the analytical r20 case, the global SEs and @xmean of the
   bootstrap and nested cases agree to 1e-15. Two new rules came out: positions beyond the slopes are clamped to the
   first and the last (s8: round(−0.57) and 28.57 give 1 and 28; n = 3 has Var τ = +Inf and the extreme slopes), and
   the resamples' SEs (with repeated points) need a pair of repeated points as a vertical (+Inf) slope in
   PBequi's positions while the estimate leaves it out: then 95 (later 97) of 99 slope SEs agree, 46 intercept SEs;
   TS's resamples agree in few (no rule found among a = 0, ±1 and the tie flags for repeated pairs). Not pursued: the
   reported resample SEs are rStats.js's; the bootstrap-t without nesting (which uses them) stays refused.

10. `oracle/mcregequi.R` → `mcregEqui` (100 cases, amd64). First comparison: 41 differences, sorted out as
    - mcr's slope SE 0 with an interval of width 0 and intercept NaN (n = 4, 5, an exact line; 15 cases) and intercept
      NaN where Kendall's τ_b of a residual group is undefined (all its residuals tied: `int`; 3 cases): rStats.js
      gives SE NaN and the limits ±Inf with a warning (choice mcrfix 3). A group of fewer than 2 points adds 0 (mcr's
      finite values for n = 3 and slope1 show it).
    - an end at a vertical pair (`near`): mcr takes tan(π/2) = 1.6e16 as a slope (SE 1.8e12): undefined here.
    - ties in decimals (creat, r50 and its variants, n100 and n200 in eighths with many tied slopes, dup, minus1, tau0):
      rounding-dependent in mcr. Tried: exact equality, a relative tolerance 1e-14 to 1e-9, float signs of ΔU ΔV for the
      slope's variance (fixes dup's slope, breaks others: 30 vs 26 of the 172 experiment fits). Kept: a relative
      1e-12 where the estimate is one of the slopes (odd count; s7 PBequi/TS then agree), exact equality where it is a
      tan of a mean angle (tau0's slope: tan(atan(1)) = 1 − 2⁻⁵³ leaves the pairs of slope 1 untied in mcr).
    - TS with x ties (23 cases) and mcr's quasilinear TS with slopes in the thousands (r50 with x/64 and y × 64, as
      r20big): the estimates only (the latter against methodlarge = FALSE).
    Tagged in the oracle ("known"); the test compares the estimates there. Final: the other 59 cases agree to 1e-15
    (18 of them in the undefined form above).

11. Edge checks (test/mcreg135Edge.test.ts): units 2^±1000 (the analytical intervals are now the default for PBequi
    and TS, so the existing scale test covers them), y × 1e±200 (the intercept's SE first underflowed/overflowed in
    σ_b² + σ_m² x_w²: now formed with a common scale), confLevel (SEs unchanged), shifts of x (x_w + c, SE(b)²
    quadratic), y negated (PBequi: same SEs and x_w), the order of the pairs, too few points (warnings), n = 3, and
    the speed: n = 5793 takes about 2.3 s (the sort of 16.7M slopes dominates; two O(n²) passes for the SEs).
