q <- function(e) tryCatch(suppressWarnings(suppressMessages(e)), error = function(z) { cat("ERR", conditionMessage(z), "\n"); NULL })
z <- function(v) (v - mean(v, na.rm = TRUE)) / sd(v, na.rm = TRUE)
g <- function(...) cat(format(c(...), digits = 9), "\n")
cat("\n## nls#2400006737 nls(logis)|fit|r-error|st#p factor # r#duc#d b#low 'minFacto\n")
d <- data.frame(
  x = c(9.4, 4.6, 7.7, 5.6, 0.9, 7.3, 6.7, 9.5, 1.9),
  y = c(31.32, 3.6, 7.311, 5.221, 0.2752, 6.85, 6.354, 7.899, 0.6121))
cat("nls(y ~ a / (1 + exp((b - x) / c)), data = d, start = list(a = 5.6, b = 5, c = 0.84))\nJS SSR 301.15409693255583 coef 158.61667528837623,14.079839199697036,2.309099930375714\n"); a <- q(nls(y ~ a / (1 + exp((b - x) / c)), data = d, start = list(a = 5.6, b = 5, c = 0.84))); if (!is.null(a)) g("R SSR", deviance(a), coef(a))
ss <- function(p) { v <- with(c(as.list(p), as.list(d)), sum((y - (a / (1 + exp((b - x) / c))))^2)); if (is.finite(v)) v else 1e300 }
st <- unlist(list(a = 5.6, b = 5, c = 0.84)); set.seed(1); b <- NULL; for (i in 1:60) { o <- optim(st * exp(rnorm(length(st), 0, if (i == 1) 0 else 1)), ss, control = list(maxit = 4000, reltol = 1e-14)); if (is.null(b) || o$value < b$value) b <- o }
g("best of 60 searches", b$value, b$par)
cat("\n## nls#2400009189 nls(logis)|fit|r-error|st#p factor # r#duc#d b#low 'minFacto\n")
d <- data.frame(
  x = c(9.8, 4.2, 4.9, 7.3, 0.7, 0.4, 7.7, 9.9),
  y = c(29.2, 2.7, 3.6, 6.7, 0.18, 0.15, 7.2, 7.9))
cat("nls(y ~ a / (1 + exp((b - x) / c)), data = d, start = list(a = 5.6, b = 5, c = 1.2))\nJS SSR 242.78314844598407 coef 44.381962440856995,10.63064208135304,2.0591839072476907\n"); a <- q(nls(y ~ a / (1 + exp((b - x) / c)), data = d, start = list(a = 5.6, b = 5, c = 1.2))); if (!is.null(a)) g("R SSR", deviance(a), coef(a))
ss <- function(p) { v <- with(c(as.list(p), as.list(d)), sum((y - (a / (1 + exp((b - x) / c))))^2)); if (is.finite(v)) v else 1e300 }
st <- unlist(list(a = 5.6, b = 5, c = 1.2)); set.seed(1); b <- NULL; for (i in 1:60) { o <- optim(st * exp(rnorm(length(st), 0, if (i == 1) 0 else 1)), ss, control = list(maxit = 4000, reltol = 1e-14)); if (is.null(b) || o$value < b$value) b <- o }
g("best of 60 searches", b$value, b$par)
cat("\n## nls#2400013777 nls(logis)|fit|r-error|st#p factor # r#duc#d b#low 'minFacto\n")
d <- data.frame(
  x = c(5.5, 1.9, 1.4, 5.8, 2.7, 7.7, 5.2, 1.7, 7.2, 3.1, 2.1, 1.8, 4.8, 4.7),
  y = c(19.38, 0.6437, 0.5208, 5.404, NA, 7.085, 4.069, 0.4587, 6.919, 1.206, 0.5405, 0.5444, 3.953, 3.58))
