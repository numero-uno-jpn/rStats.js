x <- c(100000,2.23,3.08,2.09,4.23,5.67,6.11,7.73,3.63,3.04,8.48,4.97,0.08,8.51,7.9,6.39,7.78,7.75,8.43,3.31,4.44,4.54,2.72,4.87,5.1,4.65,6.08,5.72,4.84,3.94,3.95,5.94,0.06,3.49,7.37,5.94,2.06,8.98,6.61,3.21,4.68,3.06,5.28)
z <- as.integer(strsplit("BABAABBBAABAABBBBBBAABAABABBBAABAABBABBABAB","")[[1]] == "B")
for (o in c(100000,10000,1000,300,100,50)) { x[1] <- o
 for (k in 1:2) { v <- if (k==1) x else x^2; w <- character(); f <- withCallingHandlers(glm(z ~ v, family=binomial), warning=function(e) { w <<- c(w, conditionMessage(e)); invokeRestart("muffleWarning") }); cat(o, k, format(deviance(f), digits=10), f$converged, f$iter, format(coef(f), digits=7), paste(w, collapse="; "), "\n") } }
