# loess where the neighbours do not determine the local polynomial, or hardly do
options(digits = 9, width = 200)
ctl <- function(s) loess.control(surface = s, statistics = "none")
fit <- function(name, d, f, at, ...) for (s in c("direct", "interpolate")) for (shift in c(0, 1000)) {
  d2 <- d; d2$y <- d$y + shift
  r <- tryCatch(suppressWarnings(predict(loess(f, d2, control = ctl(s), ...), at)) - shift, error = function(e) conditionMessage(e))
  cat(name, s, "shift", shift, ":", if (is.numeric(r)) formatC(r, digits = 7) else r, "\n")
}
two <- function(m, a, b) { d <- expand.grid(x2 = c(a, b), x1 = 1:m)
  d$y <- 20 + d$x1 + 3 * d$x2 + ((d$x1 * 7 + ifelse(d$x2 == a, 0, 3)) %% 5 - 2) / 5; d }
A <- two(12, 0.2, 1.7); at <- data.frame(x1 = c(1.5, 2, 5.4, 7), x2 = 0.5)
cat("truth", 20 + at$x1 + 1.5, "\n")
fit("1 two doses deg 2", A, y ~ x1 + x2, at, span = 0.3, degree = 2)
fit("2 two doses deg 1", A, y ~ x1 + x2, at, span = 0.3, degree = 1)
fit("3 two doses parametric", A, y ~ x1 + x2, at, span = 0.3, degree = 2, parametric = "x2")
fit("4 two doses dropSquare", A, y ~ x1 + x2, at, span = 0.3, degree = 2, drop.square = "x2")
B <- two(10, 0, 1); at2 <- data.frame(x1 = c(5.3, 5.4, 5.45, 5.499), x2 = 0.1)
cat("truth", 20 + at2$x1 + 0.3, "\n")
fit("5 two neighbours deg 2", B, y ~ x1 + x2, at2, span = 0.15, degree = 2)
for (e in 10^-(1:9)) { C <- A; C$x2 <- C$x2 + e * ((C$x1 * 5) %% 7 - 3)
  fit(paste("6 jitter", e), C, y ~ x1 + x2, at, span = 0.3, degree = 1) }
D <- data.frame(x = rep(c(1, 2, 3, 5), each = 5)); D$y <- D$x^2 + 20 + rep(c(-0.2, 0.1, 0, 0.3, -0.1), 4)
fit("7 one predictor few x", D, y ~ x, data.frame(x = c(1, 1.4, 1.5, 2.5, 4, 5)), span = 0.5, degree = 2)
W <- A; W$w <- 1; W$w[c(5, 9)] <- 0
fit("8 rows of weight 0", W, y ~ x1 + x2, W[c(5, 9), ], span = 0.3, degree = 2, weights = W$w)
G <- expand.grid(x1 = c(0, 1, 2, 4), x2 = c(0, 10, 20, 40)); G <- rbind(G, G); G$y <- 30 + G$x1 + G$x2 / 10 + rep(c(0.3, -0.2, 0.1, -0.4, 0.2), length.out = 32)
at3 <- data.frame(x1 = c(0.5, 3, 1), x2 = c(5, 30, 15)); cat("truth", 30 + at3$x1 + at3$x2 / 10, "\n")
fit("9 grid of doses", G, y ~ x1 + x2, at3, span = 0.3, degree = 2)
E <- data.frame(x = 1:10, y = 20 + (1:10) + c(0.3, -0.2, 0.1, -0.4, 0.2)); far <- data.frame(x = c(20, 1e2, 1e3, 1e4, 1e5, 1e6))
fit("10 far from the data deg 1", E, y ~ x, far, span = 0.7, degree = 1)
