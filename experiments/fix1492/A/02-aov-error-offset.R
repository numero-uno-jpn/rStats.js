id <- factor(rep(c("s0","s1","s2"), each=4)); B <- factor(rep(c("b0","b1","b2","b3"), 3))
y <- c(3,5,4,8,2,6,7,9,4,4,6,11); o <- c(0,9,1,7,3,3,8,2,5,1,0,4)
print(summary(aov(y ~ B + offset(o) + Error(id))))
z <- y - o
print(summary(aov(z ~ B + Error(id))))