cat("nls(y ~ a / (1 + exp((b - x) / c)), data = d, start = list(a = 5.6, b = 5, c = 1.68))\nJS SSR 151.41091561833872 coef 8.93194770961104,4.838706496070699,0.1848623250866902\n"); a <- q(nls(y ~ a / (1 + exp((b - x) / c)), data = d, start = list(a = 5.6, b = 5, c = 1.68))); if (!is.null(a)) g("R SSR", deviance(a), coef(a))
ss <- function(p) { v <- with(c(as.list(p), as.list(d)), sum((y - (a / (1 + exp((b - x) / c))))^2)); if (is.finite(v)) v else 1e300 }
st <- unlist(list(a = 5.6, b = 5, c = 1.68)); set.seed(1); b <- NULL; for (i in 1:60) { o <- optim(st * exp(rnorm(length(st), 0, if (i == 1) 0 else 1)), ss, control = list(maxit = 4000, reltol = 1e-14)); if (is.null(b) || o$value < b$value) b <- o }
g("best of 60 searches", b$value, b$par)
cat("\n## nls#2400015729 nls(logis)|fit|r-error|st#p factor # r#duc#d b#low 'minFacto\n")
d <- data.frame(
  x = c(9.5, 7.8, 5.6, 3.8, 7.6, 1.3, 8.8, 9.7),
  y = c(30.34, 7.235, 4.445, 2.092, 7.262, 0.3458, 7.712, 7.962))
cat("nls(y ~ a / (1 + exp((b - x) / c)), data = d, start = list(a = 8, b = 7, c = 1.2))\nJS SSR 314.6827684727358 coef 214.2086812937677,15.274855327992782,2.310159380323951\n"); a <- q(nls(y ~ a / (1 + exp((b - x) / c)), data = d, start = list(a = 8, b = 7, c = 1.2))); if (!is.null(a)) g("R SSR", deviance(a), coef(a))
ss <- function(p) { v <- with(c(as.list(p), as.list(d)), sum((y - (a / (1 + exp((b - x) / c))))^2)); if (is.finite(v)) v else 1e300 }
st <- unlist(list(a = 8, b = 7, c = 1.2)); set.seed(1); b <- NULL; for (i in 1:60) { o <- optim(st * exp(rnorm(length(st), 0, if (i == 1) 0 else 1)), ss, control = list(maxit = 4000, reltol = 1e-14)); if (is.null(b) || o$value < b$value) b <- o }
g("best of 60 searches", b$value, b$par)
cat("\n## nls#2400035737 nls(logis)|fit|r-error|st#p factor # r#duc#d b#low 'minFacto\n")
d <- data.frame(
  x = c(4.9, 6.7, 5.8, 2.1, 7.7, 1.3, 7.9, NA),
  y = c(15.72, 6.563, 5.333, 0.7672, 7.081, 0.4424, 6.936, 7.635))
cat("nls(y ~ a / (1 + exp((b - x) / c)), data = d, start = list(a = 11.2, b = 7, c = 1.68))\nJS SSR 70.39877482044417 coef 8.326499097275327,2.6225429712611446,0.23132881166836303\n"); a <- q(nls(y ~ a / (1 + exp((b - x) / c)), data = d, start = list(a = 11.2, b = 7, c = 1.68))); if (!is.null(a)) g("R SSR", deviance(a), coef(a))
ss <- function(p) { v <- with(c(as.list(p), as.list(d)), sum((y - (a / (1 + exp((b - x) / c))))^2)); if (is.finite(v)) v else 1e300 }
st <- unlist(list(a = 11.2, b = 7, c = 1.68)); set.seed(1); b <- NULL; for (i in 1:60) { o <- optim(st * exp(rnorm(length(st), 0, if (i == 1) 0 else 1)), ss, control = list(maxit = 4000, reltol = 1e-14)); if (is.null(b) || o$value < b$value) b <- o }
g("best of 60 searches", b$value, b$par)
cat("\n## nls#2400012790 nls(exp)|fit|r-error|numb#r of it#rations #xc#d#d maximum of\n")
d <- data.frame(
  x = c(1.8, 4.2, 7.9, 2, 4.5, 4.2, 7.3, 6.5),
  y = c(12.07, 1.498, 0.3947, 2.53, 1.141, 1.202, 0.4976, 0.7967))
