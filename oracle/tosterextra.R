# oracle-memory: 1g
source("/oracle/_htest.R")

# TOSTER's log_TOST and wilcox_TOST (fixture tosterExtra, 1.35.0). See oracle/methodcomparison-behaviour.md, section
# 4.6 (1.35.0), and experiments/feat135-diag2-log.md. Written from TOSTER's help pages and its output only (no R or
# package code was read).
#
# Arguments: fn ("log_TOST" or "wilcox_TOST"), x, y (absent for one sample), and where given (R's names in camelCase)
# paired, varEqual, eqb, hypothesis, alpha, null (log_TOST), mu and ses (wilcox_TOST).
# Expected:
#   TOST     log_TOST: rows "t-test", "TOST Lower", "TOST Upper": [t, SE, df, p.value];
#            wilcox_TOST: rows "NHST", "TOST Lower", "TOST Upper": [statistic, p.value]
#   eqb      log_TOST: [type, low_eq, high_eq] for the log scale and the ratio; wilcox_TOST: [low, high]
#   effsize  rows (log_TOST: "log(Means Ratio)", "Means Ratio"; wilcox_TOST: the location's label and the SES's):
#            [estimate, SE (log_TOST only), lower.ci, upper.ci, conf.level]
#   labels   the effsize rows' names; method; hypothesis; messages (TOSTER's notes); warnings
# Errors as {"error": message}.

suppressPackageStartupMessages(library(TOSTER))

set.seed(20261203)
cases <- list()
add <- function(...) cases[[length(cases) + 1]] <<- list(...)

x8 <- c(5.1, 4.9, 5.6, 5.8, 6.0, 5.4, 5.2, 6.1)
y9 <- c(5.3, 5.0, 5.5, 5.7, 5.9, 5.2, 4.8, 5.6, 5.0)
a12 <- c(3.1, 4.7, 2.9, 5.6, 4.2, 3.8, 6.1, 4.4, 3.3, 5.0, 4.9, 3.6)    # no ties
b10 <- c(4.0, 5.2, 3.7, 6.3, 4.8, 5.5, 4.1, 5.9, 4.6, 3.95)
l20 <- round(exp(rnorm(20, 2, 0.4)), 2); l18 <- round(exp(rnorm(18, 2.1, 0.5)), 2)
pre <- round(exp(rnorm(15, 3, 0.3)), 2); post <- round(pre * exp(rnorm(15, 0.03, 0.1)), 2)

