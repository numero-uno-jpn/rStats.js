# feat135-emmfix-3.R: emmfix experiment 3. (1) The order of joint_tests' rows for a model with nesting from the data
# (city in state in country, with a crossed factor and a covariate: emmeans124's h3, whose joint test was not recorded
# there) and with a nested covariate and a factor (y ~ A + B + A:x, by = "B"). (2) The (confounded) df2 of an lmer fit
# with three empty cells (ubds, R's example, with a random intercept): several non-estimable directions, the est.fcns
# of the joint test of all the consecutive contrasts and of each term.
library(jsonlite)
library(emmeans)
library(lme4)
out <- list(R = R.version.string, arch = R.version$arch, emmeans = as.character(packageVersion("emmeans")))
num <- function(v) I(sprintf("%.17g", as.vector(v)))
mat <- function(m) { m <- as.matrix(m); list(nrow = nrow(m), ncol = ncol(m), byrow = num(t(m)), colnames = I(as.character(colnames(m)))) }
run <- function(expr) {
  warns <- character()
  msgs <- character()
  val <- withCallingHandlers(tryCatch(expr, error = function(e) list(error = conditionMessage(e))),
                             warning = function(w) { warns <<- c(warns, conditionMessage(w)); invokeRestart("muffleWarning") },
                             message = function(m) { msgs <<- c(msgs, conditionMessage(m)); invokeRestart("muffleMessage") })
  if (is.list(val) && !is.null(val$error)) return(list(error = val$error, warnings = warns, messages = msgs))
  list(value = val, warnings = warns, messages = msgs)
}
dfnum <- function(df) lapply(df, function(col) if (is.numeric(col)) num(col) else I(as.character(col)))
country <- factor(rep(c("C1", "C2"), c(12, 12)))
state <- factor(rep(c("S1", "S2", "S3", "S4"), each = 6))
city <- factor(rep(c("t1", "t2", "t3", "t4", "t5", "t6", "t7", "t8"), each = 3))
trt <- factor(rep(c("x", "y", "x", "y", "x", "y"), 4))
x <- c(1.2, 0.4, 2.2, 1.9, 0.8, 1.5, 2.7, 1.1, 0.3, 2.0, 1.6, 0.9, 1.4, 2.5, 0.7, 1.8, 1.0, 2.3, 0.5, 1.7, 2.1, 1.3, 0.6, 2.4)
yy <- c(5.1, 6.3, 6.9, 7.4, 6.2, 7.0, 8.8, 7.3, 6.1, 8.7, 8.9, 8.0, 9.5, 11.2, 8.6, 10.4, 9.1, 10.9, 7.7, 8.1, 9.9, 8.4, 7.2, 10.1)
d3 <- data.frame(country, state, city, trt, x, yy)
out$h3_joint <- run(dfnum(as.data.frame(joint_tests(lm(yy ~ country + state + city + trt + x, data = d3)))))
out$h3_joint2 <- run(dfnum(as.data.frame(joint_tests(lm(yy ~ trt + x + country + state + city, data = d3)))))
set.seed(4)
d4 <- data.frame(y = round(rnorm(18, 10), 3), x = round(runif(18, 0, 4), 3), A = rep(c("a1", "a2", "a3"), 6),
  B = rep(c("b1", "b2"), each = 9), stringsAsFactors = FALSE)
out$abax_byB <- run(dfnum(as.data.frame(joint_tests(lm(y ~ A + B + A:x, data = d4), by = "B"))))
out$abax <- run(dfnum(as.data.frame(joint_tests(lm(y ~ A + B + A:x, data = d4)))))
ube <- new.env()
data("ubds", package = "emmeans", envir = ube)
ub <- ube[["ubds"]]
low3 <- unlist(attr(ub, "cells")[1:3])
ub$S <- factor(rep(c("s1", "s2", "s3", "s4", "s5"), 20))
ub$ys <- ub$y + 2 * c(0.8, -0.5, 1.1, -0.9, 0.3)[as.integer(ub$S)]
u <- ub[-low3, ]
out$ub_data <- list(ys = num(u$ys), A = I(as.character(u$A)), B = I(as.character(u$B)), C = I(as.character(u$C)), S = I(as.character(u$S)))
m <- lmer(ys ~ A * B * C + (1 | S), data = u)
out$ub_theta <- num(getME(m, "theta"))
out$ub_joint <- run({ j <- joint_tests(m); list(table = dfnum(as.data.frame(j)), est = lapply(attr(j, "est.fcns"), mat)) })
out$ub_consec <- run({ t <- test(contrast(ref_grid(m), "consec"), joint = TRUE); list(table = dfnum(as.data.frame(t)), est = lapply(attr(t, "est.fcns"), mat)) })
cat(toJSON(out, auto_unbox = TRUE, digits = NA, pretty = TRUE))
