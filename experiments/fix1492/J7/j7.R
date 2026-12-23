# L1: does glm() find that date = 10000 year + 100 month + day depends on the others?
d <- data.frame(year=c(2016,2022,2023,2018,2021,2019,2016,2015), month=c(2,7,3,1,12,9,9,5),
                day=c(18,17,18,2,7,21,4,1), y=c(0,9,8,4,7,5,6,3))
d$date <- 10000*d$year + 100*d$month + d$day
f <- glm(y ~ year + month + day + date, data=d)
print(coef(f), digits=10); print(c(f$rank, f$df.residual)); print(deviance(f), digits=12)
set.seed(1); k <- 0
for (i in 1:100) { n <- 25
  e <- data.frame(year=sample(2000:2023,n,TRUE), month=sample(1:12,n,TRUE), day=sample(1:28,n,TRUE), y=rnorm(n))
  e$date <- 10000*e$year + 100*e$month + e$day
  k <- k + (glm(y ~ year + month + day + date, data=e)$rank != 4) }
print(k)
# RS1, RS4, RS5: loess with weights
set.seed(2); n <- 40; x <- seq(0, 10, length.out=n); y <- sin(x) + rnorm(n, 0, .3)
a <- loess(y ~ x, control=loess.control(surface="direct", statistics="exact"))
b <- loess(y ~ x, weights=rep(4,n), control=loess.control(surface="direct", statistics="exact"))
print(cbind(x, y), digits=17)
for (m in list(a, b)) { p <- predict(m, data.frame(x=c(3,5)), se=TRUE); print(p$se.fit, digits=12); print(p$residual.scale, digits=12); print(c(m$one.delta, m$two.delta, m$enp), digits=12) }
w <- rep(c(1,4,2,3), 10)
c1 <- loess(y ~ x, weights=w, span=1, control=loess.control(surface="direct", statistics="exact"))
c2 <- loess(y ~ x, weights=w, span=.5, control=loess.control(surface="direct", statistics="exact"))
for (m in list(c1, c2)) { p <- predict(m, data.frame(x=c(3,5)), se=TRUE); print(p$fit, digits=12); print(p$se.fit, digits=12); print(m$s, digits=12); print(c(m$one.delta, m$two.delta, m$enp), digits=12); print(c(sum(residuals(m)^2), sum(w*residuals(m)^2)), digits=12) }
print(anova(c1, c2), digits=12)
# RS7: enp.target with drop.square
print(loess(y ~ x, enp.target=4, drop.square="x")$pars$span, digits=12); print(loess(y ~ x, enp.target=4, degree=1)$pars$span, digits=12)
# RS2: a gross outlier in the symmetric family
set.seed(3); x <- 1:100; y <- sin(x/10) + rnorm(100, 0, .1); clean <- y; y[51] <- 99999
s <- loess(y ~ x, family="symmetric", span=.3); print(summary(abs(fitted(s) - sin(x/10))[-51]))
y[51] <- 1e9; s <- loess(y ~ x, family="symmetric", span=.3); print(summary(abs(fitted(s) - sin(x/10))[-51]))
