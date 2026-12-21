# issue: none
# oracle-platform: amd64
# The R results of the analysis guide's fourteenth chapter, "Missing values and naAction"
# (docs/guide/14-missing-values.md and docs/ja/guide/14-missing-values.md, 1.43.0), for test/fixtures/guide14.json: the
# data (datasets' airquality) and every number the chapter shows, which test/guide14.test.ts compares with rStats.js.
library(jsonlite)
out <- list(R = R.version.string, arch = R.version$arch)
aq <- airquality
out$airquality <- aq
# 1. a statistic of a vector with missing values
out$meanNa <- mean(aq$Ozone)
out$meanRm <- mean(aq$Ozone, na.rm = TRUE)
out$nMissingOzone <- sum(is.na(aq$Ozone))
# 2. a test drops the missing values of its samples
tt <- t.test(aq$Ozone[aq$Month == 5], aq$Ozone[aq$Month == 8])
out$tTest <- list(statistic = unname(tt$statistic), df = unname(tt$parameter), p = tt$p.value,
  n = c(sum(!is.na(aq$Ozone[aq$Month == 5])), sum(!is.na(aq$Ozone[aq$Month == 8]))))
# 3. a missing group label: the observation is dropped
month <- aq$Month
month[c(1, 40, 80)] <- NA
kw <- kruskal.test(aq$Temp, month)
out$kruskal <- list(statistic = unname(kw$statistic), df = unname(kw$parameter), p = kw$p.value)
# 4. a model drops the incomplete rows; na.exclude pads the per-row outputs
fo <- lm(Ozone ~ Solar.R + Wind + Temp, data = aq)
out$coef <- unname(coef(fo))
out$names <- names(coef(fo))
out$omitted <- unname(as.integer(na.action(fo)))
out$nUsed <- nobs(fo)
out$lenResidOmit <- length(residuals(fo))
fe <- lm(Ozone ~ Solar.R + Wind + Temp, data = aq, na.action = na.exclude)
out$lenResidExclude <- length(residuals(fe))
out$residExclude <- unname(residuals(fe)[1:8])
out$rstandardExclude <- unname(rstandard(fe)[1:8])
out$predictExclude <- unname(predict(fe)[1:8])
out$coefExclude <- unname(coef(fe))
# 5. na.fail
out$failMessage <- tryCatch({ lm(Ozone ~ Solar.R + Wind + Temp, data = aq, na.action = na.fail); "no error" }, error = function(e) conditionMessage(e))
# 6. the formula form of a test
d6 <- aq[aq$Month %in% c(5, 8), ]
tf <- t.test(Ozone ~ Month, data = d6)
out$tFormula <- list(statistic = unname(tf$statistic), df = unname(tf$parameter), p = tf$p.value)
out$tFormulaFail <- tryCatch({ t.test(Ozone ~ Month, data = d6, na.action = na.fail); "no error" }, error = function(e) conditionMessage(e))
writeLines(toJSON(out, auto_unbox = TRUE, digits = I(17), null = "null", na = "string"), "/out/guide14.json")
