# R's coxme does not merge close times (scalesilent-log.md 5): right-censored (part 1) and (start, stop] (part 2)
# part 1
suppressMessages(library(coxme))
set.seed(3)
n <- 40; S <- factor(rep(1:8, each = 5)); x <- round(rnorm(n), 2)
t0 <- round(rexp(n) * 2, 1); st <- rbinom(n, 1, 0.8)
# a time tied with the next event exactly, then nudged
k <- which(st == 1)[1:2]; t0[k[2]] <- t0[k[1]]
fit <- function(t) { f <- coxme(Surv(t, st) ~ x + (1 | S)); c(f$loglik, fixef(f)) }
show <- function(lab, t) cat(sprintf("%-28s", lab), format(fit(t), digits = 12), "\n")
show("exact tie", t0)
t1 <- t0; t1[k[2]] <- t0[k[1]] * (1 + 4 * .Machine$double.eps); show("tie + 4 ulp (relative)", t1)
t2 <- t0; t2[k[2]] <- t0[k[1]] + 1e-9; show("tie + 1e-9 (absolute)", t2)
t3 <- t0; t3[k[2]] <- t0[k[1]] + 1e-6; show("tie + 1e-6", t3)
show("all times * 1e-9", t0 * 1e-9)
show("tie+4ulp, times * 1e-9", t1 * 1e-9)
cat("coxph exact / +4ulp / +1e-9:", coxph(Surv(t0, st) ~ x)$loglik[2], coxph(Surv(t1, st) ~ x)$loglik[2], coxph(Surv(t2, st) ~ x)$loglik[2], "\n")
# part 2 (the data as rStats.js's test reads them)
suppressMessages(library(coxme))
x <- c(-0.84,1.38,-1.26,0.07,1.71,-0.6,-0.47,-0.64,-0.29,0.14,1.23,-0.8,-1.08,-0.16,-1.07,-0.14,-0.6,-2.18,0.24,-0.26,0.9,0.94,1.47,0.71,0.82,-0.29,1.42,1.5,-0.66,-0.85,0.32,1.11,2.22,1.22,1.48,0.95,-1.01,-2,-1.76,-0.14)
start <- c(1.9,1.6,0.4,0.2,0.9,0.1,1.9,1.6,0.6,1.2,1.4,0.7,0.4,0.8,0.6,1.6,0.5,1.3,0.9,0.9,1.9,1.4,1.1,1.8,1.7,0.8,0.6,1,0.9,0.6,0.4,1,1.5,0.6,0.9,0.8,0.9,0.2,1.2,0.4)
stop <- c(3.4,1.9,3.6,0.7,1.5,1.8,3.8,5.3,1.4,2.5,6.8,3.5,1.5,2.3,2.4,1.7,0.9,1.7,1.4,2.1,4.4,1.6,1.6,2.1,2.8,1.7,1.3,1.5,2,3.8,0.9,1.9,3.6,3.8,2,1.2,1.9,2.8,1.9,1)
st <- c(1,1,1,1,0,1,0,1,1,1,1,0,1,1,1,1,1,1,1,1,0,1,1,1,1,1,1,1,0,1,1,1,1,1,1,1,0,1,1,1)
S <- factor(c("1","1","1","1","1","2","2","2","2","2","3","3","3","3","3","4","4","4","4","4","5","5","5","5","5","6","6","6","6","6","7","7","7","7","7","8","8","8","8","8"))
e <- 1; o <- 8
fit <- function(a, b) { f <- coxme(Surv(a, b, st) ~ x + (1 | S)); c(f$loglik, fixef(f)) }
show <- function(lab, a, b) cat(sprintf("%-28s", lab), format(fit(a, b), digits = 12), "\n")
s0 <- start; s0[o] <- stop[e]; show("start(o) == stop(e)", s0, stop)
s1 <- s0; s1[o] <- stop[e] * (1 - 4 * .Machine$double.eps); show("start(o) = stop(e) - 4 ulp", s1, stop)
s2 <- s0; s2[o] <- stop[e] - 1e-9; show("start(o) = stop(e) - 1e-9", s2, stop)
show("== , * 2^-40", s0 * 2^-40, stop * 2^-40)
