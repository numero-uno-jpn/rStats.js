# C (ChatGPT c, the outside reader): the answers checked with R

## Section A (answer a147b8b3b on chatgpt/w148-c, copied to answer-a.md)

Clean-room check of the answer: no R, C or Fortran code, no quotation of the source, no internal names (only public
functions and help arguments); words and formulas. emmeans' latest is 2.0.6 on GitHub (2026-12-01, commit b141220a);
CRAN has 2.0.5 (2026-11-23).

- Image rstats-oracle-amd64:4.6.2-emm206 (emm206/Dockerfile: 4.6.2-w147b with only emmeans replaced by the GitHub
  commit b141220a, 2.0.6). The four experiments of 1.47.0 (w4/13, 13b, w3/38, w3/47) on it: the same output as 2.0.4,
  line for line (rerun/). None of the three is fixed.
- 01-verify-a.R (the answer's claims):
  - D1548 (a) confirmed: linear.predictor by A*B, the trend at b2 is the trend at b1 (the scale part cancels); the
    difference quotient is trend * exp(-zeta_b2) (zeta_b2 = -0.914; the answer's "multiplied by exp(S zeta)" has the
    sign the other way, as it said it might).
  - D1548 (b) confirmed: latent by A*B, the quotients at b1 and b2 are equal (one averaged scale design, 0.5) and are
    trend * exp(-zeta_b2 / 2).
  - D1548 (c) refuted: linear.predictor by A (averaged over B and cut) is not the plain mean of the full grid
    (0.5868 against 0.6492 for a1). It is the location's linear predictor at the averaged scale design:
    0.37155 * exp(-0.5 * zeta_b2) = 0.5868 (a1; the same for a2 and a3). So emmeans averages the rows of the grid's
    linear functions, the scale model's design included, and applies the scale once. This is the rule of the
    "unresolved" part of D1548 (the means themselves): rStats.js should average the same way (found.md, B5).
  - D1549 confirmed: ref_grid's offset is on the linear predictor before regrid (R1, R2: 6.42), emmeans' offset is
    added to the grid's predictions on their current scale (R4, R7: 4.40; with type "response" afterwards or in the
    call 6.42). emmeans(ref_grid(...), regrid = "response") ignores regrid (R3: link scale): regrid is ref_grid's.
- 02-help-offset.R: emmeans' help says the offset "adds an offset to the predictions, or overrides any offset in the
  model or its reference grid": no scale named. D1549's text ("the help page describes the offset as one added to the
  predictions on the link scale") overstated it; the answer is right.
- 03-repro-min.R: minimal reproductions on 2.0.6 (80 rows, clm(y ~ x, scale = ~ B); a constant covariate for D1554).
- The user's decision on D1549 (2026-12-21): rStats.js unchanged (the offset on the linear predictor before regrid);
  the entry reclassified r-bug → design-choice, its wording of the help corrected; emmeans asked for the help to name
  the scale (R083), not as a bug.
- Reports drafted (status draft, to https://github.com/rvlenth/emmeans/issues; the user sends them): R080 (D1548:
  latent and linear.predictor trends leave out the scale), R081 (D1548: mean.class trend, one row, x named as averaged
  over; the answer's advice to keep it apart from R080), R082 (D1554), R083 (D1549, the help). `report repro`
  recorded the transcripts on R 4.6.2 with emmeans 2.0.4; the same code on 2.0.6 (repro-R08*-2.0.6.txt) gives the same
  output (R082 with only the error messages printed: the same errors).
- ユーザーの決定 (2026-12-21): R080〜R083 は今は送らない。データベースの下書き (draft) にとどめ、後日ユーザーが改めて送る (各報告の notes に記録)。
