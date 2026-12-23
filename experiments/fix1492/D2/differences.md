# Block D2: differences from R

## survfit, robust variance, ctype 2 with stype 1 (changes entry D0633)
R 4.6.2 (survival) reports std.err on the survival scale (0.10942, the same as ctype 1) with logse TRUE and makes
log-scale limits treating it as the se of log S (experiments/fix1492/C2/03-ctype.txt: lower[2] 0.46960 against 0.39427 of
ctype 1, the same curve). rStats.js up to 1.49.1 did the same and multiplied stdErr by S once more (0.0965 where the
infinitesimal jackknife of S is 0.1094). ctype does not change a stype 1 curve: stdErr is the jackknife's for every
stype and ctype, and the limits are those of ctype 1. Test by the numeric derivative in the weights:
test/fix1492-surv2-survfit.test.ts. D0633 must be changed: its statement that stype 1 takes the log-scale interval from
the unscaled KM influence, and the public stdErr, no longer hold.

## btm with random player effects: contests without an outcome
BTm stops on a missing outcome with random effects (fuzz1351-regression-btm case BTm#61); rStats.js leaves out the
contests without an outcome or without a win on either side, as its fit without random effects does.

## rq rank intervals at data near 1e+-300
R stops (fuzz1351-regression-rq summary.rq#488, #489); rStats.js returns the intervals of the data in other units.

## coxphResiduals, weighted deviance residuals
residuals(fit, "deviance", weighted = TRUE) of R 4.6.2 puts w m in place of the martingale residual m in the deviance
formula: the same as sqrt(w) d for a censored row, another number for an event, and NaN with a warning where w m > 1
(01-dev.txt). rStats.js gives sqrt(w) d for every row (squares add up to the weighted deviance).
