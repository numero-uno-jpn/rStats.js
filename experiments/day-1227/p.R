for (z in list(c(10,.31,.9),c(13,.29,.8),c(20,.4,.9))) { p <- tryCatch(power.prop.test(n=z[1], p1=z[2], power=z[3], sig.level=.001)$p2, error=function(e) conditionMessage(e)); print(p, digits=15); if (is.numeric(p)) print(power.prop.test(n=z[1], p1=z[2], p2=p, sig.level=.001)$power, digits=12) }
print(power.prop.test(n=17, p1=.43, power=.8, sig.level=.001, alternative="one.sided")$p2, digits=15)
print(power.prop.test(n=10, p1=.31, p2=c(.9,.99,.999,1), sig.level=.001)$power, digits=12)
