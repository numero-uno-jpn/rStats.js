# formula122-edge.R: edge cases of the formula calls and the Surv() formulas (1.22.0, experiment 5). Each case
# records the value or the condition's message (errors and warnings).
# Axes: scales 1e300 / 1e-300 and a common value 1e15 in poly, scale, ns, bs; ties and few unique values; n = 1, 2,
# 3; zero variance; collinear bases; missing values in x (poly, scale, ns), in the response only (do the calls use
# the rows dropped for the response?), in an offset; df too small for bs and ns; knots outside the boundary; new
# data with a missing column; weights with poly; the dot with no column left and with every column used; offsets of
# log(0); Surv with all censored, one event, a stratum with one row, a cluster of one, status of other codes.
# Output: JSON on stdout, 17 significant digits. Run on x86_64 R (rstats-oracle-amd64:4.6.2).
library(jsonlite)
library(splines)
library(survival)
out <- list(R = R.version.string, arch = R.version$arch)
run <- function(expr) {
  warns <- character()
  val <- withCallingHandlers(tryCatch(expr, error = function(e) list(error = conditionMessage(e))),
                             warning = function(w) { warns <<- c(warns, conditionMessage(w)); invokeRestart("muffleWarning") })
  if (is.list(val) && !is.null(val$error)) return(list(error = val$error, warnings = warns))
  list(value = val, warnings = warns)
}
lmi <- function(f, d, nd = NULL) {
  r <- list(names = names(coef(f)), coef = unname(coef(f)), fitted = unname(fitted(f)), n = nobs(f))
  if (!is.null(nd)) r$pred <- unname(predict(f, newdata = nd))
  r
}
x <- c(4, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 22, 23, 24, 25)
y <- c(2, 4, 16, 10, 18, 17, 24, 34, 26, 20, 32, 40, 42, 36, 48, 66, 54, 70, 85)
nd <- data.frame(x = c(2, 13, 30))
e <- list()
# scales and a common value
for (s in c(1e300, 1e-300, 1)) {
  key <- paste0("scale_", format(s))
  d <- data.frame(x = x * s, y = y); ndd <- data.frame(x = nd$x * s)
  e[[paste0(key, "_poly")]] <- run(lmi(lm(y ~ poly(x, 2), d), d, ndd))
  e[[paste0(key, "_scale")]] <- run(lmi(lm(y ~ scale(x), d), d, ndd))
  e[[paste0(key, "_ns")]] <- run(lmi(lm(y ~ ns(x, df = 3), d), d, ndd))
  e[[paste0(key, "_bs")]] <- run(lmi(lm(y ~ bs(x, df = 4), d), d, ndd))
  e[[paste0(key, "_raw")]] <- run(lmi(lm(y ~ poly(x, 2, raw = TRUE), d), d, ndd))
}
dc <- data.frame(x = 1e15 + x, y = y); ndc <- data.frame(x = 1e15 + nd$x)
e$common_poly <- run(lmi(lm(y ~ poly(x, 2), dc), dc, ndc))
e$common_scale <- run(lmi(lm(y ~ scale(x), dc), dc, ndc))
e$common_ns <- run(lmi(lm(y ~ ns(x, df = 3), dc), dc, ndc))
# ties, few unique values, small n, zero variance
dt <- data.frame(x = c(1, 1, 1, 2, 2, 3, 3, 3), y = c(1, 2, 1.5, 3, 3.2, 5, 4.8, 5.1))
e$ties_poly2 <- run(lmi(lm(y ~ poly(x, 2), dt), dt))
e$ties_poly3 <- run(lmi(lm(y ~ poly(x, 3), dt), dt))
e$ties_bs <- run(lmi(lm(y ~ bs(x, df = 5), dt), dt))
e$ties_ns <- run(lmi(lm(y ~ ns(x, df = 3), dt), dt))
e$ns_df_small <- run(lmi(lm(y ~ ns(x, df = 0), data.frame(x = x, y = y)), NULL))
e$bs_df_small <- run(lmi(lm(y ~ bs(x, df = 2), data.frame(x = x, y = y)), NULL))
e$bs_knot_outside <- run(lmi(lm(y ~ bs(x, knots = c(10, 40)), data.frame(x = x, y = y)), NULL))
e$n2_poly1 <- run(lmi(lm(y ~ poly(x, 1), data.frame(x = c(1, 2), y = c(3, 5))), NULL))
e$n1_scale <- run(lmi(lm(y ~ scale(x), data.frame(x = 3, y = 1)), NULL))
e$const_scale <- run(lmi(lm(y ~ scale(x), data.frame(x = rep(2, 5), y = 1:5)), NULL))
e$const_poly <- run(lmi(lm(y ~ poly(x, 1), data.frame(x = rep(2, 5), y = 1:5)), NULL))
e$collinear <- run(lmi(lm(y ~ poly(x, 2) + x + I(x^2), data.frame(x = x, y = y)), NULL))
# missing values: in x (scale, ns ignore them; poly errors), and in the response only
dm <- data.frame(x = x, y = y); dm$x[3] <- NA
e$na_x_scale <- run(lmi(lm(y ~ scale(x), dm), dm, nd))
e$na_x_ns <- run(lmi(lm(y ~ ns(x, df = 3), dm), dm, nd))
dy <- data.frame(x = x, y = y); dy$y[c(1, 19)] <- NA
e$na_y_poly <- run(lmi(lm(y ~ poly(x, 2), dy), dy, nd))
e$na_y_scale <- run(lmi(lm(y ~ scale(x), dy), dy, nd))
e$na_y_ns <- run(lmi(lm(y ~ ns(x, df = 3), dy), dy, nd))
e$na_y_poly_attr <- run({ f <- lm(y ~ poly(x, 2), dy); attr(f$model[["poly(x, 2)"]], "coefs") })
e$na_y_ns_knots <- run({ f <- lm(y ~ ns(x, df = 3), dy); as.numeric(attr(f$model[["ns(x, df = 3)"]], "knots")) })
# weights: the calls do not use them
w <- rep(c(1, 2, 3), length.out = 19)
e$weights_poly <- run({ f <- lm(y ~ poly(x, 2), data.frame(x = x, y = y), weights = w); lmi(f, NULL, nd) })
# new data: a missing column, a missing value, one row
fit <- lm(y ~ poly(x, 2) + log(x), data.frame(x = x, y = y))
e$new_missing_col <- run(unname(predict(fit, newdata = data.frame(z = 1))))
e$new_na <- run(unname(predict(fit, newdata = data.frame(x = c(5, NA)))))
e$new_one <- run(unname(predict(fit, newdata = data.frame(x = 5))))
# the dot with nothing left, offset of log(0)
e$dot_nothing <- run(lmi(lm(y ~ ., data.frame(y = y)), NULL))
e$dot_all_used <- run(lmi(lm(log(y) ~ . - x, data.frame(x = x, y = y)), NULL))
e$offset_log0 <- run({ d <- data.frame(cnt = c(1, 3, 2, 5, 4), t = c(0, 1, 2, 3, 4), x = 1:5)
  f <- glm(cnt ~ x + offset(log(t)), family = poisson, data = d); list(coef = unname(coef(f)), n = nobs(f)) })
