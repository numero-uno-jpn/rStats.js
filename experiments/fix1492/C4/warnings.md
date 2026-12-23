New errors: "Confidence limit out of range" (forecast functions); "predictHoltWinters: 'level' must be between 0 and 1";
"'arg' should be one of ..." (option strings); "rwf: 'lag' (the frequency of snaive) must be a whole number";
"stl|decompose|hw: 'frequency' must be a whole number"; "adfTest: the series is too short for k lags" (more cases);
"whiteTest: 'qstar' must be an integer between 1 and q - 1"; "accuracy: observed and fitted values (or forecasts) must
have the same length"; "cvLm: y must have one value per row of x"; "supsmu: x and y must have the same length";
"supsmu: at least one weight must be positive"; "length of 'init' must equal length of 'filter'"; "tslm: season k was
never observed, so it has no forecast"; "'frequency' must be 12 (monthly) or 4 (quarterly)"; "'newxreg' must have a
value for each of the n.ahead horizons"; "holtWinters: 'sStart' must have one value per position in the period";
"iqrMult must not be negative"; "the sample has fewer different values than n classes: increase sampProp";
"scale estimate is zero for input data; ..." (classIntervals dpih); "ldaPredict: newdata has no column ...", "... equal
lengths"; "y must have at least one positive weight" (ckmeans); "naiveBayesPredict: the rows|columns of newdata must
have ... length(s)".
New warning: "var has infinite values, omitted in finding classes" (classIntervals).
naiveBayesPredict: the type-mismatch warning now also for a predictor missing from a matrix.
