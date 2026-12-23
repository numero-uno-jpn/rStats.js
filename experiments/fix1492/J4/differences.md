# Block J4: departures from R (new or changed)

- Venkatraman's tests with ties (rocTest): pROC ranks tied values in the order of the rows, so E and p change with that order (review: E 376, 716 or 210, p 0.156, 0.0135 or 0.669 for one data set). rStats.js cuts between the distinct values only, with straight lines between them and one random draw per block. Same values and random stream as before without ties. Size at 5 % (06; 400 samples, so about 2 points either way; 40+40 and 60+20; 4, 6, 10 levels or one marker untied): 1.3 to 8.0 % paired, 3.3 to 6.3 % unpaired; with pROC's ranks and the controls first up to 35.5 % paired and 24.5 % unpaired. With 1500 samples the paired test is at 2.8 to 5.9 %, lowest with 4 levels. Power against a shift of 0.8: close to that of untied data. D1067 stands; D1523's example (case 16) is now one of these.
- rlm, wtMethod "inv", rows of weight 0: MASS counts their residuals as 0 (s 0.2116, SE 0.0340 for 0.4116 and 0.0541 without the rows; 02, 03); rStats.js leaves them out.
- geeAnova of jack, j1s and fij fits: geepack's anova(fit) uses the san.se covariance in every row (8.679, 9.934), its anova(a, b) the fit's own (12.596 jack, 12.012 fij; 02); rStats.js uses the fit's own in both.
- clm, numeric nominal covariate: R judges the thresholds at the value 0 only: z - 50 is "not all thresholds are increasing: fit is invalid" (-3) with the same fit as z (05). rStats.js needs a row out of order as well.
- clm, scale covariate far from 0: R stops at -320.875 for the maximum -318.613 (z + 2000; 05). rStats.js reaches it.
- clmm, random slope far from 0: R stops with "optimizer nlminb failed to converge" at t + 200 (05); rStats.js gives the fit of t (-279.748681).
- Coefficients of one name (polr, clm, clmm, multinom, betareg, rlm, rq): R keeps both under the name g2 (04); rStats.js, whose results are objects by name, calls the later one g2.1 and warns.
- rqSummary, rank intervals with ties (D0533): the endpoint is now that of the profile of the check loss, whichever optimal vertex the path meets; it can still differ from quantreg's (01).
- powerRocTest(curve, { partialAuc }): the power is that of the full AUC in both; rStats.js warns.
- ciSe, ciSp: R's default seq(0, 1, 0.1) contains 0.30000000000000004, 0.6000000000000001 and 0.7000000000000001; rStats.js uses 0.3, 0.6 and 0.7.
