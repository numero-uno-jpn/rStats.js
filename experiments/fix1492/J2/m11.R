suppressMessages(library(netmeta))
d <- data.frame(t=c("A","B","A","C"), s=c(1,1,2,2), n=c(10,10,12,12), m=c(1,2,1.5,2.5), sd=c(0,1,1,1))
p <- pairwise(treat=t, n=n, mean=m, sd=sd, studlab=s, data=d, sm="MD")
print(data.frame(TE=p$TE, seTE=p$seTE, sd1=p$sd1, sd2=p$sd2))
