// The slack with which the exact tests take outcomes as "no more likely than the observed one". Written for rStats.js.

/**
 * The relative slack of the comparison of two probabilities in a two-sided exact p-value: only for rounding, so that
 * outcomes exactly as likely as the observed one count. Values that are equal by whole-number arithmetic or by symmetry
 * differ by up to 2.3e-13 (2 x 2 tables with column totals up to 3e5), 1.1e-13 (2 x 2 x K), 5.2e-16 (binomial) and 5e-13
 * (Poisson, the rounding of the mean included): experiments/exact-ties-1521. R's slack is 1e-7, which also takes in outcomes that are more likely: the
 * p-value of [[82, 83], [177, 260]] was 0.0525 for 0.0430 (1.52.1, claude-code-work #260)
 */
export const TIE_SLACK = 1e-11;
