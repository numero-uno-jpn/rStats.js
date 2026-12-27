suppressMessages({library(lme4);library(splines)}); options(warn=-1,digits=8); set.seed(3)
d <- data.frame(g=rep(paste0("g",1:9),each=7), x=round(runif(63,0,4),2)); d$A <- factor(rep(c("a","b","c"),21)); d$y <- 3+.3*d$x+rep(rnorm(9),each=7)+rnorm(63); s <- d$x>.5 & d$A!="c"
h <- function(l,e) cat(l,"|", tryCatch(paste(format(as.numeric(unlist(e))),collapse=" "),error=function(e) paste("ERR",conditionMessage(e))),"\n")
for (t in c("poly(x,2)","ns(x,3)","bs(x,df=4)","scale(x)","scale(x,scale=FALSE)","log(x+1)")) { f <- as.formula(paste("y~",t,"+(1|g)")); 
 a <- lmer(f,d,subset=s); b <- lmer(f,d[s,]); h(paste(t,"subset"),fixef(a)); h(paste(t,"rows  "),fixef(b)); h("  fitted differ",max(abs(fitted(a)-fitted(b))))
 h("  predict new",predict(a,data.frame(x=c(1,2)),re.form=NA)) }
h("poly in random", getME(lmer(y~x+(scale(x)|g),d,subset=s),"theta")); h("rows", getME(lmer(y~x+(scale(x)|g),d[s,]),"theta"))
d$x[c(which(!s)[1])] <- NA
for (t in c("poly(x,2)","ns(x,3)","bs(x,df=4)","scale(x)")) { h(paste(t,"NA outside subset"),fixef(lmer(as.formula(paste("y~",t,"+(1|g)")),d,subset=s))) }
d$x[which(s)[2]] <- NA
for (t in c("poly(x,2)","ns(x,3)","scale(x)")) h(paste(t,"NA inside"),fixef(lmer(as.formula(paste("y~",t,"+(1|g)")),d,subset=s&!is.na(d$x))))
d$x[!is.na(d$x)&!s][1] <- -5; for (t in c("log(x)+scale(x)","scale(log(x))")) h(paste(t,"NaN outside"),fixef(lmer(as.formula(paste("y~",t,"+(1|g)")),d,subset=s)))
