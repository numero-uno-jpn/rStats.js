# oracle-platform: amd64
# lmerTest's ranova, ls_means and step (1.48.0 B3; experiments/w148/b3/11-ranova-lsmeans-step.R, 12-ranova-step2.R):
# fixture lmerTestMore. The data of 11 (A and B as factors: lmerTest's ls_means takes factor terms only) with z, w and
# y2 of 12. Each table is written by columns with its row names (rows); NA is null.
suppressPackageStartupMessages({ library(lmerTest); library(jsonlite) })
set.seed(148011)
d <- expand.grid(rep = 1:2, B = c("u", "v", "w"), A = c("p", "q"), g = sprintf("g%02d", 1:6), stringsAsFactors = FALSE)
d$x <- round(rnorm(nrow(d)), 2)
d$h <- rep(c("h1", "h2", "h3"), length.out = nrow(d))
u0 <- rnorm(6, sd = 0.8); names(u0) <- sprintf("g%02d", 1:6)
u1 <- rnorm(6, sd = 0.3); names(u1) <- sprintf("g%02d", 1:6)
d$y <- round(10 + u0[d$g] + (0.4 + u1[d$g]) * d$x + c(p = 0, q = 0.6)[d$A] + c(u = 0, v = 0.3, w = -0.5)[d$B] + rnorm(nrow(d), sd = 0.5), 2)
d$z <- round(rnorm(nrow(d)), 2)
d$w <- rep(c(1, 2, 0.5), length.out = nrow(d))
d$y2 <- round(10 + d$x * 0.4 + rnorm(nrow(d), sd = 0.5), 2)
data <- d
df <- d; df$A <- factor(df$A); df$B <- factor(df$B)
tab <- function(t) { t <- as.data.frame(t); list(rows = rownames(t), cols = lapply(as.list(t), function(v) if (is.numeric(v)) unname(v) else as.character(v))) }
fitOf <- function(formula, REML = TRUE, weights = FALSE) {
  if (weights) lmer(as.formula(formula), df, REML = REML, weights = w) else lmer(as.formula(formula), df, REML = REML)
}
ran <- list(
  list(formula = "y ~ A * B + x + (x | g) + (1 | h)", REML = TRUE, weights = FALSE, reduceTerms = TRUE),
  list(formula = "y ~ A * B + x + (x | g) + (1 | h)", REML = TRUE, weights = FALSE, reduceTerms = FALSE),
  list(formula = "y ~ A + x + (x || g)", REML = TRUE, weights = FALSE, reduceTerms = TRUE),
  list(formula = "y ~ A + x + (1 | g)", REML = FALSE, weights = FALSE, reduceTerms = TRUE),
  list(formula = "y ~ A + x + (0 + x | g) + (1 | g)", REML = TRUE, weights = FALSE, reduceTerms = TRUE),
  list(formula = "y ~ A + x + z + (x + z | g)", REML = TRUE, weights = FALSE, reduceTerms = TRUE),
  list(formula = "y ~ A + x + (A | g)", REML = TRUE, weights = FALSE, reduceTerms = TRUE),
  list(formula = "y ~ A + x + (0 + A | g)", REML = TRUE, weights = FALSE, reduceTerms = TRUE),
  list(formula = "y ~ A + x + (1 | g/h)", REML = TRUE, weights = FALSE, reduceTerms = TRUE),
  list(formula = "y ~ A + x + (1 | g)", REML = TRUE, weights = TRUE, reduceTerms = TRUE)
)
ran <- lapply(ran, function(cs) c(cs, list(table = tab(ranova(fitOf(cs$formula, cs$REML, cs$weights), reduce.terms = cs$reduceTerms)))))
lsm <- list(
  list(formula = "y ~ A * B + x + (x | g) + (1 | h)", weights = FALSE, which = NULL, pairwise = FALSE, ddf = "Satterthwaite"),
  list(formula = "y ~ A * B + x + (x | g) + (1 | h)", weights = FALSE, which = "B", pairwise = TRUE, ddf = "Satterthwaite"),
  list(formula = "y ~ A * B + x + (x | g) + (1 | h)", weights = FALSE, which = "A", pairwise = FALSE, ddf = "Kenward-Roger"),
  list(formula = "y ~ A * x + B + (1 | g)", weights = FALSE, which = NULL, pairwise = FALSE, ddf = "Satterthwaite"),
  list(formula = "y ~ A + B + x + (1 | g)", weights = TRUE, which = NULL, pairwise = FALSE, ddf = "Satterthwaite")
)
lsm <- lapply(lsm, function(cs) {
  f <- fitOf(cs$formula, TRUE, cs$weights)
  t <- if (is.null(cs$which)) ls_means(f, pairwise = cs$pairwise, ddf = cs$ddf) else ls_means(f, which = cs$which, pairwise = cs$pairwise, ddf = cs$ddf)
  c(cs, list(table = tab(t)))
})
stp <- list(
  list(formula = "y ~ A * B + x + (x | g) + (1 | h)", alphaRandom = 0.1, alphaFixed = 0.05, reduceRandom = TRUE),
  list(formula = "y ~ A * B + x + (x | g) + (1 | h)", alphaRandom = 0.1, alphaFixed = 0.05, reduceRandom = FALSE),
  list(formula = "y ~ A * B + x + (x | g) + (1 | h)", alphaRandom = 0.5, alphaFixed = 0.5, reduceRandom = TRUE),
  list(formula = "y2 ~ A + B + x + (1 | g) + (1 | h)", alphaRandom = 0.1, alphaFixed = 0.05, reduceRandom = TRUE)
)
stp <- lapply(stp, function(cs) {
  s <- step(fitOf(cs$formula), alpha.random = cs$alphaRandom, alpha.fixed = cs$alphaFixed, reduce.random = cs$reduceRandom)
  c(cs, list(random = tab(s$random), fixed = tab(s$fixed), model = paste(format(formula(get_model(s))), collapse = "")))
})
write_json(list(data = data, ranova = ran, lsMeans = lsm, step = stp), "/out/lmerTestMore.json", digits = NA, auto_unbox = TRUE, null = "null", na = "null", dataframe = "columns")
