# survreg where a group is all censored (its coefficient goes to infinity): does R warn? (1.49.3, test/fix1493-triage.test.ts)
library(survival)
e <- data.frame(
  x1 = c(0.12, -1.58, -0.72, -0.96, 0.13, -0.34, -1.76, -0.1, 0.74, 0.36, -0.11, 0, 0.47, -1.95, -0.27),
  x2 = c(21.8, 18.1, 32.7, 23.1, 19.9, 19.9, 22, 25.5, 24.6, 32, 25.8, 25.4, 18.1, 22.6, 23.7),
  g = c("B", "B", "B", "B", "C", "C", "C", "D", "D", "D", "D", "D", "D", "A", "A"),
  time = c(5.58, 7.21, 8.42, 0.462, 4.07, 6.47, 6.95, 5.5, 5.73, 5.82, 7.76, 7.36, 7.78, 10.1, 7.19),
  status = c(1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 0, 0, 0))
f <- survreg(Surv(time, status) ~ x1 + x2 + g, e)
print(f$iter); print(f$loglik, digits = 12); print(f$coefficients, digits = 9); print(f$scale, digits = 9)
d <- data.frame(
  time = c(17.8, 20.3, 21, 23.5, 15, 29, 18, 2.1, 9.4, 8, 12.6, 19.7, 7, 7, 30, 8.5, 6.8, 6.6),
  status = c(0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0),
  x = c(1.1, 1.1, 2.7, 0.3, 0.7, -1.5, 1, 10, 0.6, 0.9, 1.2, -0.3, -0.6, -0.1, 0, -1.7, 80, 0.2),
  g = c("0", "1", "2", "0", "1", "s", "0", "1", "2", "0", "s", "s", "0", "1", "s", "0", "s", "2"))
h <- survreg(Surv(time, status) ~ x + g, d)
print(h$iter); print(h$loglik, digits = 12); print(h$coefficients, digits = 9); print(h$scale, digits = 9)