cat("nls(y ~ a * exp(-b * x), data = d, start = list(a = 3.5, b = 0.3))\nJS SSR 6.02881325210517 coef 15452051.028817335,7.81251627143294\n"); a <- q(nls(y ~ a * exp(-b * x), data = d, start = list(a = 3.5, b = 0.3))); if (!is.null(a)) g("R SSR", deviance(a), coef(a))
ss <- function(p) { v <- with(c(as.list(p), as.list(d)), sum((y - (a * exp(-b * x)))^2)); if (is.finite(v)) v else 1e300 }
st <- unlist(list(a = 3.5, b = 0.3)); set.seed(1); b <- NULL; for (i in 1:60) { o <- optim(st * exp(rnorm(length(st), 0, if (i == 1) 0 else 1)), ss, control = list(maxit = 4000, reltol = 1e-14)); if (is.null(b) || o$value < b$value) b <- o }
g("best of 60 searches", b$value, b$par)
cat("\n## nls#2400016726 nls(exp)|fit|r-error|numb#r of it#rations #xc#d#d maximum of\n")
d <- data.frame(
  x = c(9.4, 6.3, 6.7, 6.3, 2.8, 8.4, 4.9, 7.3),
  y = c(5.6, 0.21, 0.75, -0.029, 1.7, 0.56, 1.4, 0.82))
cat("nls(y ~ a * exp(-b * x), data = d, start = list(a = 5, b = 0.21))\nJS SSR 5.990308471770992 coef 1.084430851659659e-7,-1.888879829000834\n"); a <- q(nls(y ~ a * exp(-b * x), data = d, start = list(a = 5, b = 0.21))); if (!is.null(a)) g("R SSR", deviance(a), coef(a))
ss <- function(p) { v <- with(c(as.list(p), as.list(d)), sum((y - (a * exp(-b * x)))^2)); if (is.finite(v)) v else 1e300 }
st <- unlist(list(a = 5, b = 0.21)); set.seed(1); b <- NULL; for (i in 1:60) { o <- optim(st * exp(rnorm(length(st), 0, if (i == 1) 0 else 1)), ss, control = list(maxit = 4000, reltol = 1e-14)); if (is.null(b) || o$value < b$value) b <- o }
g("best of 60 searches", b$value, b$par)
cat("\n## nls#2400049421 nls(exp)|fit|r-error|numb#r of it#rations #xc#d#d maximum of\n")
d <- data.frame(
  x = c(0.8, 2, 5, 2.2, 5.1, 8.9, 4.2, 6.2, 1.6, 8.2, 3.6, 0.9, 7.7, 1.3, 9.2),
  y = c(16.4, 3, 0.79, 2.1, 0.63, 0.093, 1.4, NA, 3.1, -0.22, 1.6, 3.7, -0.15, 3.9, -0.93))
cat("nls(y ~ a * exp(-b * x), data = d, start = list(a = 7, b = 0.42))\nJS SSR 44.63721560537749 coef 2162326.2835846744,14.73752800046345\n"); a <- q(nls(y ~ a * exp(-b * x), data = d, start = list(a = 7, b = 0.42))); if (!is.null(a)) g("R SSR", deviance(a), coef(a))
ss <- function(p) { v <- with(c(as.list(p), as.list(d)), sum((y - (a * exp(-b * x)))^2)); if (is.finite(v)) v else 1e300 }
st <- unlist(list(a = 7, b = 0.42)); set.seed(1); b <- NULL; for (i in 1:60) { o <- optim(st * exp(rnorm(length(st), 0, if (i == 1) 0 else 1)), ss, control = list(maxit = 4000, reltol = 1e-14)); if (is.null(b) || o$value < b$value) b <- o }
g("best of 60 searches", b$value, b$par)
cat("\n## nls#2400071557 nls(exp)|fit|r-error|numb#r of it#rations #xc#d#d maximum of\n")
d <- data.frame(
  x = c(1.7, 10, 9.3, 4.5, 9.3, 7.2, 8.2, 1.9),
  y = c(11.08, 0.1132, 0.5677, 0.9717, -0.00106, 0.2036, 0.6153, 2.881))
