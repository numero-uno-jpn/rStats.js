# emmeans123-lmer.R: emmeans for lmer and glmer fits (1.23.0, experiment 4). Records the marginal means and
# pairwise contrasts with lmer.df = "kenward-roger" (the default), "satterthwaite" and "asymptotic"; pbkrtest's
# vcovAdj (the adjusted covariance of the fixed effects, with the attributes it returns) and get_Lb_ddf (the
# Kenward-Roger df of a linear function), KRmodcomp's F test; joint_tests with each df method; and glmer's means on
# the link and response scales. Models: a random intercept, a random intercept and slope, two crossed intercepts,
# and an ML fit.
# Output: JSON on stdout, 17 significant digits. Run on x86_64 R (rstats-oracle-amd64:4.6.2).
library(jsonlite)
library(lme4)
library(pbkrtest)
library(emmeans)
out <- list(R = R.version.string, arch = R.version$arch, emmeans = as.character(packageVersion("emmeans")),
            pbkrtest = as.character(packageVersion("pbkrtest")), lme4 = as.character(packageVersion("lme4")))
run <- function(expr) {
  warns <- character()
  msgs <- character()
  val <- withCallingHandlers(tryCatch(expr, error = function(e) list(error = conditionMessage(e))),
                             warning = function(w) { warns <<- c(warns, conditionMessage(w)); invokeRestart("muffleWarning") },
                             message = function(m) { msgs <<- c(msgs, conditionMessage(m)); invokeRestart("muffleMessage") })
  if (is.list(val) && !is.null(val$error)) return(list(error = val$error, warnings = warns, messages = msgs))
  list(value = val, warnings = warns, messages = msgs)
}
sm <- function(e, ...) {
  s <- summary(e, ...)
  list(summary = as.data.frame(s), mesg = attr(s, "mesg"), linfct = unname(e@linfct), V = unname(vcov(e)))
}
adjinfo <- function(fit) {
  va <- vcovAdj(fit)
  at <- attributes(va)
  num <- at[setdiff(names(at), c("dim", "dimnames", "class"))]
  num <- num[vapply(num, function(a) is.numeric(a) || is.matrix(a) || is.list(a), logical(1))]
  list(vcovAdj = unname(as.matrix(va)), attrNames = names(at), attrs = lapply(num, function(a) {
    if (is.list(a)) lapply(a, function(m) unname(as.matrix(m))) else unname(as.matrix(a))
  }))
}

# Data: 8 subjects, condition A (3 levels, within), time t, items I (6) crossed.
set.seed(20261129)
S <- factor(rep(sprintf("s%d", 1:8), each = 6))
A <- factor(rep(rep(c("a1", "a2", "a3"), each = 2), times = 8))
t <- rep(c(0, 1), times = 24)
I <- factor(rep(sprintf("i%d", c(1:6, 2:6, 1, 3:6, 1:2, 4:6, 1:3, 5:6, 1:4, 6, 1:5, 1:6, 2:6, 1)), length.out = 48))
u <- rnorm(8, sd = 1.2)[as.integer(S)]
us <- rnorm(8, sd = 0.6)[as.integer(S)]
ui <- rnorm(6, sd = 0.5)[as.integer(I)]
y <- 10 + c(a1 = 0, a2 = 1.2, a3 = 2.1)[as.character(A)] + 0.8 * t + u + us * t + ui + rnorm(48, sd = 0.9)
d <- data.frame(S = S, A = A, t = t, I = I, y = round(y, 3))
# Unbalanced: drop 5 rows.
d <- d[-c(4, 11, 23, 30, 41), ]
out$data <- d

fits <- list(
  ri = lmer(y ~ A + t + (1 | S), data = d),
  rs = lmer(y ~ A * t + (1 + t | S), data = d),
  cr = lmer(y ~ A + t + (1 | S) + (1 | I), data = d),
  ml = lmer(y ~ A + t + (1 | S), data = d, REML = FALSE)
)
for (nm in names(fits)) {
  f <- fits[[nm]]
  r <- list(fixef = as.list(fixef(f)), vcov = unname(as.matrix(vcov(f))), theta = getME(f, "theta"),
            sigma = sigma(f))
  r$adj <- run(adjinfo(f))
  for (m in c("kenward-roger", "satterthwaite", "asymptotic")) {
    e <- emmeans(f, ~ A, lmer.df = m)
    r[[paste0("emm_", m)]] <- run(sm(e))
    r[[paste0("pairs_", m)]] <- run(sm(pairs(e)))
    r[[paste0("joint_", m)]] <- run(as.data.frame(joint_tests(f, lmer.df = m)))
  }
  r$emm_default <- run(sm(emmeans(f, ~ A)))
  L <- emmeans(f, ~ A)@linfct
  r$Lb_ddf <- run(apply(L, 1, function(l) get_Lb_ddf(f, l)))
  Lc <- rbind(L[2, ] - L[1, ], L[3, ] - L[1, ])
  r$Lb_ddf_joint <- run(get_Lb_ddf(f, Lc))
  r$krmodcomp <- run({
    k <- KRmodcomp(f, Lc)
    list(stats = k$stats, test = as.data.frame(k$test))
  })
  out[[nm]] <- r
}
# The slope model: emmeans over A at t = 0 and 1, and emtrends of t.
out$rs_at_t <- run(sm(emmeans(fits$rs, ~ A | t, at = list(t = c(0, 1)))))
out$rs_trends <- run(sm(emtrends(fits$rs, ~ A, var = "t")))
out$rs_trends_pairs <- run(sm(pairs(emtrends(fits$rs, ~ A, var = "t"))))

# glmer: binomial with a random intercept.
yb <- as.integer(d$y > median(d$y))
db <- data.frame(d, yb = yb)
gb <- glmer(yb ~ A + t + (1 | S), data = db, family = binomial)
out$gb <- list(fixef = as.list(fixef(gb)), vcov = unname(as.matrix(vcov(gb))),
               link = run(sm(emmeans(gb, ~ A))), resp = run(sm(emmeans(gb, ~ A), type = "response")),
               pairs_resp = run(sm(pairs(emmeans(gb, ~ A)), type = "response")),
               joint = run(as.data.frame(joint_tests(gb))))
cnt <- rpois(nrow(d), exp(0.5 + 0.3 * as.integer(d$A) + 0.2 * d$t))
dp <- data.frame(d, cnt = cnt)
gp <- glmer(cnt ~ A + t + (1 | S), data = dp, family = poisson)
out$gp <- list(fixef = as.list(fixef(gp)), data_cnt = cnt, resp = run(sm(emmeans(gp, ~ A), type = "response")))

cat(toJSON(out, auto_unbox = TRUE, digits = I(17), null = "null", na = "string", pretty = TRUE))
