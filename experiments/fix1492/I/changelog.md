# 1.49.2, block I

- Every function whose numeric arguments are read by the generated lines: a typed array (Float64Array, Int32Array, ...) in the place of a numeric array, or as a row of a matrix, was NaN, another result or a cryptic error in places (cusum, ewma, qcc: NaN; kappamFleiss, icc: -0.5 or NaN; specPgram, spectrum: typed rows read as one series; balTab, weightit, kalman*, glmnet, kmeans, mvfft, tableOneSmd, the pilot forms of the survival sample sizes, TukeyHSD/onewayTest with typed labels, bs/ns and other splines); now the result of plain arrays.
- dunif, punif, dbinom, plogis and the other vectorised functions: an Int32Array gave truncated (integer) results; now a Float64Array of the values.
- boxCox, invBoxCox, naInterp, tsclean, smoothEnds, add/subtract/multiply/divide with typed rows: a typed array gave a typed array; now a plain array, as declared.
- lm, glm and every formula function: an Int32Array column was "column 'x' must be an array"; now read as numbers.
- dist, isoMDS, cor, cov, prcomp: the points of cmdscale ({ rows, cols, values }) were a TypeError; now read as the matrix.
- dunnettTest, two-sided: min(1, 2 P(max T >= |t|)), too large (0.8387 for 0.7772; 1 for 0.928); now P(max |T| >= |t|).
- predictArima, predictAr (nAhead -1 or an object: empty result; 1.5: two values; predictAr(fit, 0) stays empty), predictHoltWinters, kalmanForecast (1.5: one value): now an error for anything but a whole number; forecast of an ar fit likewise.
- tTest, wilcoxTest, varTest, ansariTest, moodTest, ksTest: an array of groups or labels in the place of a sample gave NaN, another p-value or a cryptic error; now an error naming the form. bartlettTest(x, g): "at least 2 observations in each group", now says the form. pairwiseTTest, jonckheereTest without g, friedmanTest, quadeTest with a vector: cryptic TypeError, now a clear one.
- TukeyHSD, tukeyTest, dunnettTest, scheffeTest and the other functions on (x, g) given a fitted model: "map is not a function"; now says to give (x, g).
- metareg: a moderator vector was "mods[i].some is not a function"; now accepted, as by rma.