cat("nls(y ~ a * exp(-b * x), data = d, start = list(a = 5, b = 0.21))\nJS SSR 1.699346454556308 coef 1039943.0697391854,6.735020502956777\n"); a <- q(nls(y ~ a * exp(-b * x), data = d, start = list(a = 5, b = 0.21))); if (!is.null(a)) g("R SSR", deviance(a), coef(a))
ss <- function(p) { v <- with(c(as.list(p), as.list(d)), sum((y - (a * exp(-b * x)))^2)); if (is.finite(v)) v else 1e300 }
st <- unlist(list(a = 5, b = 0.21)); set.seed(1); b <- NULL; for (i in 1:60) { o <- optim(st * exp(rnorm(length(st), 0, if (i == 1) 0 else 1)), ss, control = list(maxit = 4000, reltol = 1e-14)); if (is.null(b) || o$value < b$value) b <- o }
g("best of 60 searches", b$value, b$par)
cat("\n## nls#2400073040 nls(exp)|fit|r-error|numb#r of it#rations #xc#d#d maximum of\n")
d <- data.frame(
  x = c(0.6, 1.4, 1.3, 7.2, 2.6, NA, 3.4, 7.2, 4.1, 2.8, 1.7, 4.3, 4.3, 2.2, 0.8, 7.2, 2.7, 1.1, 3.9, 1.8, 7, 9, 3.5, 7.9, 3.9, 8.7, 8.6, 5.8, 9.8),
  y = c(16.8, 3.3, NA, 0.7, 2.3, 0.55, 1.6, 0.7, 1.4, 2.3, 3, 1.3, 1.4, 2.8, 3.9, 0.54, 2.2, 3.5, 1.7, 2.9, 0.47, 0.39, 2, 0.33, 1.5, 0.39, 0.43, 0.81, 0.31))
cat("nls(y ~ a * exp(-b * x), data = d, start = list(a = 3.5, b = 0.21))\nJS SSR 78.48152693846063 coef 309.6423227017824,4.912726922228871\n"); a <- q(nls(y ~ a * exp(-b * x), data = d, start = list(a = 3.5, b = 0.21))); if (!is.null(a)) g("R SSR", deviance(a), coef(a))
ss <- function(p) { v <- with(c(as.list(p), as.list(d)), sum((y - (a * exp(-b * x)))^2)); if (is.finite(v)) v else 1e300 }
st <- unlist(list(a = 3.5, b = 0.21)); set.seed(1); b <- NULL; for (i in 1:60) { o <- optim(st * exp(rnorm(length(st), 0, if (i == 1) 0 else 1)), ss, control = list(maxit = 4000, reltol = 1e-14)); if (is.null(b) || o$value < b$value) b <- o }
g("best of 60 searches", b$value, b$par)
cat("\n## nls#2400016565 nls(logis)|fit|js-error|Error: st#p factor r#duc#d b#low min\n")
d <- data.frame(
  x = c(3.4, 4.2, 1.1, 1.7, 0.9, 4.5, 1.1, 2.9),
  y = c(2.936, 1.957, 1.124, 0.3423, 0.7082, 2.176, 0.2718, 0.2927))
cat("nls(y ~ a / (1 + exp((b - x) / c)), data = d, start = list(a = 8, b = 7, c = 0.84))\nJS Error: step factor reduced below minFactor\n"); a <- q(nls(y ~ a / (1 + exp((b - x) / c)), data = d, start = list(a = 8, b = 7, c = 0.84))); if (!is.null(a)) g("R SSR", deviance(a), coef(a))
ss <- function(p) { v <- with(c(as.list(p), as.list(d)), sum((y - (a / (1 + exp((b - x) / c))))^2)); if (is.finite(v)) v else 1e300 }
st <- unlist(list(a = 8, b = 7, c = 0.84)); set.seed(1); b <- NULL; for (i in 1:60) { o <- optim(st * exp(rnorm(length(st), 0, if (i == 1) 0 else 1)), ss, control = list(maxit = 4000, reltol = 1e-14)); if (is.null(b) || o$value < b$value) b <- o }
g("best of 60 searches", b$value, b$par)
cat("\n## nls#2400025501 nls(logis)|fit|js-error|Error: st#p factor r#duc#d b#low min\n")
d <- data.frame(
  x = c(7.8, 4.1, 9.9, 9.7, 4, 1.8, 0.8, 3.5, 7.1, 3.7, 7.7, 9.6, 9.1, 3, 1.2, 0.4, 3.6),
  y = c(27.26, 2.146, 7.56, 8.088, 1.831, 0.1362, 0.4351, 1.467, 6.418, 2.209, 8.139, 9.182, 6.922, 1.242, 0.9648, 0.169, 1.783))
