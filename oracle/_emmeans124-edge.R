# emmeans124-edge.R: the edge cases of 1.24.0 (experiment 5): a nest with a single level (a route with one drug),
# missing values in the nesting factors, exclude with labels of another nest in by groups, a nested factor with a
# kept two-valued covariate, delta with scaled responses (1e300, 1e-300), delta with a non-estimable row, outer and
# proportional weights of size 1e300 with nesting, a factor nested in a two-level factor with many levels.
library(jsonlite)
library(emmeans)
out <- list(R = R.version.string, arch = R.version$arch, emmeans = as.character(packageVersion("emmeans")))
run <- function(expr) {
  warns <- character()
  msgs <- character()
  val <- withCallingHandlers(tryCatch(expr, error = function(e) list(error = conditionMessage(e))),
                             warning = function(w) { warns <<- c(warns, conditionMessage(w)); invokeRestart("muffleWarning") },
                             message = function(m) { msgs <<- c(msgs, conditionMessage(m)); invokeRestart("muffleMessage") })
  if (is.list(val) && !is.null(val$error)) return(list(error = val$error, warnings = warns, messages = msgs))
  list(value = val, warnings = warns, messages = msgs)
}
tab <- function(g, ...) { s <- summary(g, ...); list(table = as.data.frame(s), mesg = attr(s, "mesg")) }
route <- factor(rep(c("injection", "oral", "topical"), c(5, 9, 3)))
drug <- factor(rep(c("Bovineumab", "Charloisazepam", "Angustatin", "Herefordmycin", "Mollycoddle", "Salvia"), c(3, 2, 4, 2, 3, 3)))
resp <- c(34, 35, 34, 44, 43, 36, 33, 36, 32, 26, 25, 25, 24, 24, 30, 31, 29)
d <- data.frame(route, drug, resp)
f <- lm(resp ~ route + drug, data = d)
out$one_rg <- run(tab(ref_grid(f)))
out$one_route <- run(tab(emmeans(f, "route")))
out$one_overall <- run(tab(emmeans(f, ~ 1)))
out$one_pairs_by <- run(tab(pairs(emmeans(f, "drug", by = "route"))))
out$one_pairs <- run(tab(pairs(emmeans(f, "drug"))))
out$one_joint <- run(list(table = as.data.frame(joint_tests(f))))
out$one_excl_other <- run(tab(pairs(emmeans(f, "drug", by = "route"), exclude = "Mollycoddle")))
# missing values
d2 <- d
d2$drug[c(2, 7)] <- NA
d2$resp[10] <- NA
f2 <- lm(resp ~ route + drug, data = d2)
out$na_route <- run(tab(emmeans(f2, "route")))
out$na_drug <- run(tab(emmeans(f2, "drug")))
# a kept two-valued covariate next to a nested factor
d$sex <- c(0, 1, 1, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 0)
f3 <- lm(resp ~ route + drug + sex, data = d)
out$keep_rg <- run(tab(ref_grid(f3)))
out$keep_route <- run(tab(emmeans(f3, "route")))
# delta with scaled responses
G <- factor(rep(c("g1", "g2", "g3", "g4"), times = c(4, 5, 3, 6)))
y <- c(5.1, 6.3, 6.9, 7.4, 6.2, 7.0, 8.8, 7.3, 6.1, 8.7, 8.9, 8.0, 9.5, 11.2, 8.6, 10.4, 9.1, 10.9)
for (sc in c(1, 1e300, 1e-300)) {
  ys <- y * sc
  fs <- lm(ys ~ G)
  out[[paste0("scale_", format(sc))]] <- run(tab(test(pairs(emmeans(fs, "G")), delta = 1 * sc, adjust = "none")))
}
# delta with a non-estimable mean (an empty cell)
A <- factor(rep(c("a1", "a2"), each = 9))
B <- factor(rep(c("b1", "b2", "b3"), 6))
keep <- !(A == "a2" & B == "b3")
fe <- lm(y ~ A * B, data = data.frame(A, B, y)[keep, ])
out$nonest_delta <- run(tab(test(emmeans(fe, ~ A * B), null = 8, delta = 0.5)))
# weights of 1e300
w <- rep(1e300, 17)
fw <- lm(resp ~ route + drug, data = d, weights = w)
out$w300_overall_prop <- run(tab(emmeans(fw, ~ 1, weights = "proportional")))
out$w300_overall_outer <- run(tab(emmeans(fw, ~ 1, weights = "outer")))
out$w300_route_cells <- run(tab(emmeans(fw, "route", weights = "cells")))
cat(toJSON(out, digits = I(17), auto_unbox = TRUE, null = "null", na = "string", pretty = FALSE))
