# oracle-platform: amd64
# simulate() of lm, glm and glm.nb fits and MASS::rnegbin (1.48.0 B1, W8). Each case: simulate(fit, nsim = 3, seed = 1), the
# columns concatenated; rnegbin after set.seed(1).
suppressMessages(library(MASS))
res <- list()
fmt <- function(v) paste0("[", paste0('"', sprintf("%.17g", as.numeric(v)), '"', collapse = ","), "]")
add <- function(id, v) res[[id]] <<- fmt(v)
sm <- function(id, fit) add(id, as.matrix(suppressWarnings(simulate(fit, nsim = 3, seed = 1))))
d <- data.frame(x = 1:10, y = c(1.1, 2.3, 2.8, 4.5, 4.9, 6.2, 7.1, 7.8, 9.4, 9.9), w = rep(c(1, 2), 5),
  yc = c(1, 0, 3, 2, 5, 4, 9, 8, 14, 20), yb = c(0, 0, 0, 1, 0, 1, 1, 0, 1, 1),
  pr = c(0.1, 0.2, 0.2, 0.4, 0.5, 0.5, 0.7, 0.6, 0.9, 0.9), n = rep(c(5, 10), 5), ynb = c(1, 0, 6, 2, 12, 3, 20, 4, 30, 9))
sm("lm", lm(y ~ x, d))
sm("lm_w", lm(y ~ x, d, weights = w))
sm("lm_w0", lm(y ~ x, d, weights = c(1, 0, 1, 1, 1, 1, 1, 1, 1, 1)))
sm("glm_gauss", glm(y ~ x, data = d))
sm("glm_gauss_w", glm(y ~ x, data = d, weights = w))
sm("glm_gauss_log_w", glm(y ~ x, data = d, weights = w, family = gaussian(link = "log")))
sm("pois", glm(yc ~ x, data = d, family = poisson))
sm("pois_w", glm(yc ~ x, data = d, family = poisson, weights = w))
sm("binom01", glm(yb ~ x, data = d, family = binomial))
sm("binom_prop_w", suppressWarnings(glm(pr ~ x, data = d, weights = n, family = binomial)))
sm("nb", suppressWarnings(glm.nb(ynb ~ x, data = d)))
set.seed(1); add("rnegbin_vec", rnegbin(6, mu = c(2, 5), theta = 3))
set.seed(1); add("rnegbin_theta_vec", rnegbin(7, mu = 4, theta = c(0.5, 2, 10)))
set.seed(1); add("rnegbin_mu0", suppressWarnings(rnegbin(6, mu = c(0, 4, 1), theta = 2)))
set.seed(1); add("rnegbin_neg", suppressWarnings(rnegbin(4, mu = c(-1, 4), theta = 2)))
set.seed(1); add("rnegbin_inf", suppressWarnings(rnegbin(3, mu = 4, theta = Inf)))
writeLines(paste0('{"cases":{', paste0('"', names(res), '":', unlist(res), collapse = ","), "}}"), "/out/simulateFit.json")