cat("nls(y ~ a / (1 + exp((b - x) / c)), data = d, start = list(a = 8, b = 7, c = 0.84))\nJS Error: step factor reduced below minFactor\n"); a <- q(nls(y ~ a / (1 + exp((b - x) / c)), data = d, start = list(a = 8, b = 7, c = 0.84))); if (!is.null(a)) g("R SSR", deviance(a), coef(a))
ss <- function(p) { v <- with(c(as.list(p), as.list(d)), sum((y - (a / (1 + exp((b - x) / c))))^2)); if (is.finite(v)) v else 1e300 }
st <- unlist(list(a = 8, b = 7, c = 0.84)); set.seed(1); b <- NULL; for (i in 1:60) { o <- optim(st * exp(rnorm(length(st), 0, if (i == 1) 0 else 1)), ss, control = list(maxit = 4000, reltol = 1e-14)); if (is.null(b) || o$value < b$value) b <- o }
g("best of 60 searches", b$value, b$par)
cat("\n## nls#2400025616 nls(logis)|fit|js-error|Error: st#p factor r#duc#d b#low min\n")
d <- data.frame(
  x = c(7.2, 5.7, 9.9, 6.3, 7.1, 8.5, 0.4, 9.7, 9.7),
  y = c(27.78, 4.483, 7.877, 5.205, 6.634, 9.448, -0.09098, 6.962, 6.979))
cat("nls(y ~ a / (1 + exp((b - x) / c)), data = d, start = list(a = 5.6, b = 7, c = 1.68))\nJS Error: step factor reduced below minFactor\n"); a <- q(nls(y ~ a / (1 + exp((b - x) / c)), data = d, start = list(a = 5.6, b = 7, c = 1.68))); if (!is.null(a)) g("R SSR", deviance(a), coef(a))
ss <- function(p) { v <- with(c(as.list(p), as.list(d)), sum((y - (a / (1 + exp((b - x) / c))))^2)); if (is.finite(v)) v else 1e300 }
st <- unlist(list(a = 5.6, b = 7, c = 1.68)); set.seed(1); b <- NULL; for (i in 1:60) { o <- optim(st * exp(rnorm(length(st), 0, if (i == 1) 0 else 1)), ss, control = list(maxit = 4000, reltol = 1e-14)); if (is.null(b) || o$value < b$value) b <- o }
g("best of 60 searches", b$value, b$par)
cat("\n## nls#2400025888 nls(logis)|fit|js-error|Error: st#p factor r#duc#d b#low min\n")
d <- data.frame(
  x = c(5.4, 9.4, 1.2, NA, 8.8, 4.5, 1.7, 5.2),
  y = c(18.59, 7.446, 0.1372, 1.262, 7.806, 3.193, 0.3623, 4.138))
cat("nls(y ~ a / (1 + exp((b - x) / c)), data = d, start = list(a = 5.6, b = 3.5, c = 1.68))\nJS Error: step factor reduced below minFactor\n"); a <- q(nls(y ~ a / (1 + exp((b - x) / c)), data = d, start = list(a = 5.6, b = 3.5, c = 1.68))); if (!is.null(a)) g("R SSR", deviance(a), coef(a))
ss <- function(p) { v <- with(c(as.list(p), as.list(d)), sum((y - (a / (1 + exp((b - x) / c))))^2)); if (is.finite(v)) v else 1e300 }
st <- unlist(list(a = 5.6, b = 3.5, c = 1.68)); set.seed(1); b <- NULL; for (i in 1:60) { o <- optim(st * exp(rnorm(length(st), 0, if (i == 1) 0 else 1)), ss, control = list(maxit = 4000, reltol = 1e-14)); if (is.null(b) || o$value < b$value) b <- o }
g("best of 60 searches", b$value, b$par)
cat("\n## nls#2400041299 nls(logis)|fit|js-error|Error: st#p factor r#duc#d b#low min\n")
d <- data.frame(
  x = c(4.4, 8.2, NA, 8.1, 1, 8.5, 0.3, 5.5, 4.8, 4.9, 8.7, 2.1, 7.7, 8.9, 0.9, 2.3, 4.7),
  y = c(11.6, 7.2, 3.8, 7.2, NA, 7.6, -0.06, NA, 3.5, 4, 7.6, 0.51, 7.1, 7.8, 0.34, 0.98, 3.5))
