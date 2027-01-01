suppressMessages(library(lme4)); options(digits=9)
e <- data.frame(y=c(0,0,0,1,1,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0,1,0,1,0,0,0,0),A=c("a1","a2","a1","a2","a1","a2","a1","a2","a1","a2","a1","a2","a1","a2","a1","a2","a1","a2","a1","a2","a1","a2","a1","a2","a1","a2","a1"),S=c("s4","s0","s0","s3","s0","s1","s0","s2","s2","s0","s3","s2","s4","s2","s4","s4","s1","s2","s2","s0","s4","s0","s3","s4","s3","s1","s4"))
f <- glmer(y ~ A + (1 | S), e, family = binomial, nAGQ = 1, control = glmerControl(optimizer="bobyqa", tolPwrss=1e-13)); cat(1, "R without a3", sqrt(diag(as.matrix(vcov(f)))), logLik(f), "\n")
f <- glmer(y ~ A + (1 | S), e, family = binomial, nAGQ = 5, control = glmerControl(optimizer="bobyqa", tolPwrss=1e-13)); cat(5, "R without a3", sqrt(diag(as.matrix(vcov(f)))), logLik(f), "\n")
