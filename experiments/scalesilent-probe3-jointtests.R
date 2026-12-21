d <- data.frame(y=c(1.0029999999999999,2.7170000000000001,2.8370000000000002,326.5,3.653,NA), x=c(100000000.0000066,100000000.00000626,100000000.00000587,100000000.00000672,100000000.00000541,100000000.00000472), A=factor(c("a1","a2","a3","a1","a3","a1")), B=factor(c("b2","b2","b2","b1","b2","b1")))
suppressMessages(library(emmeans))
print(d)
for (e in c(0, 20, 40, 100)) { dd <- d; dd$y <- d$y * 2^e; dd$x <- d$x * 2^e; f <- lm(y ~ A * B + x, data = dd); cat("scale 2^", e, "\n"); print(as.data.frame(joint_tests(f, by = "B"))) }