cat("nls(y ~ a / (1 + exp((b - x) / c)), data = d, start = list(a = 11.2, b = 7, c = 1.2))\nJS Error: step factor reduced below minFactor\n"); a <- q(nls(y ~ a / (1 + exp((b - x) / c)), data = d, start = list(a = 11.2, b = 7, c = 1.2))); if (!is.null(a)) g("R SSR", deviance(a), coef(a))
ss <- function(p) { v <- with(c(as.list(p), as.list(d)), sum((y - (a / (1 + exp((b - x) / c))))^2)); if (is.finite(v)) v else 1e300 }
st <- unlist(list(a = 11.2, b = 7, c = 1.2)); set.seed(1); b <- NULL; for (i in 1:60) { o <- optim(st * exp(rnorm(length(st), 0, if (i == 1) 0 else 1)), ss, control = list(maxit = 4000, reltol = 1e-14)); if (is.null(b) || o$value < b$value) b <- o }
g("best of 60 searches", b$value, b$par)
cat("\n## nls#2400029052 nls(logis)|summary|value|est\n")
d <- data.frame(
  x = c(3.6, 8.2, 3.8, 5.8, 7.9, 7.8, 1.4, 7.3),
  y = c(0.0000084, 0.000078, 0.000034, 0.000062, 0.000072, 0.000087, -8.5e-7, 0.00007))
cat("nls(y ~ a / (1 + exp((b - x) / c)), data = d, start = list(a = 0.00008, b = 7, c = 0.84))\nJS SSR 3.4952248797968154e-10 coef 0.00007380000026674441,3.8166252917493395,0.10555299078048745\n"); a <- q(nls(y ~ a / (1 + exp((b - x) / c)), data = d, start = list(a = 0.00008, b = 7, c = 0.84))); if (!is.null(a)) g("R SSR", deviance(a), coef(a))
ss <- function(p) { v <- with(c(as.list(p), as.list(d)), sum((y - (a / (1 + exp((b - x) / c))))^2)); if (is.finite(v)) v else 1e300 }
st <- unlist(list(a = 0.00008, b = 7, c = 0.84)); set.seed(1); b <- NULL; for (i in 1:60) { o <- optim(st * exp(rnorm(length(st), 0, if (i == 1) 0 else 1)), ss, control = list(maxit = 4000, reltol = 1e-14)); if (is.null(b) || o$value < b$value) b <- o }
g("best of 60 searches", b$value, b$par)
cat("\n## nls#2400088605 nls(logis)|summary|value|est\n")
d <- data.frame(
  x = c(5.3, 3, 2.2, 4.9, 3.2, 8.5, 7.4, 9.8),
  y = c(24.47, 0.3629, 1.386, 4.547, 1.74, 6.584, 5.854, 8.253))
cat("nls(y ~ a / (1 + exp((b - x) / c)), data = d, start = list(a = 11.2, b = 3.5, c = 1.2))\nJS SSR 272.92904586703884 coef 9.94162395268696,3.3839832795854026,0.11852384048427263\n"); a <- q(nls(y ~ a / (1 + exp((b - x) / c)), data = d, start = list(a = 11.2, b = 3.5, c = 1.2))); if (!is.null(a)) g("R SSR", deviance(a), coef(a))
ss <- function(p) { v <- with(c(as.list(p), as.list(d)), sum((y - (a / (1 + exp((b - x) / c))))^2)); if (is.finite(v)) v else 1e300 }
st <- unlist(list(a = 11.2, b = 3.5, c = 1.2)); set.seed(1); b <- NULL; for (i in 1:60) { o <- optim(st * exp(rnorm(length(st), 0, if (i == 1) 0 else 1)), ss, control = list(maxit = 4000, reltol = 1e-14)); if (is.null(b) || o$value < b$value) b <- o }
g("best of 60 searches", b$value, b$par)
cat("\n## nls#2400042089 nls(mm)|summary|value|est\n")
d <- data.frame(
  x = c(3.8, 9.4, 4.8, 0.2, 5.5, 3, 6.8, 5.2),
  y = c(0.0002692, 0.0000808, 0.00007117, 0.0000104, 0.00007171, 0.00005941, 0.0000761, 0.00007488))
