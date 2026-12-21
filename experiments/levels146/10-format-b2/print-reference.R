# 1.46.0 (b2): R's printed output of the results that rStats.js's format() should lay out like R
# (rStats Studio's request: glm summary, forecast, cuminc, metainf/metacum with study labels, meta subgroups, trimfill
# with back-transformation; and the {rows, cols, values} tables of manova summary, ca, kmeans, cmdscale, isoMDS, sammon).
# Only the printed output of public calls is used (clean room).
options(width = 100)
suppressPackageStartupMessages({ library(forecast); library(cmprsk); library(meta); library(MASS); library(ca) })

cat("== 1 glm summary (binomial, a numeric and a factor term)\n")
d <- data.frame(y = c(0, 0, 1, 0, 1, 1, 0, 1, 1, 1),
                x = c(1.2, 0.8, 2.5, 3.1, 1.0, 2.2, 2.9, 3.5, 1.5, 2.0),
                g = factor(c("a", "b", "a", "b", "a", "b", "a", "b", "a", "b")))
fit <- glm(y ~ x + g, family = binomial, data = d)
print(summary(fit))
cat("-- with correlation = TRUE\n")
print(summary(fit, correlation = TRUE))

cat("== 2 forecast (Arima and ets)\n")
y <- ts(c(112, 118, 132, 129, 121, 135, 148, 148, 136, 119, 104, 118, 115, 126, 141, 135, 125, 149, 170, 170, 158, 133, 114, 140))
print(forecast(Arima(y, order = c(1, 0, 0)), h = 4))
print(forecast(ets(y, model = "ANN"), h = 4))
cat("-- level = 90 only\n")
print(forecast(Arima(y, order = c(1, 0, 0)), h = 3, level = 90))

cat("== 3 cuminc (two groups, two causes)\n")
ftime <- c(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14)
fstatus <- c(1, 2, 0, 1, 1, 2, 0, 1, 2, 1, 0, 1, 2, 1)
grp <- rep(c("A", "B"), 7)
print(cuminc(ftime, fstatus, grp))
cat("-- one group (no Gray test)\n")
print(cuminc(ftime, fstatus))

cat("== 4 metagen with study labels, metainf, metacum (sm = OR)\n")
TE <- c(-0.3, -0.1, -0.5, 0.1, -0.4); seTE <- c(0.2, 0.15, 0.25, 0.3, 0.18)
m <- metagen(TE, seTE, studlab = c("Smith 2001", "Jones 2003", "Lee 2005", "Kim 2008", "Ito 2010"), sm = "OR")
print(m)
print(metainf(m))
print(metacum(m))
cat("-- without study labels\n")
print(metainf(metagen(TE, seTE, sm = "OR")))

cat("== 5 subgroups\n")
print(update(m, subgroup = c("x", "x", "y", "y", "y")))

cat("== 6 trimfill (back-transformed and not)\n")
TE2 <- c(-0.6, -0.5, -0.4, -0.45, -0.2, -0.1, -0.7)
seTE2 <- c(0.10, 0.15, 0.20, 0.25, 0.30, 0.35, 0.40)
tf <- trimfill(metagen(TE2, seTE2, studlab = paste0("S", 1:7), sm = "OR"))
print(tf)
print(tf, backtransf = FALSE)
cat("-- sm = MD (no back-transformation)\n")
print(trimfill(metagen(TE2, seTE2, studlab = paste0("S", 1:7), sm = "MD")))

cat("== 7 manova summary\n")
dm <- data.frame(y1 = c(2.1, 2.5, 3.0, 3.3, 4.1, 4.4, 5.0, 5.2, 2.8, 3.9, 4.6, 3.1),
                 y2 = c(1.0, 1.4, 1.1, 2.0, 2.2, 2.6, 2.5, 3.1, 1.7, 2.3, 2.9, 1.2),
                 g = factor(rep(c("a", "b", "c"), each = 4)))
mv <- manova(cbind(y1, y2) ~ g, data = dm)
print(summary(mv))
print(summary(mv, test = "Wilks"))

cat("== 8 ca\n")
tab <- matrix(c(10, 5, 3, 4, 8, 6, 2, 7, 9, 5, 4, 6), 4, dimnames = list(paste0("r", 1:4), paste0("c", 1:3)))
print(ca(tab))
print(summary(ca(tab)))

cat("== 9 kmeans (fixed centres)\n")
xk <- cbind(c(1.0, 1.2, 0.8, 5.0, 5.3, 4.9, 9.0, 9.2, 8.8), c(2.0, 1.8, 2.2, 6.0, 6.1, 5.8, 1.0, 1.3, 0.9))
print(kmeans(xk, centers = xk[c(1, 4, 7), ]))

cat("== 10 cmdscale\n")
dmat <- dist(cbind(c(0, 1, 3, 4, 6), c(0, 2, 1, 3, 2)))
print(cmdscale(dmat, k = 2, eig = TRUE))

cat("== 11 isoMDS\n")
print(isoMDS(dmat, trace = FALSE))

cat("== 12 sammon\n")
print(sammon(dmat, trace = FALSE))
