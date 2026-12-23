# Block J1: departures from R (new or changed)

- E4 (ordinal grids, `offset`): emmeans 2.0 adds `offset` to theta - x beta in mode linear.predictor after removing the model's offset: clm(o ~ A + offset(off)) with offset = 2 gives 2.34 for lo|mid, a1, while at = list(off = 2) gives -1.66 (01-ordinal-offset.R/.txt); its latent mode stops with an error. rStats.js puts `offset` in the place of o in eta = theta - x beta - o (the two agree with at). D1549's probability modes unchanged.
- E5: tukey over joined sets is changed to sidak with R's note (02-family-by-null). R changes it also where `by` is overridden but every family is still within one set (one `by` group, by = NULL); rStats.js keeps tukey there. Without a note R writes for by = "contrast"; rStats.js writes the note.
- E6/E7: errors where R/earlier releases ignored options.
- L2 (drop1, step, stepAIC without an intercept): R takes the term's columns out of the fit's matrix: y ~ h + g - 1, h: RSS 64.393, F 4.595 (03-lm-zero-intercept). rStats.js compares with the formula without the term (RSS 25.953, F 0.1223, 1 df), when that space is inside the fit's and differs. drop1 of a term that others contain is unchanged. Anova type II is unchanged (car's values, which depend on the order of the terms: h 2 df, F 4.595 first, 1 df, F 0.1223 last).
- L5 (anova of lm): R gives F for models with other offsets (F 92578); rStats.js NaN unless the offsets' difference lies in the larger model (extends D0291).
- L13: R gives NA with a warning for factor < ; rStats.js an error.