# log_TOST
for (ve in c(FALSE, TRUE)) {
  add(fn = "log_TOST", x = x8, y = y9, varEqual = ve)
  add(fn = "log_TOST", x = l20, y = l18, varEqual = ve)
}
add(fn = "log_TOST", x = pre, y = post, paired = TRUE)
add(fn = "log_TOST", x = pre, y = post, paired = TRUE, eqb = c(0.9, 1.15))
add(fn = "log_TOST", x = l20, y = l18, eqb = c(0.9, 1.2))
add(fn = "log_TOST", x = l20, y = l18, eqb = 0.8)
add(fn = "log_TOST", x = l20, y = l18, eqb = c(1.05, 1.3))                     # bounds do not include 1
add(fn = "log_TOST", x = l20, y = l18, hypothesis = "MET", eqb = 1.05)
add(fn = "log_TOST", x = l20, y = l18, hypothesis = "MET", eqb = 1.5)
add(fn = "log_TOST", x = l20, y = l18, null = 1.1)
add(fn = "log_TOST", x = pre, y = post, paired = TRUE, null = 0.95)
add(fn = "log_TOST", x = l20, y = l18, alpha = 0.1)
add(fn = "log_TOST", x = l20, y = l18, alpha = 0.01)
add(fn = "log_TOST", x = x8)                                                    # one sample: error
add(fn = "log_TOST", x = c(-1, x8), y = y9)
add(fn = "log_TOST", x = c(0, x8), y = y9)
add(fn = "log_TOST", x = c(NA, x8), y = y9)
add(fn = "log_TOST", x = x8, y = y9, eqb = 1)
add(fn = "log_TOST", x = x8, y = y9, eqb = -1.25)
add(fn = "log_TOST", x = x8, y = y9, eqb = c(0.8, 1.25, 1.3))
# wilcox_TOST
for (ses in c("rb", "odds", "cstat")) {
  add(fn = "wilcox_TOST", x = x8, y = y9, eqb = 0.5, ses = ses)
  add(fn = "wilcox_TOST", x = a12, y = b10, eqb = 1, ses = ses)
  add(fn = "wilcox_TOST", x = pre, y = post, paired = TRUE, eqb = 2, ses = ses)
  add(fn = "wilcox_TOST", x = a12, eqb = c(3.5, 5), ses = ses)
}
add(fn = "wilcox_TOST", x = a12, y = b10, eqb = 1, ses = "logodds")
add(fn = "wilcox_TOST", x = a12, y = b10, eqb = c(-1.5, 0.5))
add(fn = "wilcox_TOST", x = a12, y = b10, eqb = 0.3, hypothesis = "MET")
add(fn = "wilcox_TOST", x = a12, y = b10, eqb = 2, hypothesis = "MET")
add(fn = "wilcox_TOST", x = a12, y = b10, eqb = 1, mu = 0.5)
add(fn = "wilcox_TOST", x = a12, eqb = 0.5, mu = 4.2)
add(fn = "wilcox_TOST", x = pre, y = post, paired = TRUE, eqb = 2, mu = 1)
add(fn = "wilcox_TOST", x = x8, y = y9[1:8], paired = TRUE, eqb = 0.5)
add(fn = "wilcox_TOST", x = c(1.2, 0, 0, -0.4, 2.1, 0.8, -1.1, 1.6, 0.3, 0.9), eqb = 1)      # zeros
add(fn = "wilcox_TOST", x = a12, y = b10, eqb = 1, alpha = 0.1)
add(fn = "wilcox_TOST", x = a12, y = b10, eqb = 1, alpha = 0.01)
add(fn = "wilcox_TOST", x = c(a12, NA), y = b10, eqb = 1)
add(fn = "wilcox_TOST", x = a12, y = b10 + 10, eqb = 1)                         # separation: rb = -1
add(fn = "wilcox_TOST", x = round(rnorm(60, 0, 1), 2), y = round(rnorm(55, 0.1, 1), 2), eqb = 0.4)
add(fn = "wilcox_TOST", x = a12, y = b10)
add(fn = "wilcox_TOST", x = x8, eqb = c(5, 6), alpha = 0.6)

run_one <- function(a) {
  msgs <- character(0)
  args <- if (a$fn == "log_TOST")
    list(x = a$x, y = a$y, paired = a$paired, var.equal = a$varEqual, eqb = a$eqb, hypothesis = a$hypothesis,
         alpha = a$alpha, null = a$null)
  else
    list(x = a$x, y = a$y, paired = a$paired, eqb = a$eqb, hypothesis = a$hypothesis, alpha = a$alpha, mu = a$mu,
         ses = a$ses)
  args <- lapply(args, function(v) if (inherits(v, "AsIs")) unclass(v) else v)
  f <- if (a$fn == "log_TOST") log_TOST else wilcox_TOST
  r <- withCallingHandlers(call_with(f, args),
    message = function(m) { msgs <<- c(msgs, sub("\n$", "", conditionMessage(m))); invokeRestart("muffleMessage") })
  list(r = r, messages = unique(msgs))
}

write_htest_fixture("tosterExtra", cases, function(a) {
  rr <- run_one(a); r <- rr$r
  T <- r$TOST; E <- r$effsize; Q <- r$eqb
  eqb <- if (is.data.frame(Q)) lapply(seq_len(nrow(Q)), function(i) I(c(Q$type[i], num2str(c(Q$low_eq[i], Q$high_eq[i])))))
         else I(num2str(unlist(Q)))
  list(
    TOST = setNames(lapply(rownames(T), function(nm) I(num2str(unlist(T[nm, ])))), rownames(T)),
    eqb = eqb,
    effsize = lapply(rownames(E), function(nm) I(num2str(unlist(E[nm, ])))),
    labels = I(rownames(E)),
    method = r$method, hypothesis = r$hypothesis,
    messages = I(rr$messages))
}, warnings = TRUE)
