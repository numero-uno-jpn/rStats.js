- D0543 (lmer/glmer not a global optimiser): now several starts; rewrite to say which (lmer: rescaled columns theta of
  the data and 8, boundary 32 and terms exchanged; glmer: theta' 1, 1/2, 2, and on the boundary 1, 1/16, exchanged).
- lmer: a further start ending on a plateau (|theta'| > 100, sigma -> 0) is not taken, although its criterion is lower
  than the reported local minimum (6 rows, y ~ A + (1|S) + (1|I), ML: 7.52 against 8.02 = lme4's).
- simulate of a weighted glmer (Gamma, gaussian): the dispersion of row i is sigma^2 / w_i (as D1568 for lmer). R's
  behaviour for these was not checked.
- moderatedMediation method monteCarlo: errors for non-linear models and for terms outside its formulas.
- simSlopes, weighted fit: the SD of the moderator uses weights normalised to mean 1 (interactions divides by
  sum(w) - 1 of the weights as given, 02 and 01); the centre of the covariates is the weighted mean, interactions'
  value differs in the 4th digit (4.308514 for 4.308350) for a reason not found.
- trimWeights with a count and missing weights: WeightIt's values (01).
