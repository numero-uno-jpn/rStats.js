# Block R3: M1 to M3 of review 8 (r25/mixed) and the message of the unbounded criterion

- M1 confirmed and fixed (src/models/mixedGlobal.ts, searchPoints, directionsOf). One rule in the place of the lists of sizes, the grid for two and three terms and isSmall:
  sizes 0 and 1/4 to 4096 by 4 along rays; the rays are each term's directions with the other terms as at the minimum known, and each term beside all the others at two sizes;
  a descent from every point lower than its neighbours in size (4 at most for more than 200 rows and several grouping factors, as before).
  - The five sets of the report: 124.28870, 183.44890, 156.29716 (and seeds 2186 and 2380 of k2.mjs through the random comparison), the dense minima.
  - bench.mjs, 8844 sets of 8 formulas, most with an outlier, against 80 to 160 random descents (truth.mjs): above the minimum in 107 before (up to 278), 6 now (up to 4.8).
    4201 sets with seeds not used while choosing the rule: 64 before (up to 110), 3 now (up to 5.0); the same 3 were wrong before.
  - Tried: the lines of the groups' residuals as they are, 4 of them: 8 left, 4 of which were right before (one by 18). Less the median of the groups and all valleys followed: 6, three of them right before, by 0.55, 0.03 and 0.01.
    Lines through every row's point, 13 even directions for three columns, starts moved off 0, a finer factor of 2: nothing or worse. Two terms at a time beside a known third: missed (256, 256, 16), hence one against all the others.
  - dense.mjs (independent dense likelihood, own search; REML and ML, weights): 980 sets, none above, 7 errors, all where the criterion falls without end; rows reversed, x times 1000 and x + 500: none differs by 1e-4.
- M2 confirmed and fixed (src/models/mixedProfile.ts, withoutOne; src/models/mixedStructure.ts, withoutEffect). At a standard deviation of 0 the point is the fit of the model without the effect, no longer a search at 1e-6 of its scale,
  where the minimum is a valley too narrow to find; for a small standard deviation that fit is a start. The same value is the ceiling of a correlation's profile.
  - prof0.mjs, profiles at 0 to 1/5 of the scale, 374: jumps of up to 45 between 0 and 1e-3 in half of those of 2 and 3 columns before the start was added; now one of 0.06.
  - n1 of the report: .sig01 and .sig02 from 0, .sig05 [-1, 1], in 1.1 s (12.6 s before). cz.mjs: 83 sets of 3 columns and 60 of 2, no limit wrong (3 of 46 before).
  - h.mjs, h3.mjs (limits put into independent refits with the parameter fixed): 40 and 10 sets; none off but seed 109 (x + 2000, 3 columns), where the independent search misses: the limits are those at x + 0.
  - ccmp.mjs: 68 sets, all limits as before to 2e-4 relative, 46 s in the place of 65 s.
- M3 confirmed and fixed (src/models/mixedProfile.ts, heldCoordinates). The second coordinate beside a covariate far from 0 was the slope's own part, of which a change of 5e-4 is one of 1 in the effect at the middle of the covariate:
  4500 evaluations per point, the limit of the minimiser. Both coordinates are now the effect at the middle: 14. 35.6 s -> 1.1 s, the limits 1033.8297 and 0.5171167 as before.
  - gcmp.mjs: 8 sets of 5 origins 86 s -> 12 s and 25 sets at x + 0 25 s -> 25 s, all limits as before to 1e-5. ginv.mjs: 14 sets at x, x + 300 and 10 (x + 45000): the same limits, longest 1.7, 1.9 and 2.6 s.
- Message: the ML error of a criterion without a minimum names REML where lmer fits it (tried in the place of the error, only there).

## Seconds of lmer (time.mjs, median ms, before / now, two runs): 180 rows (x | g) 5.8 / 6.1; 2000 rows (x | g) 46 / 39; (x || g) 2000 rows 63 / 55; 3 columns, 1200 rows 60 / 65; (1 | g) + (1 | h) 2000 rows 131 / 136; (x | g) + (1 | h) 1200 rows 154 / 168, 60 rows 10.3 / 13.3.

## Left
- 3 columns and an outlier: about 5 in 3200 sets still end above the minimum (up to 5). It is a search, no proof.
- confintLmer, correlations of a 3-column term with x + 2000: 3 to 10 s each, as before.
- Satterthwaite df with a far outlier in x (M4): older, not touched.
- The scripts import bundles of build.sh by relative paths; lib.mjs is the reviewer's, with the paths of that session.
