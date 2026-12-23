# Block Q3 (review4 round 2, robustord): log, in order of time

- Consumers: test/fix1492-q3-origins.shared.ts lists them, table.mjs runs them on a bundle. Before: 386 of 842 rows apart
  by more than 1e-6 (some by definition: those are left out now). After: 15 of 796 (1e-6 to 6e-6: the doubles of x^2 at
  45000, and the numerical Hessian of clmm).
- R1, O1 to O5: the covariance, profile and grids in the coordinates of the fit. The table found emmeans "latent" of a clm
  with a nominal interaction, 25 % off, which the review had not.
- O5, first version kept 1e8 + x as well: test check1351Fixes-p3b and ordinal125edge (R's outputs) contradict it, so a
  column that is itself constant to 1e-7 is dropped as in R, and silently (the fixtures of fuzz1351-regression-ordinal hold
  R's silence in 98 cases).
- R2, R3: first tried an infinitely small noise (pairs of positions, the second from the noise alone). Wrong for data
  with near ties of 1e-8 to 1e-10 (errors in d3.mjs). Now the noise is 1e-6 of the largest residual, the order of the
  events is that of the noisy data and the places are those of the data. Noise from multiples of irrational numbers had a
  pattern (0.29386, 1.5446 for the review's 20 rows: a value no random noise gives); a random sequence with a fixed seed.
- R2, R's rule: 01-rank-noise.R (the only experiment of this block). See differences.md.
- test/fix1492-p5-rank.test.ts (block P5) expects "the definition" for two limits: 2.969199 and 1.9696058. R gives
  2.97946616 and 2.2832832 for the data, and 2.979 and 2.667 in 300 of 300 noises. The new rule gives 2.97946616 and 2.6667.
  The two expected values are left as they are (rule of the block) and FAIL; to be decided.
- rank tolerances: absolute ones made x and 1000 x differ (up to 0.19). Response and columns now always in units of a
  power of two.
- N1: not a fault. For the review's 6 rows the minimum with a held at 7.27679 is at b = 6.71 (SS 17.87), below the review's
  5.18 (18.47): the review's scan ended at b = 6. Starts up to 32 standard errors away find such aliases without end, and
  moved the limit of another data set to 11.66. Documented in nlsConfint; the limit of the fitted branch is kept.
- N2: the step cut off at the bounds need not lead downhill. Then: the minimum of the linearised model within the bounds, its
  diagonal raised until the sum of squares falls. port3.mjs: 248 stops in 9300 problems before, 0 after. Every second step
  is Newton's from iteration 40 (all of them lost two problems that had converged). Left: 3 of 29 000, where b runs away.
- N3: not a fault. The point is a local minimum: SS 473508436, 473507694, 473508124 at b = 0.4481, 0.4483, 0.4485, 0.002
  wide on one side, which the review's grid of 1500 steps passed over (n2.mjs).
- Bits: bits.mjs, ordinary data (clm in 5 kinds, polr, clmm, nls, port): all equal to before. Rank limits of untied data: 14529
  of 14763 equal, the others within 1e-9.
- The new tests on the source before this block (a99ab41b2): 65 of 128 fail (nls 3, origins 27, profile 30, rank 5); on the
  source now all pass. The 5 anova p values of last.mjs that still move with the origin (of 60, whole x of 0 to 10) are all
  data sets with several solutions at one of the tau: another vertex.