cat("nls(y ~ a * x / (b + x), data = d, start = list(a = 0.00014, b = 2.8))\nJS SSR 3.253931125997999e-8 coef 0.00007192836290848318,-1.3164973519512544\n"); a <- q(nls(y ~ a * x / (b + x), data = d, start = list(a = 0.00014, b = 2.8))); if (!is.null(a)) g("R SSR", deviance(a), coef(a))
ss <- function(p) { v <- with(c(as.list(p), as.list(d)), sum((y - (a * x / (b + x)))^2)); if (is.finite(v)) v else 1e300 }
st <- unlist(list(a = 0.00014, b = 2.8)); set.seed(1); b <- NULL; for (i in 1:60) { o <- optim(st * exp(rnorm(length(st), 0, if (i == 1) 0 else 1)), ss, control = list(maxit = 4000, reltol = 1e-14)); if (is.null(b) || o$value < b$value) b <- o }
g("best of 60 searches", b$value, b$par)
cat("\n## nls#2400048544 nls(mm)|summary|value|est\n")
d <- data.frame(
  x = c(1.5, 6.8, NA, 0.3, 8.3, 4.7, 7.8, 5.6),
  y = c(15.52, 7.986, 7.541, 1.21, 7.509, 6.766, 7.807, 7.74))
cat("nls(y ~ a * x / (b + x), data = d, start = list(a = 14, b = 2.8))\nJS SSR 19.757955949871423 coef 5.883886525643659,-0.9540213557953549\n"); a <- q(nls(y ~ a * x / (b + x), data = d, start = list(a = 14, b = 2.8))); if (!is.null(a)) g("R SSR", deviance(a), coef(a))
ss <- function(p) { v <- with(c(as.list(p), as.list(d)), sum((y - (a * x / (b + x)))^2)); if (is.finite(v)) v else 1e300 }
st <- unlist(list(a = 14, b = 2.8)); set.seed(1); b <- NULL; for (i in 1:60) { o <- optim(st * exp(rnorm(length(st), 0, if (i == 1) 0 else 1)), ss, control = list(maxit = 4000, reltol = 1e-14)); if (is.null(b) || o$value < b$value) b <- o }
g("best of 60 searches", b$value, b$par)
cat("\n## nls#2400101724 nls(mm)|summary|value|est\n")
d <- data.frame(
  x = c(2.3, 0.4, 4.2, 7.8, 5.9, 2.4, 2.9, 9.7),
  y = c(21.2, 0.67, 6.7, 8.5, 7, 5, 7.4, 7.6))
cat("nls(y ~ a * x / (b + x), data = d, start = list(a = 7, b = 2))\nJS SSR 138.34576627214045 coef 4.4156175722788875,-1.5866753200475614\n"); a <- q(nls(y ~ a * x / (b + x), data = d, start = list(a = 7, b = 2))); if (!is.null(a)) g("R SSR", deviance(a), coef(a))
ss <- function(p) { v <- with(c(as.list(p), as.list(d)), sum((y - (a * x / (b + x)))^2)); if (is.finite(v)) v else 1e300 }
st <- unlist(list(a = 7, b = 2)); set.seed(1); b <- NULL; for (i in 1:60) { o <- optim(st * exp(rnorm(length(st), 0, if (i == 1) 0 else 1)), ss, control = list(maxit = 4000, reltol = 1e-14)); if (is.null(b) || o$value < b$value) b <- o }
g("best of 60 searches", b$value, b$par)
cat("\n## nls#2400066538 nls(logis)|fit|js-error|Error: singular gradi#nt: singular g\n")
d <- data.frame(
  x = c(6.3, 6.8, 8.3, 5.7, 9, 6.6, 3.4, 1.7),
  y = c(24.4, 6.6, 7.5, 5.1, 7.7, 6.3, 1.7, 0.66))
