# formula122-bases.R: the bases of poly(), scale(), ns() and bs() and their use in lm and glm with predictions on
# new data (1.22.0, experiment 1). Records the basis values, the attributes kept for prediction (poly's coefs
# alpha and norm2, scale's center and scale, the splines' knots, Boundary.knots, degree and intercept), the column
# names in the fit, and the predictions on new data inside and outside the range of the fitted x (R's safe
# prediction: whether the fitted basis is reused or recomputed from the new data).
# Output: JSON on stdout, 17 significant digits. Run on x86_64 R (rstats-oracle-amd64:4.6.2).
library(jsonlite)
library(splines)
out <- list(R = R.version.string, arch = R.version$arch)
run <- function(expr) {
  warns <- character()
  val <- withCallingHandlers(tryCatch(expr, error = function(e) list(error = conditionMessage(e))),
                             warning = function(w) { warns <<- c(warns, conditionMessage(w)); invokeRestart("muffleWarning") })
  if (is.list(val) && !is.null(val$error)) return(list(error = val$error, warnings = warns))
  list(value = val, warnings = warns)
}
basis <- function(b) {
  a <- attributes(b)
  keep <- a[setdiff(names(a), c("dim", "dimnames", "class"))]
  list(values = unname(as.matrix(b)[, , drop = FALSE]), dim = dim(b), colnames = colnames(b), class = class(b),
       attrs = keep)
}
fit_info <- function(f, newdata) {
  list(coef = as.list(coef(f)), names = names(coef(f)), fitted = unname(fitted(f)),
       pred = unname(predict(f, newdata = newdata)))
}
x <- c(4, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 22, 23, 24, 25)
y <- c(2, 4, 16, 10, 18, 17, 24, 34, 26, 20, 32, 40, 42, 36, 48, 66, 54, 70, 85)
xnew <- c(2, 4, 10.5, 25, 30)
d <- data.frame(x = x, y = y)
nd <- data.frame(x = xnew)
b <- list()

# poly: orthogonal (degrees 1 to 3) and raw; predict() on the basis
for (k in 1:3) b[[paste0("orth", k)]] <- run(basis(poly(x, k)))
b$poly3_raw <- run(basis(poly(x, 3, raw = TRUE)))
b$poly2_pred <- run(unname(predict(poly(x, 2), xnew)))
b$poly2_new_alone <- run(basis(poly(xnew, 2)))
b$poly_degree_too_high <- run(basis(poly(c(1, 2, 3), 3)))
b$poly_na <- run(basis(poly(c(1, NA, 3, 4), 2)))
b$poly_two_vars <- run(basis(poly(x, y / 10, degree = 2)))

# scale: centre and scale kept as attributes; center/scale = FALSE and given values
b$scale <- run(basis(scale(x)))
b$scale_nocenter <- run(basis(scale(x, center = FALSE)))
b$scale_noscale <- run(basis(scale(x, scale = FALSE)))
b$scale_given <- run(basis(scale(x, center = 10, scale = 2)))
b$scale_const <- run(basis(scale(rep(3, 5))))

# ns and bs: knots from df at quantiles, boundary knots at the range, intercept, degree
b$ns_df3 <- run(basis(ns(x, df = 3)))
b$ns_df1 <- run(basis(ns(x, df = 1)))
b$ns_knots <- run(basis(ns(x, knots = c(10, 15))))
b$ns_df3_int <- run(basis(ns(x, df = 3, intercept = TRUE)))
b$ns_bk <- run(basis(ns(x, df = 3, Boundary.knots = c(0, 30))))
b$ns_pred <- run(unname(predict(ns(x, df = 3), xnew)))
b$bs_df3 <- run(basis(bs(x, df = 3)))
b$bs_df5 <- run(basis(bs(x, df = 5)))
b$bs_knots <- run(basis(bs(x, knots = c(10, 15))))
b$bs_deg2 <- run(basis(bs(x, df = 4, degree = 2)))
b$bs_int <- run(basis(bs(x, df = 4, intercept = TRUE)))
b$bs_pred <- run(unname(predict(bs(x, df = 5), xnew)))
b$bs_ties <- run(basis(bs(c(1, 1, 1, 2, 2, 3, 9, 10), df = 5)))

# in lm: column names, fitted values and safe prediction on new data (inside and outside the range)
m <- list()
m$poly2 <- run(fit_info(lm(y ~ poly(x, 2), d), nd))
m$poly2_raw <- run(fit_info(lm(y ~ poly(x, 2, raw = TRUE), d), nd))
m$scale <- run(fit_info(lm(y ~ scale(x), d), nd))
m$scale_sq <- run(fit_info(lm(y ~ scale(x) + I(scale(x)^2), d), nd))
m$ns3 <- run(fit_info(lm(y ~ ns(x, df = 3), d), nd))
m$bs5 <- run(fit_info(lm(y ~ bs(x, df = 5), d), nd))
m$bs_knots <- run(fit_info(lm(y ~ bs(x, knots = c(10, 15)), d), nd))
m$log <- run(fit_info(lm(log(y) ~ log(x) + sqrt(x), d), nd))
m$I <- run(fit_info(lm(y ~ x + I(x^2) + I((x - 10) * (x > 10)), d), nd))
m$poly_glm <- run(fit_info(glm(y ~ poly(x, 2), family = poisson, data = d), nd))
m$poly_glm_resp <- run(unname(predict(glm(y ~ poly(x, 2), family = poisson, data = d), newdata = nd,
                                      type = "response")))
# the same terms written out by hand without safe prediction: the basis recomputed from the new data alone
m$poly2_manual <- run({
  f <- lm(y ~ p1 + p2, data.frame(y = y, p1 = poly(x, 2)[, 1], p2 = poly(x, 2)[, 2]))
  pn <- poly(xnew, 2)
  unname(predict(f, newdata = data.frame(p1 = pn[, 1], p2 = pn[, 2])))
})
out$bases <- b
out$models <- m
out$x <- x; out$y <- y; out$xnew <- xnew
cat(toJSON(out, digits = I(17), auto_unbox = TRUE, null = "null", na = "string", pretty = FALSE))
