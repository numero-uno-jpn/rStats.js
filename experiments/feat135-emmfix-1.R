# feat135-emmfix-1.R: the four unresolved emmeans items of 1.35.0 (emmfix, experiment 1), designed to check the outside
# reader's answer (experiments/emmixed135-chatgpt-answer.md, items 1-4) against R's outputs:
#  1. counterfactuals with prior weights (NEW-emmeans-2): the counterfactual grid's rows, their covariance (vcov of
#     the grid), the fit's model matrix, coefficients and covariance, for a poisson glm, an lm, the same weights / 3
#     (scale) and weights with zeros; so that the candidate gradients can be computed outside R.
#  2. lmer (confounded) df2 (NEW-emmeans-3): joint_tests of y ~ G * H + (1 | S) with an empty cell, its est.fcns, the
#     joint tests of all the contrasts of the grid (pairs, consec, eff, and the cell means' identity), the row-wise
#     contrasts with their df; a boundary fit (the case of log135 4.4) and a fit away from the boundary; Satterthwaite.
#  3. y ~ A:x (no main effects): joint_tests with est.fcns, other cov.reduce (symmint(0), three points), and
#     y ~ B + A:x, y ~ A:B, y ~ x:z.
#  4. weights = "proportional" with two or three values of a covariate in `at` (NEW-emmixed-6): the means, the linear
#     functions of the means and of the reference grid, the grid's weights, for y ~ A + B + A:x, y ~ A + B + x + A:x,
#     y ~ A + B + B:x and y ~ A + B + x; the other weightings for comparison.
library(jsonlite)
library(emmeans)
library(lme4)
out <- list(R = R.version.string, arch = R.version$arch, emmeans = as.character(packageVersion("emmeans")),
            lme4 = as.character(packageVersion("lme4")))
num <- function(v) I(sprintf("%.17g", as.vector(v)))
mat <- function(m) { m <- as.matrix(m); list(nrow = nrow(m), ncol = ncol(m), byrow = num(t(m)), colnames = I(colnames(m))) }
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
tab <- function(g, ...) { s <- summary(g, ...); list(table = dfnum(as.data.frame(s)), mesg = I(attr(s, "mesg"))) }
G <- factor(rep(c("g1", "g2", "g3"), times = c(6, 7, 5)))
H <- factor(rep(c("h1", "h2"), 9))
z <- c(1.2, 0.4, 2.2, 1.9, 0.8, 1.5, 2.7, 1.1, 0.3, 2.0, 1.6, 0.9, 1.4, 2.5, 0.7, 1.8, 1.0, 2.3)
y <- c(5.1, 6.3, 6.9, 7.4, 6.2, 7.0, 8.8, 7.3, 6.1, 8.7, 8.9, 8.0, 9.5, 11.2, 8.6, 10.4, 9.1, 10.9)
cnt <- c(2, 5, 3, 8, 6, 4, 9, 12, 7, 10, 3, 4, 6, 15, 11, 9, 5, 13)
S <- factor(rep(c("s1", "s2", "s3", "s4", "s5", "s6"), 3))
w <- c(1, 2, 1, 3, 1, 1, 2, 2, 1, 1, 3, 1, 2, 1, 1, 2, 1, 1)
w0 <- c(0, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1)
d <- data.frame(G, H, z, y, cnt, S, w, w0, w3 = w / 3)
out$data <- list(G = I(as.character(G)), H = I(as.character(H)), z = num(z), y = num(y), cnt = num(cnt),
                 S = I(as.character(S)), w = num(w), w0 = num(w0))

# 1. counterfactuals with prior weights
cfw <- function(f) {
  rg <- ref_grid(f, counterfactuals = "G")
  list(grid = tab(rg), V = mat(vcov(rg)), X = mat(model.matrix(f)), b = num(coef(f)), Vb = mat(vcov(f)),
       emm = tab(emmeans(f, "G", counterfactuals = "G")))
}
out$cf_pois_w <- run(cfw(glm(cnt ~ G + H, family = poisson, data = d, weights = w)))
out$cf_pois_w3 <- run(cfw(glm(cnt ~ G + H, family = poisson, data = d, weights = w3)))
out$cf_pois_w0 <- run(cfw(glm(cnt ~ G + H, family = poisson, data = d, weights = w0)))
out$cf_lm_w <- run(cfw(lm(y ~ G + H + z, data = d, weights = w)))
out$cf_lm_w3 <- run(cfw(lm(y ~ G + H + z, data = d, weights = w3)))
out$cf_pois_now <- run(cfw(glm(cnt ~ G + H, family = poisson, data = d)))

