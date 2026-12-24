# Block I: new error texts

- predictArima, predictAr, predictHoltWinters, kalmanForecast (checkSteps): "'nAhead' must be a whole number of at least 1, not 1.5" (kalmanForecast, predictAr: at least 0; "not a object/string/null").
- tTest, wilcoxTest: "'x' must be an array of numbers: tTest(x) or tTest(x, y) take samples, or tTest("y ~ g", data)" (the same with 'y').
- varTest, ansariTest, moodTest: "'x' must be an array of numbers: varTest(x, y) takes two samples, or varTest("y ~ g", data)".
- ksTest: "'x' must be an array of numbers: give a numeric sample or a distribution function: ksTest(x, y), or ksTest("y ~ g", data)".
- bartlettTest: "bartlettTest takes the groups as an array of samples, bartlettTest([a, b, ...]), or a formula and data, bartlettTest("y ~ g", data); not values with their group labels".
- pairwiseTTest, jonckheereTest: "'g' is required, one group label per value: pairwiseTTest(x, g)"; "'x' must be an array of numbers: ... takes the values and their group labels".
- friedmanTest, quadeTest: "'y' must be a matrix, one row per block and one column per group: friedmanTest(y), or friedmanTest("y ~ g | b", data)".
- functions on (x, g) through labelledGroups: "give the values and their group labels, (x, g), or an array of groups, ([a, b, ...]); a fitted model (aov, lm) is not taken: give the response and the factor of its data".