e$offset_na <- run({ d <- data.frame(cnt = c(1, 3, 2, 5, 4), t = c(NA, 1, 2, 3, 4), x = 1:5)
  f <- glm(cnt ~ x + offset(log(t)), family = poisson, data = d); list(coef = unname(coef(f)), n = nobs(f)) })
# Surv
sd <- data.frame(time = c(5, 3, 8, 1, 9, 4, 7, 2), status = c(1, 1, 0, 1, 0, 1, 0, 1), x = c(1.2, 0.3, -0.5, 2, 0.7, 0.1, 1.1, -0.2),
                 g = c("a", "a", "a", "a", "b", "b", "b", "c"), id = c(1, 1, 2, 2, 3, 3, 4, 5))
cx <- function(f) list(coef = unname(coef(f)), var = unname(f$var), n = f$n, nevent = f$nevent, loglik = f$loglik)
e$surv_all_censored <- run(cx(coxph(Surv(time, rep(0, 8)) ~ x, sd)))
e$surv_one_event <- run(cx(coxph(Surv(time, c(1, 0, 0, 0, 0, 0, 0, 0)) ~ x, sd)))
e$surv_stratum_one <- run(cx(coxph(Surv(time, status) ~ x + strata(g), sd)))
e$surv_cluster <- run(cx(coxph(Surv(time, status) ~ x + cluster(id), sd)))
e$surv_status3 <- run(cx(coxph(Surv(time, c(1, 2, 3, 1, 2, 3, 1, 2)) ~ x, sd)))
e$surv_status_all1 <- run(cx(coxph(Surv(time, rep(1, 8)) ~ x, sd)))
e$surv_status_12 <- run(cx(coxph(Surv(time, status + 1) ~ x, sd)))
e$survfit_all_censored <- run({ f <- survfit(Surv(time, rep(0, 8)) ~ 1, sd); list(surv = f$surv) })
e$survfit_one_group_row <- run({ f <- survfit(Surv(time, status) ~ g, sd); list(strata = names(f$strata), surv = f$surv) })
e$survreg_stratum_one <- run({ f <- survreg(Surv(time, status) ~ x + strata(g), sd); list(coef = unname(coef(f)), scale = unname(f$scale)) })
out$edge <- e
cat(toJSON(out, digits = I(17), auto_unbox = TRUE, null = "null", na = "string", pretty = FALSE))