cat("nls(y ~ a / (1 + exp((b - x) / c)), data = d, start = list(a = 8, b = 3.5, c = 1.2))\nJS Error: singular gradient: singular gradient matrix; parameters are not locally identifiable\n"); a <- q(nls(y ~ a / (1 + exp((b - x) / c)), data = d, start = list(a = 8, b = 3.5, c = 1.2))); if (!is.null(a)) g("R SSR", deviance(a), coef(a))
ss <- function(p) { v <- with(c(as.list(p), as.list(d)), sum((y - (a / (1 + exp((b - x) / c))))^2)); if (is.finite(v)) v else 1e300 }
st <- unlist(list(a = 8, b = 3.5, c = 1.2)); set.seed(1); b <- NULL; for (i in 1:60) { o <- optim(st * exp(rnorm(length(st), 0, if (i == 1) 0 else 1)), ss, control = list(maxit = 4000, reltol = 1e-14)); if (is.null(b) || o$value < b$value) b <- o }
g("best of 60 searches", b$value, b$par)
cat("\n## nls#2400101046 nls(logis)|fit|js-error|Error: singular gradi#nt: singular g\n")
d <- data.frame(
  x = c(7.9, 7.2, 1.1, 1.7, 8.3, 8.3, 7.6, 6.2),
  y = c(34.72, 7.326, 0.3935, 1.148, 7.702, 6.878, 6.188, 6.341))
cat("nls(y ~ a / (1 + exp((b - x) / c)), data = d, start = list(a = 5.6, b = 3.5, c = 1.68))\nJS Error: singular gradient: singular gradient matrix; parameters are not locally identifiable\n"); a <- q(nls(y ~ a / (1 + exp((b - x) / c)), data = d, start = list(a = 5.6, b = 3.5, c = 1.68))); if (!is.null(a)) g("R SSR", deviance(a), coef(a))
ss <- function(p) { v <- with(c(as.list(p), as.list(d)), sum((y - (a / (1 + exp((b - x) / c))))^2)); if (is.finite(v)) v else 1e300 }
st <- unlist(list(a = 5.6, b = 3.5, c = 1.68)); set.seed(1); b <- NULL; for (i in 1:60) { o <- optim(st * exp(rnorm(length(st), 0, if (i == 1) 0 else 1)), ss, control = list(maxit = 4000, reltol = 1e-14)); if (is.null(b) || o$value < b$value) b <- o }
g("best of 60 searches", b$value, b$par)
cat("\n## nls#2400151804 nls(logis)|fit|js-error|Error: singular gradi#nt: singular g\n")
d <- data.frame(
  x = c(6.6, 7.1, 7.1, 5.2, 5.9, 7.6, 6.4, 3.7),
  y = c(24.74, 6.955, 6.648, 3.926, 5.508, 6.945, 6.298, 2.167))
cat("nls(y ~ a / (1 + exp((b - x) / c)), data = d, start = list(a = 5.6, b = 5, c = 1.68))\nJS Error: singular gradient: singular gradient matrix; parameters are not locally identifiable\n"); a <- q(nls(y ~ a / (1 + exp((b - x) / c)), data = d, start = list(a = 5.6, b = 5, c = 1.68))); if (!is.null(a)) g("R SSR", deviance(a), coef(a))
ss <- function(p) { v <- with(c(as.list(p), as.list(d)), sum((y - (a / (1 + exp((b - x) / c))))^2)); if (is.finite(v)) v else 1e300 }
st <- unlist(list(a = 5.6, b = 5, c = 1.68)); set.seed(1); b <- NULL; for (i in 1:60) { o <- optim(st * exp(rnorm(length(st), 0, if (i == 1) 0 else 1)), ss, control = list(maxit = 4000, reltol = 1e-14)); if (is.null(b) || o$value < b$value) b <- o }
g("best of 60 searches", b$value, b$par)
