# joint_tests with an interaction of a factor and a covariate, the covariate in other units
g <- c("g1","g2","g1","g3","g1","g3","g2","g0","g3","g3","g3","g3","g1"); h <- c("h0","h0","h0","h0","h0","h0","h0","h1","h0","h0","h1","h1","h0"); x <- c(4.53,6.68,6.69,4.54,4.09,5.74,4.44,4.18,5.65,4.94,6.75,4.66,6.24); y <- c(3.84,4.99,1.24,6.64,8.53,5.78,8.46,6.06,7.38,5.65,8.6,4,8.71); print(table(g, h))
for (k in c(1, 1e3, 1e6)) { z <- x * k; print(as.data.frame(emmeans::joint_tests(lm(y ~ g * z + h)))) }
g <- c("g3","g3","g1","g3","g3","g3","g0","g2","g0","g0","g1","g3","g1","g0","g0"); h <- c("h0","h0","h0","h1","h0","h1","h0","h0","h1","h1","h1","h1","h0","h1","h0"); x <- c(2,1.08,2.22,2.54,1.84,1.43,2.72,1.78,1.61,0.16,0.64,2.98,0.38,0.42,1.04); y <- c(5.66,8.64,4.9,8.91,3.28,7.36,1.77,7.13,7.65,2.11,6.55,8.62,5.83,9.39,2.68); print(table(g, h))
for (k in c(1, 1e3, 1e6)) { z <- x * k; print(as.data.frame(emmeans::joint_tests(lm(y ~ g * z + h)))) }
