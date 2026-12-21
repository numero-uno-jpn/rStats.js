# feat135-emmfix-2.R: emmfix experiment 2. (1) Counterfactuals with prior weights, the fits named in the global
# environment (experiment 1 failed: "object 'f' not found", as log135 3 for the oracle copies). (2) The est.fcns of
# R's joint tests of all the contrasts (consec, pairs, eff) for the lmer fit with an empty cell and a fit away from
# the boundary, whose rows' df give R's df2 (emmeans123 log 5.5). (3) The order of the terms of joint_tests for
# y ~ A:x + B and the nesting R detects for covariates with two values (y ~ x + A:x, y ~ A + A:x, y ~ A:x).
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
tab <- function(g, ...) { s <- summary(g, ...); list(table = dfnum(as.data.frame(s)), mesg = I(as.character(attr(s, "mesg")))) }
G <- factor(rep(c("g1", "g2", "g3"), times = c(6, 7, 5)))
H <- factor(rep(c("h1", "h2"), 9))
z <- c(1.2, 0.4, 2.2, 1.9, 0.8, 1.5, 2.7, 1.1, 0.3, 2.0, 1.6, 0.9, 1.4, 2.5, 0.7, 1.8, 1.0, 2.3)
y <- c(5.1, 6.3, 6.9, 7.4, 6.2, 7.0, 8.8, 7.3, 6.1, 8.7, 8.9, 8.0, 9.5, 11.2, 8.6, 10.4, 9.1, 10.9)
cnt <- c(2, 5, 3, 8, 6, 4, 9, 12, 7, 10, 3, 4, 6, 15, 11, 9, 5, 13)
S <- factor(rep(c("s1", "s2", "s3", "s4", "s5", "s6"), 3))
w <- c(1, 2, 1, 3, 1, 1, 2, 2, 1, 1, 3, 1, 2, 1, 1, 2, 1, 1)
w0 <- c(0, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1)
d <- data.frame(G, H, z, y, cnt, S, w, w0, w3 = w / 3)

# 1. counterfactuals with prior weights (global fits)
cfw <- function(f, rg, em) list(grid = tab(rg), V = mat(vcov(rg)), X = mat(model.matrix(f)), b = num(coef(f)),
                                Vb = mat(vcov(f)), emm = tab(em))
pw <- glm(cnt ~ G + H, family = poisson, data = d, weights = w)
out$cf_pois_w <- run(cfw(pw, ref_grid(pw, counterfactuals = "G"), emmeans(pw, "G", counterfactuals = "G")))
pw3 <- glm(cnt ~ G + H, family = poisson, data = d, weights = w3)
out$cf_pois_w3 <- run(cfw(pw3, ref_grid(pw3, counterfactuals = "G"), emmeans(pw3, "G", counterfactuals = "G")))
pw0 <- glm(cnt ~ G + H, family = poisson, data = d, weights = w0)
out$cf_pois_w0 <- run(cfw(pw0, ref_grid(pw0, counterfactuals = "G"), emmeans(pw0, "G", counterfactuals = "G")))
lw <- lm(y ~ G + H + z, data = d, weights = w)
out$cf_lm_w <- run(cfw(lw, ref_grid(lw, counterfactuals = "G"), emmeans(lw, "G", counterfactuals = "G")))
pn <- glm(cnt ~ G + H, family = poisson, data = d)
out$cf_pois_now <- run(cfw(pn, ref_grid(pn, counterfactuals = "G"), emmeans(pn, "G", counterfactuals = "G")))
bw <- glm(cbind(cnt, 16 - cnt) ~ G + z, family = binomial, data = d, weights = w)
out$cf_binom_w <- run(cfw(bw, ref_grid(bw, counterfactuals = "G"), emmeans(bw, "G", counterfactuals = "G")))

# 2. est.fcns of the joint tests of all the contrasts (lmer, an empty cell)
jall <- function(f) {
  rg <- ref_grid(f)
  one <- function(con) { t <- test(con, joint = TRUE); list(table = dfnum(as.data.frame(t)), est = lapply(attr(t, "est.fcns"), mat)) }
  jt <- joint_tests(f)
  list(consec = one(contrast(rg, "consec")), pairs = one(pairs(rg)), eff = one(contrast(rg, "eff")),
       jt = dfnum(as.data.frame(jt)), jt_est = lapply(attr(jt, "est.fcns"), mat), theta = num(getME(f, "theta")),
       grid = dfnum(rg@grid), b = num(fixef(f)))
}
d3 <- d[!(d$G == "g3" & d$H == "h2"), ]
out$all_lmer <- run(jall(lmer(y ~ G * H + (1 | S), data = d3)))
d3$ys <- d3$y + 3 * c(0.8, -0.5, 1.1, -0.9, 0.3, -0.6)[as.integer(d3$S)]
out$all_lmer3 <- run(jall(lmer(ys ~ G * H + (1 | S), data = d3)))
out$all_lmer3_ys <- num(d3$ys)
dz <- d
dz$ys <- dz$y + 3 * c(0.8, -0.5, 1.1, -0.9, 0.3, -0.6)[as.integer(dz$S)]
out$all_lmer_full <- run(jall(lmer(ys ~ G * H + (1 | S), data = dz)))

# 3. joint_tests term order and the nesting of covariates
set.seed(4)
d4 <- data.frame(y = round(rnorm(18, 10), 3), x = round(runif(18, 0, 4), 3), A = rep(c("a1", "a2", "a3"), 6),
  B = rep(c("b1", "b2"), each = 9), stringsAsFactors = FALSE)
jt <- function(fm, ...) run({
  j <- joint_tests(lm(fm, data = d4), ...)
  list(table = dfnum(as.data.frame(j)), est = lapply(attr(j, "est.fcns"), mat))
})
out$axb_order <- jt(y ~ A:x + B)
out$ab_x <- jt(y ~ A + A:x)
out$xax <- jt(y ~ x + A:x)
out$ax <- jt(y ~ A:x)
out$bab <- jt(y ~ B + A:B)
nst <- function(fm, at) run({
  f <- lm(fm, data = d4)
  rg <- ref_grid(f, at = list(x = at))
  list(nesting = rg@model.info$nesting, grid = dfnum(rg@grid), emmA = tab(emmeans(rg, ~ A)), emmX = tab(emmeans(rg, ~ x)),
       pairsA = tab(pairs(emmeans(rg, ~ A))))
})
out$n_xax <- nst(y ~ x + A:x, c(1, 3))
out$n_aax <- nst(y ~ A + A:x, c(1, 3))
out$n_ax <- nst(y ~ A:x, c(1, 3))
out$n_aax1 <- nst(y ~ A + A:x, 2)
out$n_aaxb <- nst(y ~ A * B + A:x, c(1, 3))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, pretty = TRUE))
