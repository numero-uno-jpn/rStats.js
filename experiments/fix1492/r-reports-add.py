# Adds the faults of R and its packages found for 1.49.2 to differences/reports.json as candidates (run once, 2026-12-23)
import json,os,sys
E='experiments/fix1492/'
A,B,C='A','B','C'  # A: clear error, B: a rounding or units weakness (may be seen as design), C: to be checked further first
S='R (stats)'
rows=[
(A,S,'glm, lm, qr (rank with several nearly equal columns)','an exactly dependent column can be kept: 32 of 100 random data sets with a date beside year, month and day have full rank and coefficients near 1e13',['J7/j7.R','J7/j7.txt']),
(A,S,'mauchly.test','the third term of the p-value expansion has 3 times the number of measurements where the dimension tested belongs; the same hypothesis tested on the contrasts gives another p',['J10/05-mauchly-expansion.txt','CG9/01-reference-3p.txt','J10/02-coxme-glmnet.txt']),
(A,S,'prop.test (two groups with p given)','the continuity correction is used although it exceeds the difference: prop.test(c(5, 10), c(10, 20), p = c(.5, .5)) gives X-squared 0.15 where the help page asks for 0',['J5/01-htest6.R','J5/01-htest6.txt']),
(A,S,'factanal (promax, scores = "regression")','the scores leave out the correlations of the rotated factors: mean squared error against simulated factors 0.437, with them 0.198',['J8/02-factanal.R','J8/02-factanal.txt']),
(A,S,'predict.HoltWinters (multiplicative, prediction interval)','the first psi weight is not 1: the interval one step ahead is narrower than the one-step errors (AirPassengers half-width 19.75 for 21.79)',['J6/01-ts.R','J6/01-ts.txt']),
(A,S,'splinefun (method = "monoH.FC")','not monotone for the data 0, 13, 15, 15: 15.032 between the last points',['F2/r-diffs.R','F2/r-diffs.out']),
(A,S,'optim (method = "CG", value and par)','the value returned is not that of par when it stops early (par 0, value 3.24, f(par) 9). See also R024',['F2/r-diffs.R','F2/r-diffs.out']),
(A,S,'loess (weights, one.delta and two.delta)','with unequal weights the deltas are those of the unweighted residual operator, so s and the standard errors are off (1.0447 for 1.0549)',['J7/j7.R','J7/j7.txt']),
(A,S,'loess (family = "symmetric" with a gross outlier)','a point whose neighbours all have robustness weight 0 is fitted as 0, up to 0.29 from the clean fit',['J7/j7b.R','J7/j7b.txt']),
(B,S,'fligner.test, quade.test (ties)','ranks of computed deviations and ranges are split by rounding: 3.31562 for whole numbers, 3.50597 for the same data / 10; there is no digits.rank as in wilcox.test',['J5/01-htest6.R','J5/01-htest6.txt']),
(A,S,'quade.test (all values tied)','a table in which every block is tied gives p 9.9e-08 instead of no test',['B/01-ranks.R','B/01-ranks.out']),
(B,S,'quantile (types 1 to 3)','the fuzz is absolute: quantile(1:100, 0.07, type = 1) is 8 where 7/100 is 0.07',['r-reports-repro.R','r-reports-repro.txt']),
(B,S,'predict.lm, predict.glm (non-estimable predictions)','the check is absolute: no warning for a covariate near 1e-9, a warning for the same data in other units',['r-reports-repro.R','r-reports-repro.txt']),
(C,S,'psmirnov (missing z)','a missing value gives a number (0.2)',['J7/j7c.R','J7/j7c.txt']),
(A,'survival','summary.survfit (se(rmean) of a robust curve)','the standard error of the restricted mean is not robust: weights times 100 make it 10 times smaller (2.0778, 0.2078) while std.err of the curve is unchanged',['r-reports-repro.R','r-reports-repro.txt']),
(C,'survival','survfit (stype 1 with ctype 2, robust: std.err and logse)','std.err is on the survival scale while logse is TRUE',['D2/02-int2.R','D2/02-int2.txt']),
(A,'PMCMRplus','manyOneUTest (sign of the statistic), pageTest (continuity correction)','manyOneUTest: groups larger than the control get a negative z, so "greater" gives p 0.999; pageTest: the correction goes the same way for both directions (z 1.423 for L = 65 and -1.739 for its mirror image L = 55)',['B/01-ranks.R','B/01-ranks.out']),
(A,'PMCMRplus','dunnettTest (two-sided p)','p is twice the one-sided probability, not that of the largest |T|: 0.8387 for 0.7772 (multcomp)',['I/dunnett.R','I/dunnett.out']),
(A,'PMCMRplus','shirleyWilliamsTest (two-sided permutation test)','only the upward statistic is used: p 0.0705 for x and 0.7628 for -x',['J5/02-packages.R','J5/02-packages.txt']),
(A,'pROC','roc.test (method = "venkatraman") with ties','tied values are ranked in the order of the rows, so the test depends on that order; size at 5 % up to 35.5 % (paired) and 24.5 % (unpaired)',['J4/06-venkatraman-size.txt']),
(A,'TOSTER','smd intervals of Glass\'s delta (nct, goulet)','the interval can miss the estimate: 0.99925 with [0.3724, 0.5212]; coverage 74 % for 90 %',['J5/02-packages.R','J5/02-packages.txt','J5/03-glass-coverage.txt']),
(A,'mvtnorm','pmvt, pmvnorm (a singular correlation matrix rounded to 3 or 6 digits)','gives 0 where the probability is 0.94378',['J7/j7c.R','J7/j7c.txt']),
(A,'qcc','qcc (type "np", newdata of another size)','the calibration centre 6 is used for groups whose centre is 12: false violating runs',['J9/04-qcc-np.R','J9/04-qcc-np.txt']),
(A,'qcc','process.capability (Cpm interval)','the degrees of freedom lack a square: a 95 % interval covers 100 % at a distance of 2 sd from the target',['r-reports-repro.R','r-reports-repro.txt']),
(A,'tseries','terasvirta.test, white.test (type "F")','the residual degrees of freedom are n - lag - df instead of n - 2 lag - 1 - df',['J6/02-tools.R','J6/02-tools.txt']),
(A,'ca','mjca (lambda = "indicator" with supcol)','the coordinates of supplementary categories are multiplied by the singular value once too often: a supplementary twin of an active category is elsewhere',['J6/03-mv.R','J6/03-mv.txt']),
(A,'e1071','predict.naiveBayes (densities that underflow)','an underflowing density is replaced by 0.001, more than the density in nearer classes: the class farther away is predicted',['J6/03-mv.R','J6/03-mv.txt']),
(B,'Ckmeans.1d.dp','Ckmeans.1d.dp (weights of 0 and the choice of k)','values of weight 0 count in the choice: 5 clusters where the data without them give 1',['J6/05-more.R','J6/05-more.txt']),
(B,'classInt','classIntervals (style "fixed")','fixedBreaks are thrown away when the default number of classes reaches the number of distinct values',['J6/03-mv.R','J6/03-mv.txt']),
(A,'ordinal','clm (scale covariate far from 0)','stops at log-likelihood -320.875 where the maximum is -318.613 (z + 2000)',['J4/05-ordinal2.R','J4/05-ordinal2.txt']),
(B,'ordinal','clm (nominal covariate) and clmm (random slope), origin of a covariate','the thresholds are judged at the value 0 only ("fit is invalid" for z - 50); clmm fails to converge at t + 200',['J4/05-ordinal2.R','J4/05-ordinal2.txt']),
(B,'lme4','isSingular (units of a random slope)','theta is compared with 1e-4 in the units of the data: TRUE for x in a unit 1e5 times larger, FALSE for the same fit',['J3/04-singular-units2.R','J3/04-singular-units2.txt']),
(B,'lme4','glmer (rows of weight 0)','sigma, BIC and nobs count them: sigma 0.30926, without the rows 0.34757',['J3/02-glmer-weight0-gamma.R','J3/02-glmer-weight0-gamma.txt']),
(A,'lmerTest','anova, contest (joint F of coefficients in very different units)','a degree of freedom is lost: NumDF 1 for units of 1 and 50000, 2 (F 54.497) when rescaled',['J3/03-lmertest.R','J3/03-lmertest.txt']),
(A,'geepack','anova.geeglm (std.err "jack", "j1s", "fij")','anova(fit) uses the san.se covariance, anova(a, b) the fit\'s own: two answers for one test',['J4/02-rlm-gee-glm.R','J4/02-rlm-gee-glm.txt']),
(B,'MASS','rlm (wt.method = "inv", weights of 0)','residuals of rows of weight 0 enter the scale as 0: s 0.2116 for 0.4116',['J4/02-rlm-gee-glm.R','J4/03-rlm-weight0.R','J4/03-rlm-weight0.txt']),
(B,'metafor','rma (ML, REML with two maxima)','the maximum next to the start is returned: tau2 0 with log-likelihood -4.459 where 0.0593 has -1.131',['J10/03-metafor.R','J10/03-metafor.txt']),
(C,'metafor','rma (intercept = FALSE, equal estimates); predict (dropped moderators)','QE 0 with p 1 where the residual sum is 1.6667; a row of newmods with values for all moderators is taken as the model\'s columns',['J10/03-metafor.R','J10/03-metafor.txt']),
(C,'interactions','sim_slopes (weighted fit)','the sd of the moderator divides by sum(w) - 1 of the weights as given, so it depends on their scale',['C3/02-simslopes-weighted.R','C3/02-simslopes-weighted.txt']),
(B,'mcr','mcreg (Passing-Bablok, decimals)','slopes are compared exactly, so the slope and its interval change with the unit',['J8/01-mcr.R','J8/01-mcr.txt']),
(B,'readxl','read_excel (escapes in formula text, quotes in a sheet name of range)','"a_x000D_b" is left in the text of a formula; the range "\'John\'\'s\'!A1:A3" is an error',['J9/02-readxl.R','J9/02-readxl.txt','J9/03-readxl.R','J9/03-readxl.txt']),
(A,'pwr','pwr.r.test (one-sided, sig.level above 0.5)','power 0.1016 at r = 0 (n 20) with sig.level 0.9, where it must be the level',['r-reports-repro.R','r-reports-repro.txt']),
]
GH={'pROC':None}
to={'TOSTER':'github','lme4':'github','lmerTest':'github','metafor':'github','readxl':'github','survival':'github','classInt':'github','interactions':'github'}
p='differences/reports.json'; L=json.load(open(p,encoding='utf-8')); n=max(int(x['id'][1:]) for x in L); assert n==85
word={A:'A: clear error',B:'B: weakness of rounding or units; may be seen as design',C:'C: check further before writing'}
for g,pkg,comp,text,ev in rows:
    ev=[E+e for e in ev]
    for e in ev: assert os.path.exists(e),e
    n+=1
    L.append({"id":f"R{n:03d}","title":f"{comp}: {text.split(':')[0]}","package":pkg,"component":comp,"channel":"r-bugzilla" if pkg==S else to.get(pkg,'email'),"url":None,"status":"candidate","reporter":"user",
    "dates":{"found":"2026-12-23","drafted":None,"sent":None,"lastChecked":None,"resolved":None},"drafts":[],"reproductions":ev,"entries":[],"summary":text+'.',"response":"","fixedIn":None,"followUp":[],
    "notes":f"Priority {word[g]}. Found by the reviews for 1.49.2 (experiments/review3, experiments/fix1492). "+("No R output of its own yet: write the reproduction first. " if not ev else "")+"To do: a minimal reproduction on R 4.6.2 and R-devel, the outside reader's check for duplicates and design, the text; the user sends it. Link the entries of differences/ when they are written."})
open(p,'w',encoding='utf-8').write(json.dumps(L,ensure_ascii=False,indent=2)+'\n'); print(n-85,{g:sum(r[0]==g for r in rows) for g in 'ABC'})