# 2. lmer (confounded) df2
conf <- function(f) {
  rg <- ref_grid(f)
  jt <- joint_tests(f)
  emc <- emmeans(rg, ~ G * H)
  list(jt = dfnum(as.data.frame(jt)), est = lapply(attr(jt, "est.fcns"), mat),
       all_pairs = dfnum(as.data.frame(test(pairs(rg), joint = TRUE))),
       all_consec = dfnum(as.data.frame(test(contrast(rg, "consec"), joint = TRUE))),
       all_eff = dfnum(as.data.frame(test(contrast(rg, "eff"), joint = TRUE))),
       all_cells = dfnum(as.data.frame(test(emc, joint = TRUE))),
       pairs = tab(pairs(rg)), consec = tab(contrast(rg, "consec")), rg = tab(rg), linfct = mat(rg@linfct),
       jt_sat = dfnum(as.data.frame(joint_tests(f, lmer.df = "satterthwaite"))),
       theta = num(getME(f, "theta")), b = num(fixef(f)))
}
d3 <- d[!(d$G == "g3" & d$H == "h2"), ]
out$conf_lmer <- run(conf(lmer(y ~ G * H + (1 | S), data = d3)))
d3$ys <- d3$y + c(0.8, -0.5, 1.1, -0.9, 0.3, -0.6)[as.integer(d3$S)]
out$conf_lmer2 <- run(conf(lmer(ys ~ G * H + (1 | S), data = d3)))
out$conf_lmer2_ys <- num(d3$ys)

# 3. y ~ A:x
set.seed(4)
d4 <- data.frame(y = round(rnorm(18, 10), 3), x = round(runif(18, 0, 4), 3), A = rep(c("a1", "a2", "a3"), 6),
  B = rep(c("b1", "b2"), each = 9), stringsAsFactors = FALSE)
d4$z <- round(seq(0.5, 3.9, length.out = 18)[c(5, 12, 1, 17, 8, 3, 14, 10, 6, 18, 2, 9, 15, 4, 11, 7, 16, 13)], 3)
out$d4 <- list(y = num(d4$y), x = num(d4$x), A = I(d4$A), B = I(d4$B), z = num(d4$z))
jt <- function(fm, ...) run({
  j <- joint_tests(lm(fm, data = d4), ...)
  list(table = dfnum(as.data.frame(j)), est = lapply(attr(j, "est.fcns"), mat))
})
out$ax <- jt(y ~ A:x)
out$ax_sym0 <- jt(y ~ A:x, cov.reduce = symmint(0))
out$ax_three <- jt(y ~ A:x, cov.reduce = make.meanint(1, npts = 3))
out$ax_delta2 <- jt(y ~ A:x, cov.reduce = make.meanint(2))
out$bax <- jt(y ~ B + A:x)
out$ab <- jt(y ~ A:B)
out$xz <- jt(y ~ x:z)
out$axb <- jt(y ~ A:x:B)
out$ax_rg <- run(tab(ref_grid(lm(y ~ A:x, data = d4), cov.reduce = make.meanint(1))))

# 4. weights = "proportional" with several values of a covariate in `at`
d25 <- data.frame(y = c(14.693, 9.842, 12.122, 14.917, 17.571, 16.379, 8.588, 8.988), A = c("a2", "a1", "a1", "a1", "a3", "a2", "a3", "a1"), B = c("b2", "b1", "b2", "b2", "b2", "b1", "b1", "b2"), x = c(5.668, 6.613, 4.174, 2.578, 5.257, 3.742, 3.72, 8.288), stringsAsFactors = FALSE)
prop <- function(fm, at, specs = ~ A) run({
  f <- lm(fm, data = d25)
  rg <- if (is.null(at)) ref_grid(f) else ref_grid(f, at = list(x = at))
  em <- function(wt) if (is.null(at)) emmeans(f, specs, weights = wt) else emmeans(f, specs, weights = wt, at = list(x = at))
  e <- em("proportional")
  list(grid = dfnum(rg@grid), rg_linfct = mat(rg@linfct), weights = num(weights(rg)),
       emm = tab(e), linfct = mat(e@linfct),
       outer = tab(em("outer")), cells = tab(em("cells")), equal = tab(em("equal")), flat = tab(em("flat")))
})
out$p_ax2 <- prop(y ~ A + B + A:x, c(4.174, 5.668))
out$p_ax3 <- prop(y ~ A + B + A:x, c(3, 4, 5))
out$p_ax1 <- prop(y ~ A + B + A:x, 4.174)
out$p_ax2_B <- prop(y ~ A + B + A:x, c(4.174, 5.668), ~ B)
out$p_xax2 <- prop(y ~ A + B + x + A:x, c(4.174, 5.668))
out$p_bx2 <- prop(y ~ A + B + B:x, c(4.174, 5.668))
out$p_add2 <- prop(y ~ A + B + x, c(4.174, 5.668))
out$p_abx2 <- prop(y ~ A * B + A:x, c(4.174, 5.668))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, pretty = TRUE))
