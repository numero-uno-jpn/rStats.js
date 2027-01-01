options(digits=17,warn=-1);suppressMessages(library(survival))
d<-data.frame(x1=c(NA,32.3,45.6,53.1,45.6,65.3,41.7,61.6,55.3,48.2,52.8,61.4,67,45.5,25.7,17.9,46.1,35.6,44.3,41.6),x2=c(0.89,0.57,0.79,1.04,0.65,1.05,0.68,1.02,0.83,0.62,0.88,0.89,1.1,0.7,0.38,0.32,0.67,0.4,0.79,0.62),g=c("Group 2","Group 2","Group 2","Group 2","Group 2","Group 10","Group 10","Group 10","Group 10","group 1",NA,"group 1","group 1","group 1","Group 1","Group 1","Group 1","Group 1","Group 1","Group 1"),time=c(4.1,0.33,1.2,0.57,5.89,14.2,8.5,17,5.7,11.2,1.3,0.71,2,9.03,8.23,7.5,4.27,17,12,5.93),status=c(1,1,1,0,1,1,0,1,1,1,1,1,1,0,1,0,0,0,0,1))
cat("## coxZph#8301001302\n")
try({fit<-coxph(Surv(time, status) ~ x1 + g + x1:g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="identity",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(1.06,0.59,0.71,0.82,0.78,0.77,0.76,1,0.85,0.57,0.59,0.79,0.54,0.54,1.12,0.77,1.25,0.74,1.11,1.01),g=c("placebo","drug3","drug3","drug3","drug3","drug2","drug2","drug2","drug2","drug2","drug2","drug2","drug2","drug2","drug2","drug2","drug","drug","drug","drug"),time=c(0.184,6.4,1.47,1,2.58,13,7.4,8.05,7.85,10,21,12,5.7,31.4,0.167,0.461,6.84,6.5,0.99,7.7),status=c(0,0,0,1,1,0,1,1,0,1,1,1,1,0,1,1,1,1,1,1))
cat("## coxZph#8301002001\n")
try({fit<-coxph(Surv(time, status) ~ g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="rank",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(4,8,2,1,7,8,5,6,5,6,7,5,6,9,7,8,5,5,6,6,5,5,7,6,4,5,8,5,8,6),g=c("B","B","B","B","B","B","B","A","B","B","B","B","B","B","B","B","B","B","B","B","B","B","B","B","B","B","B","B","B","B"),time=c(10.8,24,10,5.7,17.8,11,10.5,1.5,7.9,20.1,30.1,3.79,12.9,24,7.03,30,1.7,1.15,17,4.4,19,23.7,13,15.7,12.5,8.61,2.2,5.79,5.79,23.2),status=c(0,1,1,1,1,0,0,1,1,1,1,0,1,0,1,1,1,0,0,1,1,1,0,0,1,1,1,1,1,0))
cat("## coxZph#8301002271\n")
try({fit<-coxph(Surv(time, status) ~ x1 + g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="log",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(0.2,1.39,-2.14,-0.41,0.16,0.34,1.49,0.36,0.05,-0.79,0.42,0.04,1.63,-0.94,0.61,-0.58,0.55,-0.2,0.91,-0.1,2.01,-0.43,0.27,0.06,-1.25,-0.67,-0.08,0.85,-1.8,0.59),x2=c(3.04,22.4,3.45,7.08,14.5,11.5,43.8,14.5,4.41,6,17.5,5.38,10,4.03,23.6,9.2,22.7,14.9,16,8.37,33.2,14,11.9,8.3,8.69,11.6,10.8,28.5,5.3,8.8),g=c("placebo","drug","drug2","drug3","drug3","drug2","drug3","drug2","drug2","drug3","placebo","drug3","drug2","drug2","drug3","drug3","drug3","drug2","drug3","drug3","drug2","drug3","drug3","drug3","drug3","drug3","drug3","drug3","drug3","drug2"),time=c(5.9,0.58,8.6,3.93,10.1,1.72,1.67,3.8,11.4,1.01,2.5,15.3,3.2,0.884,28.2,5.8,18,0.57,1.32,10,1.5,11,16.3,2.6,6.7,11,6.3,1.3,12.4,0.26),status=c(1,0,1,0,1,0,1,1,0,0,0,0,1,0,1,0,0,0,0,0,0,0,1,1,1,0,0,0,1,1))
cat("## coxZph#8301003131\n")
try({fit<-coxph(Surv(time, status) ~ x1 + x2 + g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(19743,19866,19476,19800,19752,19662,19591,19832,19616,19690,19725,19763,19475,19746,19736,19530,19844,19781,19786,19436),g=c("no","no","no","no","no","no","no","no","no","unknown","no","no","unknown","no","no","no","no","yes","no","no"),time=c(16,12.3,7,9.78,6.86,16.8,0.58,12,10.2,8.54,8.3,11,22.3,4.6,9.1,19.2,5.62,0.672,1.8,37),status=c(0,1,0,1,1,1,1,1,1,1,0,1,1,0,1,1,0,0,0,1))
cat("## coxZph#8301003295\n")
try({fit<-coxph(Surv(time, status) ~ g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="log",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(4,6,4,7,4,3,2,1,5,4,2,4,5,4,5,3,2,5,4,4,4,3,5,3),g=c("10","1","1","1","2","2","2","2","2","2","2","2","2","9","9","9","9","9","9","9","9","9","9","9"),time=c(0.517,15,2.09,12,3.7,11.8,6.3,2.2,20.4,6.8,4.92,2,13,8.2,7,6.89,7.2,1.8,3.3,6,1.1,0.531,6.98,3.5),status=c(1,1,0,1,0,1,1,0,1,0,1,0,0,1,1,1,1,1,1,0,0,1,1,1))
cat("## coxZph#8301003868\n")
try({fit<-coxph(Surv(time, status) ~ x1 + g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(-0.59,-1.35,0.27,1.46,0.08,-1.19,-0.04,0.22,-0.4,-0.02,-1.72,-0.71,1.01,-0.43,-1.83,0.03,0.12,0.06,-0.2,-0.49),g=c("no","unknown","unknown","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes"),time=c(0.319,1.68,5.3,6.88,17.8,2.8,12.2,1.2,9.79,6.7,7.7,8.24,2.25,4.3,4.1,4.3,8.6,6.1,17,11.6),status=c(1,1,1,1,1,0,0,1,0,1,1,0,1,1,1,1,1,1,0,1))
cat("## coxZph#8301004440\n")
try({fit<-coxph(Surv(time, status) ~ x1 + g + g:x1, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="identity",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(7,4,7,8,9,6,5,5,6,5,5,2,9,10,6,5,8,4,2,2),g=c(0,0,0,2,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0),time=c(3,0.961,3.57,0.83,8.1,6.8,2.9,5.7,6.8,5.6,4.7,9.2,3.18,2.51,4.44,9.5,4.95,2.6,1.79,3),status=c(1,0,1,0,1,1,1,0,1,1,1,1,0,1,0,1,1,0,0,0))
cat("## coxZph#8301004643\n")
try({fit<-coxph(Surv(time, status) ~ x1 + factor(g) + I(x1^2), data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="log",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(0.98,1.02,0.85,1.1,0.64,1.08,0.98,0.97,0.65,1.04,0.55,0.74,0.8,0.87,NA,0.51,1.1,0.79,0.71,0.73),x2=c(37.4,37.5,36.7,37.8,36.8,37.5,37,37.1,36,37.7,36.6,36.7,36.7,37.1,36.3,36.7,37.1,36.9,36.5,36.3),g=c("drug","drug3","drug3","drug3","drug2","drug2","drug2","drug2","drug2","drug2","drug2","drug2","placebo","placebo","placebo","placebo","placebo","placebo","placebo","placebo"),time=c(0.818,5.1,6.4,2.33,5.85,4.05,49,10,14.3,19.8,6.3,22.5,7.17,6.2,28.3,6.1,16.1,2.2,17,13),status=c(1,1,1,1,1,1,1,1,1,0,1,1,1,1,0,0,1,1,1,1))
cat("## coxZph#8301005802\n")
try({fit<-coxph(Surv(time, status) ~ x2 + g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(-2.76,0.06,-0.74,-0.23,-0.1,0.06,2.7,0.24,-0.1,-0.36,-0.65,0.21,-1.38,-0.55,0.99,0.42,-0.38,0.58,1.71,-0.53,-1.35,-0.43,0,0.13,1.75,-0.46,0.79),x2=c(27.2,18.9,26.6,26.8,26.7,23.4,26.1,22.7,28,32.4,27.1,25.6,27.2,21.6,24.3,19.9,28,22.5,29.4,27.3,32.7,20.1,28.4,23.7,24.7,23,26.5),g=c("no","unknown","no","no","no","unknown","unknown","no","no","no","no","no","no","no","no","no","no","yes","unknown","unknown","no","no","unknown","unknown","no","no","no"),time=c(9.6,9.14,4.9,8.32,5.6,3.62,2,9.06,2.6,14.4,12.2,1.6,4.5,0.54,4.1,1.72,3,1.52,4.9,9.1,8.62,7.1,9.71,6,1.2,4.5,4.66),status=c(0,0,1,0,0,1,0,1,1,1,1,1,0,0,1,1,1,1,1,0,1,0,0,1,0,1,1))
cat("## coxZph#8301005977\n")
try({fit<-coxph(Surv(time, status) ~ g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(3e-7,4e-7,2e-7,4e-7,4e-7,4e-7,4e-7,2e-7,3e-7,4e-7,2e-7,2e-7,3e-7,4e-7,2e-7,5e-7,2e-7,2e-7,2e-7,3e-7),g=c("no","other","other","other","yes","yes","yes","yes","yes","yes","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown"),time=c(1.7,18,0.577,25.1,5.2,14,22.8,1.88,9.1,5.4,7.2,0.662,2.14,5.54,23.5,11.4,2.8,5.32,2.57,3.7),status=c(0,1,1,1,1,1,1,1,1,0,1,0,1,1,0,0,1,0,1,1))
cat("## coxZph#8301006092\n")
try({fit<-coxph(Surv(time, status) ~ x1 + g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(1510000000000,390000000000,-20000000000,-136000000000000,1510000000000,-880000000000,990000000000,860000000000,-140000000000,-2050000000000,-830000000000,320000000000,900000000000,-1590000000000,1630000000000,520000000000,940000000000,120000000000,-400000000000,50000000000),g=c("unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","yes","unknown","unknown","yes","unknown","no","other","yes","yes","yes","unknown","yes"),time=c(7.28,5.86,1.3,24,10.4,3.72,11.4,2.4,7.28,5.78,10.1,4.68,8.8,0.759,12,2.6,2.72,6.78,11,4.61),status=c(0,1,1,1,0,1,0,0,1,1,1,1,1,1,1,0,0,1,1,0))
cat("## coxZph#8301006560\n")
try({fit<-coxph(Surv(time, status) ~ g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="log",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(36.1,37.1,36.2,36.6,37.6,36.7,37.1,36.9,37.1,36.3,36.9,36.5,37.4,37,36.3,35.9,36.8,37.3,36.7,37.4,36.8,36.4,37.2,36.7,36.6,37.3,36.6,36.7,36.3,37.6,37.3,37.6,36.4,36.2,37.1,36.8,36.2,37.2,36.4,37,36.4,36.7,36.2,37,36.1,37,36.5,37.1,36.6,36.6,36.6,37.2,36.6,36.2),g=c("unknown","unknown","unknown","unknown","no","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","yes","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown"),time=c(8.96,0.19,10.5,26.3,0.7,7.27,6.1,4.99,1,6.98,16,14,1.16,14,16.3,34,9.05,2.5,9.15,2.67,2.6,8.44,4.7,16,12.3,5.06,5.3,5.6,9.5,4.7,2.3,1.4,20.6,4.94,2.3,2.96,1.63,4.2,10.8,0.13,4.7,6.55,4.97,10,12.5,5.2,6.6,1.49,16.1,4,9.3,3,17,25.6),status=c(1,0,1,1,1,0,0,0,1,1,1,0,1,1,1,1,1,0,1,1,1,1,0,0,1,0,0,1,0,1,1,1,1,1,1,0,1,1,0,1,1,1,0,1,1,0,1,1,0,1,0,1,0,0))
cat("## coxZph#8301007101\n")
try({fit<-coxph(Surv(time, status) ~ x1 + g + I(x1^2), data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(37.2,35.7,37.3,37.1,36.5,36.9,37.1,36.4,37,37.5,36,38,36.1,36.9,37.1,36.6,36.9,37.2,36.5,37.3,37.8,37.2,36.9,36.5,36.7,36.2,36.8,36.2,36.3),x2=c(2011,2008,2002,2002,2001,2005,2014,2013,2002,2012,2010,2005,1999,2009,2007,2004,1999,2013,2001,2001,2010,1997,2001,2002,2005,2001,2002,2008,2000),g=c("drug","placebo","placebo","drug","drug","drug","drug","placebo","drug","drug","placebo","placebo","placebo","drug2","placebo","placebo","placebo","placebo","placebo","drug","placebo","placebo","placebo","placebo","drug","placebo","drug","placebo","drug2"),time=c(21.1,8.52,9.62,20,3.51,12,11.2,3.5,5.6,5.96,7.1,5.64,2.17,2.8,14.6,6.78,21,19,10,22,64,22.1,9.1,3.5,11,4.4,4.7,4.15,3),status=c(1,1,0,1,1,0,1,1,0,1,1,0,0,0,1,1,0,0,1,0,1,1,1,0,1,1,1,1,1))
cat("## coxZph#8301007252\n")
try({fit<-coxph(Surv(time, status) ~ x2 + g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="identity",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(1.3,2.3000000000000003,1.5,2.2,3.1,1.9000000000000001,1.8,2,1.6,2.3000000000000003,1.4000000000000001,2.4000000000000004,2.1,1.8,2,1.8,1.4000000000000001,2.9000000000000004,1.6,2.1,1.3),x2=c(113,135,119,113,145,113,126,134,107,143,117,138,132,125,126,113,120,114,126,106,141),g=c("unknown","yes","yes","other","other","other","other","other","no","no","no","no","no","no","no","no","no","no","no","no","no"),time=c(0.797,18,7.4,7.3,5.83,2.91,2.8,2.2,8,22.2,13,32.7,36,6.4,41,14.8,3.15,3.61,4.7,8.45,1.1),status=c(1,1,0,1,1,1,0,1,1,1,1,1,1,1,1,0,1,1,0,1,1))
cat("## coxZph#8301007750\n")
try({fit<-coxph(Surv(time, status) ~ g, data = d, ties = "breslow", x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="breslow");z<-cox.zph(f2,transform="rank",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(0.0000083,0.0000065,0.0000104,NA,0.0000056,0.0000079,0.0000094,0.0000066,0.0000065,0.0000101,0.0000109,0.000005,0.0000072,0.0000073,0.0000075,0.0000058,0.0000088,0.0000098,0.0000103,0.0000071,0.0000065,0.0000087,0.0000078,0.0000071,0.0000074,0.0000073,0.0000057,0.0000073,0.0000065,0.0000078),g=c("low","mid","high","high","low","control","low","mid","low","low","low","mid","high","mid","mid","low","high","low","low","high","mid","high","high","mid","mid","low","mid","high","low","control"),time=c(5.49,7.8,5.95,NA,1.09,0.848,3.12,NA,12.2,4.02,6.4,9.7,1.17,2.99,18.8,7.8,5,2.8,11,5.14,1.1,NA,3.4,7.5,8.21,2.9,4.2,11.4,11,0.4),status=c(1,1,1,1,1,1,1,1,1,0,0,1,0,0,1,1,1,NA,1,1,0,0,0,0,1,1,1,0,0,0))
cat("## coxZph#8301008020\n")
try({fit<-coxph(Surv(time, status) ~ g, data = d, ties = "breslow", x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="breslow");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(19702,19648,19739,19626,19579,19617,19628,19577,19751,19746,19679,19928,19744,19672,19819,19729,19747,19572,19769,19624,19771),x2=c(118,160,99,115,106,135,121,113,121,121,111,120,131,121,141,115,111,113,139,94,127),g=c(2,10,2,2,2,100,2,100,100,9,9,100,9,2,9,2,9,2,100,100,2),time=c(15.2,0.18,3.4,2.17,14.4,3.7,8.55,9.1,17.7,3.4,6.81,40.9,0.68,11,13,14,1.33,2.8,0.74,32,14),status=c(1,1,1,1,1,1,1,0,1,0,1,1,0,1,0,1,1,0,1,0,0))
cat("## coxZph#8301008568\n")
try({fit<-coxph(Surv(time, status) ~ x1 + x2 + factor(g), data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(132,96,144,104,130,112,139,133,132,114,146,130,131,89,109,112,111,109,127,142),x2=c(7,3,10,5,7,5,9,6,8,3,5,8,7,3,6,5,6,4,7,10),g=c("low","control","control","control","control","low","control","control","low","low","low","low","control","control","low","low","control","control","control","mid"),time=c(3.8,9.25,3.1,13,12,14,6.9,8.9,3.61,7.78,0.0974,2.27,8.9,7.9,8.6,9.5,5.44,23,7.78,0.25),status=c(1,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0))
cat("## coxZph#8301008805\n")
try({fit<-coxph(Surv(time, status) ~ x1 + x2 + g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(6,7.3,6.8,5.8,5.5,6.7,8,4.8,7.2,6.7,5.2,10.8,5.8,7.7,8,7.4,7.6,5.8,7.2,7.8,5.4,7,6.7,8.1,8),g=c("no","no","no","no","no","no","no","no","no","no","no","no","no","no","no","no","no",NA,"yes","no","no","no","no","no","no"),time=c(3.82,0.83,8.99,11,2.8,12.5,4.03,0.58,NA,5.61,1.9,12,NA,13.2,8.5,NA,5.18,10.5,1.2,2.6,5.09,8.1,11.9,5.66,2.6),status=c(1,1,1,1,1,0,0,0,1,1,0,0,0,1,1,1,1,0,0,1,0,1,1,1,0))
cat("## coxZph#8301009557\n")
try({fit<-coxph(Surv(time, status) ~ x1 + g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(281,233,306,208,236,390,271,276,250,305,245,NA,239,212,299,262,162,259,129,203),g=c("high","high","high","high","high","low","low","low","low","low","low","mid","mid","mid","mid","control","control","control","control","control"),time=c(6.3,0.561,6.5,3.7,1.4,NA,0.94,9.6,2.22,25,11,18,0.793,2.96,3.03,6.14,NA,7.89,2.33,1.13),status=c(1,1,1,1,1,1,1,1,1,1,1,1,0,1,0,1,1,1,1,1))
cat("## coxZph#8301010073\n")
try({fit<-coxph(Surv(time, status) ~ x1 + g + g:x1, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(8.65e-8,3.61e-8,3.6e-8,8.64e-8,3.7e-8,3.71e-8,8.82e-8,3.65e-8,3.67e-8,8.73e-8,3.65e-8,3.74e-8,8.76e-8,3.65e-8,3.6e-8,8.55e-8,3.72e-8,3.68e-8,8.64e-8,3.62e-8,3.68e-8,8.75e-8,3.62e-8),x2=c(25,15.4,23.2,24.2,23.2,25.3,24,30.6,26.8,28.7,20.4,21.2,25.3,31.9,21.9,24.7,26,21.7,27.1,20.4,24.2,23.4,28.2),g=c("yes","yes","unknown","yes","other","yes","yes","yes","no","unknown","yes","no","no","yes","yes","yes","no","no","no","yes","no","yes","yes"),time=c(6.41,2.8,6.3,1.5,0.62,12.9,10.3,7.09,6.3,7.2,7.57,8.5,1.98,3.3,10.3,3.4,0.128,4.4,8.6,8.35,8.45,1.8,9.59),status=c(1,1,1,1,1,0,1,1,0,0,1,1,1,1,0,1,0,0,1,0,1,0,1))
cat("## coxZph#8301010587\n")
try({fit<-coxph(Surv(time, status) ~ g, data = d, ties = "breslow", x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="breslow");z<-cox.zph(f2,transform="identity",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(1,2,3,2,2,2,2,2,2,2,3,2,2,3,2,2,2,2,2,1),x2=c(4,5,4,3,2,5,4,4,4,2,5,5,5,4,3,1,4,4,4,5),g=c("A","B","A","A","C","A","A","A","A","A","A","A","A","A","A","A","A","A","A","A"),time=c(11.5,0.31,5.5,2.2,0.348,4.6,11.8,8.4,5.2,14.2,4.8,3.6,9.3,3.55,9.7,7.75,7.91,6.6,9.09,4.2),status=c(1,1,1,1,1,1,0,1,1,1,1,1,0,0,1,0,0,1,0,0))
cat("## coxZph#8301011092\n")
try({fit<-coxph(Surv(time, status) ~ log(x1) + x2 + g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(19810,19939,19822,19691,19821,19641,19697,19797,19486,19849,19884,19681,19680,19602,19587,19645,19815,19686,19867,19597,19802,19759,19682,19392,19664,19869,19578,19738,19714,19415,19761,19785,19840,19870,19737,19516,19686,19700,19995,19630,19691,19485,19708,19787,19835,19509,19823,19642,19770,19626,19651,19669,19606),x2=c(22.8,19.4,21.4,20.8,25.6,27.6,26.5,25.3,22.3,29.8,27.2,30.2,19.8,26.3,22.7,29.9,25,28.6,26.9,20.2,26.3,21.6,20.8,19,31.6,32.2,26.8,27.8,27,25.3,27.5,26.4,18.1,32.6,16.6,22.8,31.6,20.4,28.5,17.6,23.7,23.8,33.9,24.4,24.5,22.3,19.7,20.7,24.2,22.7,28.8,28,23.2),g=c("b-a","a","a","a","a","a","b-a","b-a","b-a","a","b-a","b-a","a","b-a","b-a","b-a","a","b-a","a","a","b-a","a","b-a","a","b-a","b-a","b-a","a","a","a","a-b","b-a","a","b-a","b-a","a","a","a","a","b-a","a","b-a","b-a","a","a","b-a","a","a","a","b-a","b","a","a"),time=c(1.7,1.22,8.87,11,0.916,9.1,17,7,21,2.78,3.12,6.6,8.2,9.41,23,4.3,0.549,4.8,5.95,11.1,5.19,14,2.04,2.7,11.5,12,20,0.39,15.2,11.9,0.42,4.6,8.23,4.85,10,8.75,21.6,17,11.3,19,19.8,19.4,12.6,1.54,3.9,30,18,24,15.3,11,4.12,1.9,14),status=c(0,0,1,1,1,1,1,1,0,1,0,0,1,1,1,1,0,1,1,0,1,1,1,0,1,0,1,0,1,1,1,1,1,1,1,1,1,1,1,1,0,1,0,0,0,1,0,0,1,1,1,1,1))
cat("## coxZph#8302000168\n")
try({fit<-coxph(Surv(time, status) ~ x1 + x2 + g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(41.4,17.7,10.7,5.79,2.67,0.837,12.6,10.9,30.8,34.7,12.2,8.09,7.01,2.94,7.88,9.6,25.8,4.69,11,7.71,3.89,7.41,7.42),g=c("C","A","C","C","A","C","A","C","A","B","A","C","C","A","C","A","C","A","C","C","A","A","C"),time=c(5.11,2.8,4.5,12.5,2.94,2.27,8.77,8.3,10.1,1.8,21.1,7.7,5.7,5.6,22.3,6.6,1.3,9.53,3.8,2.91,8.4,13.9,3.07),status=c(0,0,0,1,1,1,1,1,1,1,0,0,1,0,0,0,0,0,1,1,0,0,1))
cat("## coxZph#8302000808\n")
try({fit<-coxph(Surv(time, status) ~ x1 + g, data = d, ties = "breslow", x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="breslow");z<-cox.zph(f2,transform="rank",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(100144,100108,100096,100136,100134,100117,100118,100126,100119,100152,100141,100125,100112,100109,100149,100149,100135,100120,100117,100099),g=c("A","B","B","B","B","B","B","B","B","B","B","B","B","B","B","B","B","B","B","B"),time=c(0.465,4.38,8.81,2.44,2.92,1.54,4.8,1.7,16,8.8,3.13,5.97,0.71,2.44,9.7,5.23,0.71,1.91,5.8,5.03),status=c(1,0,1,0,0,1,0,0,1,1,1,1,1,1,1,1,1,1,0,1))
cat("## coxZph#8302001373\n")
try({fit<-coxph(Surv(time, status) ~ x1 + g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="log",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(219,297,323,209,368,346,256,223,230,205,162,171,151,262,319,247,341,295,288,219,311,149,296),x2=c(25.6,14.8,27.5,20.2,29.1,31.8,26.4,33.9,25.2,22.5,22,24.2,21.8,33,18.7,24.4,27,26.5,27.7,16.5,29.1,21.9,20.3),g=c("drug","placebo","drug","drug","placebo","drug2","placebo","placebo","placebo","drug","placebo","placebo","placebo","drug","drug","drug","drug","placebo","placebo","placebo","placebo","drug","placebo"),time=c(12.3,1.1,1.2,7.65,8.54,0.21,7.5,46.9,2.46,6.2,3,10.2,6.6,12.5,2.43,3,1.7,4.58,10.6,4.8,7.6,4,2.23),status=c(0,0,0,1,1,1,1,0,1,0,1,0,1,1,1,0,1,0,1,0,1,1,0))
cat("## coxZph#8302001981\n")
try({fit<-coxph(Surv(time, status) ~ x1 + x2 + g + I(x1^2), data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="identity",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(1.18,-0.91,0.47,0.9,-0.14,-1.2,0.37,-1.4,0.05,1.44,-0.03,-1.63,0.24,1.07,-1.58,-0.65,0.17,0.62,-2.21,-1.18,-0.44,0.72,1.23,1.19),x2=c(273,279,206,180,232,301,308,200,277,207,258,267,319,287,199,10263,182,244,239,341,364,289,238,298),g=c("low","control","low","control","control","control","low","control","low","control","low","control","low","control","low","control","control","low","mid","control","low","control","control","control"),time=c(8.96,5.6,4.45,23,9.27,0.9,7.2,4.32,4.1,1.4,0.82,1.3,5,0.62,3.2,8.3,9.4,9.73,0.045,6.62,3.8,5.35,7.96,18.4),status=c(0,1,1,0,1,1,1,1,1,0,1,1,1,0,0,1,1,0,1,1,0,1,1,0))
cat("## coxZph#8302002554\n")
try({fit<-coxph(Surv(time, status) ~ x1 + g, data = d, ties = "breslow", x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="breslow");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(53,3,4,55,4,2,54,3,5,52,3,5,53,4,5,54,4,3,55,6,4),g=c("control","control","mid","low","mid","control","mid","control","mid","mid","control","mid","control","mid","control","mid","low","mid","control","mid","mid"),time=c(4.53,6.3,5.5,2,13.8,9.07,20.4,9.1,13.9,5.99,8.9,3.34,8.6,5.7,5,0.419,2.58,2.89,8.7,5.91,21.8),status=c(1,1,1,1,0,0,0,0,1,0,0,0,0,1,1,0,0,1,1,1,1))
cat("## coxZph#8302003251\n")
try({fit<-coxph(Surv(time, status) ~ x1 + g + g:x1, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(19637,19632,19438,19830,19688,19658,19842,19626,19866,19540,19656,19642,19590,19566,19798,19780,19766,19707,19724,19720,19746,19707,19605,19777,19682,19646,19719,19672,19696,19709,19603,19869,19733,19830,19714,19654,19539,19759,19710,19566,19619,19875,19790,19577,19775,19781,19683,19674,19520,19924),g=c("no","no","no","no","no","yes","no","no","no","yes","no","no","unknown","no","yes","no","yes","no","no","no","yes","yes","yes","yes","yes","yes","no","no","yes","no","no","no","no","no","yes","yes","yes","no","no","yes","yes","yes","no","no","no","yes","yes","unknown","yes","no"),time=c(3.04,5,2.9,7.99,4.4,9.8,2.58,6.63,9.27,1.3,5.5,2.26,2.6,1.7,28.6,11.6,18.6,7.17,24,10.1,1.66,22,2,2.7,9.01,15.1,13.9,4.25,16,18.2,23.8,33,3.1,9.39,20,3.73,14.5,2.91,15,1.6,16,55,3.2,3.99,11,11,7.3,1.55,5.26,17),status=c(0,0,1,1,1,0,1,1,1,1,1,0,1,0,1,0,0,0,1,0,1,1,0,0,1,1,1,0,1,0,1,1,0,0,0,0,1,1,1,1,0,1,1,1,1,1,0,0,1,1))
cat("## coxZph#8302003878\n")
try({fit<-coxph(Surv(time, status) ~ x1 + g + g:x1, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="rank",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(0.000004,0.000007,0.000007,0.000007,0.000005,0.000005,0.000003,0.000009,0.000007,0.000005,0.000004,0.000004,0.000005,0.000006,0.000006,0.000006,0.000007,0.00001,0.000005,0.000006),g=c("A","A","C","C","C","C","B","B","B","B","B","B","B","B","B","B","B","B","B","B"),time=c(1.5,4.9,7,0.9,1.3,5.36,11,3.79,10.6,3.84,15,3.7,2.45,14.5,6.6,13,2.54,7.6,3.8,6.2),status=c(0,1,1,0,1,1,1,1,1,1,0,1,0,0,1,1,1,1,0,1))
cat("## coxZph#8302006757\n")
try({fit<-coxph(Surv(time, status) ~ x1 + g + x1:g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(6.4,8.4,8.4,8.5,7.1,8.7,7.8,6.4,8.3,9.7,NA,7,8.3,10.2,7.3,4.2,6.2,NA,7.9,7.2),x2=c(0.69,0.59,1.04,0.88,0.82,0.86,0.71,0.92,0.71,0.84,0.91,0.61,0.88,0.72,1.13,1,0.78,48,0.82,0.53),g=c("Group 2","Group 2","Group 2","Group 2","Group 2","Group 10","Group 10","Group 10","Group 10","Group 10","Group 1","Group 1","Group 1","Group 1","group 1","group 1","group 1","group 1","group 1","group 1"),time=c(8.27,10,5.89,2,6.93,11,2.4,13,9.5,9.79,5.1,4.71,2.95,3.8,12.1,6.81,12,11,6.85,NA),status=c(1,1,1,0,1,1,0,1,1,1,1,1,0,0,0,0,1,0,1,1))
cat("## coxZph#8302008016\n")
try({fit<-coxph(Surv(time, status) ~ x1 + g, data = d, ties = "breslow", x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="breslow");z<-cox.zph(f2,transform="rank",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(3.66,4.53,4.29,4.98,5.89,5.18,4.29,4.1,5.31,4.58,4.42,5.19,3.07,7.25,2.52,5.78,5.95,4.69,3.77,5.38,4.86,5.45,5.1,4.52,5.01,4.78,3.75,3.46,4.83,4.97,5.09,4.54,3.53,4.65,5.96,5.34,4.55,4.1,4.82,6.61,3.89,5.74,3.44,6.19,3.79,5.26,6.12,3.12,4.64,4.06,3.61,3.03,4.6,5.51,3.81,4.67,4.93,5.03,5.86,4.69,5.4,4.15,4.56,4.08,4.59,6.52,5.05,5.6,3.83,4.98,5.81,5.3,5.86,3.67,4.68,5.67,4.78,3.86,5.39,3.16,6.15,4.79,5.01,5.29,4.65,3.53,5.82,5.69,3.76,5,4.37,4.79,6.71,5.73,3.98,6.91,5.96,5.9,3.86,5.43,5.74,3.11,4.62,5.61,4.53,3.79,4.53,4.16,4.08,4.81,5.41,5.96,4.76,3.79,4.07,5.36,4.27,5.33,4.22,3.56,5.94,5.08,6.23,7.11,5.46,5.06,4.88,4.8,4.94,3.93,5.02,5.21,5.2,5.21,6.99,6.71,5.72,6.12,4.29,4.34,5.31,4.44,4.29,5.32,6.22,5.34,5.99,5.98,5.06,5.17,3.52,5.94,4.6,5.34,3.64,5.23,5.74,5.79,5.77,4.81,4.07,5.32,6.01,4.99,4.23,4.67,5.19,4.19,4.56,4.42,5.39,3.9,5.86,5.51,5.31,5.33,4.9,5.03,4.7,4.03,5.36,5.12,5.35,5.59,3.22,5.06,4.97,5.76,5.21,4.64,5.07,5.15,4.86,4.22,5.08,6.39,4.26,5.08,4.22,4.01,4.33,6.3,6.08,7.21,4.57,3.93,4.63,6.12,5.55,3.58,5.16,4.7,3.59,6.82,3.91,4.69,5.3,4.65,3.71,6.1,5.25,5.11,4.35,6.04,5.49,4.99,3.64,4.54,3.43,6.58,5.82,4.26,3.8,4.23,4.56,4.01,4.83,5.34,5.13,4.09,4.92,7.78,4.55,6.21,8.57,6.93,4.99,4.8,4.36,5.38,6.33,3.96,3.7,4.54,3.83,5.61,6.73,4.71),x2=c(35.4,46.8,51.3,46.1,64.7,54.6,36.6,42.8,52.4,47.8,44.8,54.5,28.6,71.6,28.7,54.9,49.3,48,38.6,56.1,50.4,63.1,58.1,50.8,50.8,47,39.1,38.2,49.6,42.4,42.3,47.2,36.3,50.9,58.8,55.5,46.5,46.6,46.4,70.4,35.4,55.5,46.2,59,40.1,50.7,57.6,32.6,35.1,49.4,21.1,40.8,40.5,64.1,39.1,50.9,51.2,39,58,49.4,51.5,27.3,48.8,42.2,54,59.5,50.7,51.2,27.7,52.9,59.3,46.6,51.4,44.1,52.7,50,44.4,43.2,58.2,32.5,51.8,46,43.2,57.4,50.6,31.3,61.4,49.7,45.2,53.9,51.7,43.8,62.7,61.6,41.7,68.7,49.6,58,44.6,40.7,59.5,37.7,41.4,46,41.8,34.2,49.4,31.7,33.7,53.4,55.2,59.4,52.5,41.6,39.8,52.1,41.5,57.5,45.2,34.1,48.5,58.5,58.3,65.4,53.9,57.2,48.2,41.8,61.4,38.4,45.8,57.1,48.5,58.5,69.5,64,54.6,62.8,44.8,51.9,58.9,43.3,51.9,53.9,60.3,49.1,49.2,65.4,62.5,53,37.5,56.3,38.4,53.9,39.2,51.5,58.6,52.1,54.4,48.3,49.5,53.8,64.5,48.3,38.8,43,55.9,47.9,52.2,42,44.5,48,68.7,49.4,58.4,53.2,51.2,45.4,43.9,32.9,53.2,54.6,39.1,45.5,35.3,46.4,50.1,53.2,56.5,47.9,51.1,51.5,57.2,46.9,48.1,69.8,37.4,45.6,43.6,39,55.9,64.8,59.1,60.6,42.8,42.8,42,72.8,50.3,49.1,43.5,45,47.4,61.2,49.9,48.3,41.8,51.8,42.3,65.6,64.2,40,39.6,57.7,61.2,52.5,43.4,58.8,41.6,67.1,64.2,53.4,55.7,48.3,37,43.8,47.2,54.9,53.6,44.9,44.3,76.6,46.9,58,84.2,64.8,46.3,43,42.5,56.1,58.1,36.1,40.8,47.1,33,56,67.2,53.9),g=c("no","no","unknown","unknown","unknown","no","no","no","no","no","no","no","no","unknown","unknown","unknown","unknown","unknown","unknown","unknown","no","unknown","no","unknown","unknown","no","unknown","no","unknown","no","no","unknown","unknown","unknown","no","unknown","no","unknown","no","no","no","unknown","unknown","unknown","no","unknown","no","unknown","unknown","no","no","no","no","no","no","no","unknown","no","no","no","unknown","no","no","no","no","unknown","no","no","unknown","no","no","unknown","unknown","no","no","no","other","unknown","unknown","unknown","no","no","no","unknown","unknown","no","unknown","no","no","no","unknown","yes","unknown","no","unknown","unknown","no","unknown","no","unknown","no","no","no","unknown","unknown","no","no","no","no","no","unknown","unknown","no","no","unknown","no","no","unknown","no","unknown","unknown","no","no","no","unknown","no","unknown","unknown","unknown","unknown","unknown","no","no","no","unknown","no","unknown","no","no","unknown","unknown","unknown","no","no","no","unknown","no","unknown","unknown","no","no","no","no","unknown","unknown","unknown","no","no","unknown","no","no","no","no","no","unknown","no","unknown","unknown","no","unknown","no","no","unknown","unknown","no","unknown","unknown","unknown","unknown","no","no","unknown","no","no","unknown","unknown","no","unknown","unknown","no","no","unknown","no","unknown","unknown","no","unknown","no","no","no","no","unknown","no","unknown","unknown","no","unknown","no","unknown","unknown","no","unknown","unknown","no","no","no","unknown","unknown","unknown","unknown","unknown","no","unknown","no","unknown","yes","unknown","no","no","unknown","no","unknown","unknown","unknown","unknown","unknown","unknown","no","no","unknown","no","no","no","no","unknown","unknown","no","unknown","unknown","unknown","no","unknown","unknown","no","no","no","no","no"),time=c(5.53,3.45,1.68,6.21,7.2,5.36,1.49,4.4,4.7,0.931,6.84,4.2,3,4.53,3,11.5,14,4.31,0.31,1.85,5.4,4.84,3.28,1.1,9,4.3,1.49,4.3,5.7,7.3,10.9,13,6.38,12.9,1.3,2.1,5.9,8.77,6.1,7.42,6.8,0.647,7.6,2.5,17,0.216,9.46,14.1,9.3,7.08,24.8,2.2,9.16,1.6,6.47,6,11,4.62,3.8,5.58,12,9.6,12,1.9,2.4,12,10.2,4.8,1.95,2.66,5.9,8.94,0.64,3.7,1.5,7.9,10.2,1.8,0.403,8.2,13,3.05,3.6,3.1,0.669,3.2,1,8.91,3.6,0.567,4,0.39,0.64,18,20.8,1.19,16,5.1,5.5,29,7.58,3.93,9.63,13,9.39,6.5,3.76,19.8,1.3,2.08,7.04,4.4,5.11,10.6,0.95,6.17,6,2.22,6.6,6.26,7.3,2.5,6.5,0.88,0.64,12,2.9,2,1.9,4.6,4.9,3.24,0.453,7.52,2.96,4.93,4,2.48,8.4,3.2,4,2.79,0.92,9.6,9.37,5.23,12,8.6,4.1,3.2,0.91,4.39,4.76,10,10.1,0.307,5.1,4.44,8.7,5.1,3.1,1.55,1.4,11,3.5,11,5.33,6.9,6.89,5.7,11,2.3,2.7,5.33,2.11,2.41,7.59,12,11,1.7,19,12,7.9,10,6,4.04,4,6.76,3.3,0.34,8.99,0.857,0.754,6.8,17.7,5.6,9.66,27,4.9,3.34,0.499,3.9,10,18.1,9.47,1.78,3.65,2.75,14.1,0.29,10,6.6,2.46,10,1.2,2,14.4,4.3,6.94,3.5,3.75,26,0.57,0.78,5.1,2.67,4,3.1,3.1,2.9,7.7,4.6,1.38,3.2,8.9,7.1,12,4.8,0.798,1.6,14,0.28,7.2,4.99,7.1,0.6,10.2,5.99,9.3,2.8,17.2,3.81,3.3,0.138,22.5,1.4,2.6,0.992),status=c(0,0,0,1,0,1,1,1,1,1,1,0,1,1,1,1,1,0,1,1,1,0,1,0,1,1,1,1,1,1,0,1,0,0,1,1,0,1,1,1,1,0,0,1,1,0,1,1,1,0,1,1,1,1,1,1,1,0,1,1,1,1,1,1,0,1,0,0,1,1,0,0,1,1,1,0,0,0,1,0,1,0,0,1,1,1,1,1,0,1,0,0,1,0,1,1,1,0,0,1,1,1,1,1,1,0,1,1,0,0,1,0,0,1,1,1,0,0,1,1,1,1,1,0,0,1,0,0,0,0,1,1,1,1,0,1,1,1,1,1,1,0,1,1,1,0,0,1,1,1,0,0,0,1,1,1,1,0,1,1,1,0,1,1,1,1,0,1,1,1,0,1,0,1,0,1,1,1,0,0,1,0,0,1,1,1,0,1,0,0,0,1,1,1,0,1,1,1,1,1,0,0,1,0,0,1,1,1,1,1,0,1,1,0,0,1,0,1,0,1,1,0,1,1,0,1,1,0,0,0,0,1,1,1,1,1,0,1,1,1,1,1,1,0,1,0,1,0,1,1,1,0,1,0,0,1,0,1))
cat("## coxZph#8302009229\n")
try({fit<-coxph(Surv(time, status) ~ x2 + g + g:x2, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(5e-7,3e-7,8e-7,3e-7,7e-7,5e-7,4e-7,4e-7,8e-7,5e-7,5e-7,7e-7,7e-7,7e-7,8e-7,3e-7,7e-7,6e-7,5e-7,7e-7),g=c("placebo","placebo","drug3","drug3","drug3","drug3","drug3","drug3","drug2","drug2","drug2","drug2","drug2","drug","drug","drug","drug","drug","drug","drug"),time=c(0.28,3.6,2.24,1.1,0.55,0.8,2.8,2.7,6.14,37.9,5,21.2,7.1,7.9,7.01,3.42,7.4,9.5,4,2.49),status=c(0,1,1,1,0,1,1,0,0,0,1,0,1,0,1,0,1,0,1,0))
cat("## coxZph#8302009251\n")
try({fit<-coxph(Surv(time, status) ~ g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="log",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(3.29,16.1,18.7,2.59,11.6,23.4,21.5,11.2,7.93,21.1,9.63,4.76,5.66,8.8,63.1,5.24,16.9,10.8,12.1,6.81),x2=c(22.8,24.4,25.4,21.4,27,19.9,27.8,23.4,25.8,20.3,26.1,21,28.3,30.7,27.3,28,30.7,22.5,27.9,27.7),g=c("unknown","unknown","unknown","unknown","yes","no","no","no","unknown","unknown","unknown","no","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown"),time=c(8.8,3.66,20.9,9.46,2.8,8.6,4.73,6.56,14,22.2,19,10,6.9,14,38.4,4.3,15.3,5.9,6.89,2.1),status=c(0,1,0,1,1,1,0,1,1,0,1,1,0,1,1,1,1,1,1,0))
cat("## coxZph#8302009498\n")
try({fit<-coxph(Surv(time, status) ~ x1 + x2 + g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(25.1,27.4,27.4,23.7,29.6,26.6,25,25.4,32.5,22.5,26.8,26.4,24.5,22.7,26.4,32.7,25.3,23.7,29.2,21.1,218.5,28,25.2,23.4,22.5,30,24.3,31,24,24.1,27,21.4,28.4,23.9,27.1,19.5,19.4,20.5,26,25.5,25.1,16.1,19.7,28,29.1),x2=c(26.4,31.1,28,28,28.4,27.9,27.2,26.7,31.3,22.3,27.1,29.1,23.9,20.4,27.8,30.6,24.8,26.3,28.2,20.6,23.1,28.2,26,22.5,22.1,30.9,25.1,28.6,23.8,22.2,26,19.1,26.5,27.5,26,20.7,19.6,18,25,26.8,23.3,14.7,22,29.1,29),g=c(2,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,9,9,9,9,9,9,9,9,9,9,9,9,9,9,9,9,9,9,9,9,9),time=c(3.9,7.2,8.9,24.7,5.3,4.1,7.26,21,28.9,25,1,4.11,5.2,3.8,22,30,4,6.11,66,5.64,15,9,25.8,9,4.2,8.9,16,28.5,14.4,5.5,6.31,5.23,7.1,6.4,25,8.68,4.5,6.63,22,36,11.2,1.6,4.99,25,2.61),status=c(0,0,1,1,0,1,1,0,1,1,0,1,0,1,0,0,1,0,0,0,1,1,0,1,0,1,0,0,0,1,1,0,1,1,1,0,1,0,0,0,1,0,1,1,0))
cat("## coxZph#8302010989\n")
try({fit<-coxph(Surv(time, status) ~ x1 + factor(g) + factor(g):x1, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(0.29,0.8,0.65,0.61,0.83,1.06,0.69,0.87,1.01,0.96,0.89,0.88,0.91,0.75,0.85,0.7,0.72,0.65,0.67,0.78,0.37,1.07,0.72,0.65,0.79,0.72,0.74,0.92,1.39,0.67,0.86,0.88,0.85,0.93,0.59,0.63,0.78,0.87,0.85,0.93,0.71,0.56,0.57),g=c("群２","群２","群１","群１","群１","群１","対照","対照","対照","対照","対照","対照","対照","対照","対照","対照","対照","対照","対照","対照","対照","対照","対照","対照","対照","対照","対照","対照","対照","対照","対照","対照","対照","対照","対照","対照","対照","対照","対照","対照","対照","対照","対照"),time=c(2.08,21.5,3.17,3.44,3.42,14.2,1.2,1.7,3.18,3.8,6.2,9.77,7.61,6.46,2.07,1.6,3.2,2.3,1.5,5.1,0.017,9.4,4.4,0.13,0.646,4.1,1.4,1,2.52,7,5.88,8.3,4.06,7.16,5.3,1.4,2.1,1.3,1.42,3.6,12.1,3.8,4.74),status=c(1,1,0,0,0,1,1,0,1,1,1,0,1,0,1,1,1,1,1,1,1,0,1,1,0,1,1,1,1,1,1,1,1,0,1,1,1,0,0,0,1,1,1))
cat("## coxZph#8302011442\n")
try({fit<-coxph(Surv(time, status) ~ x1 + g + x1:g, data = d, ties = "breslow", x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="breslow");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(275,216,135,238,322,130,264,284,283,286,256,317,234,218,145,234,227,274,130,167,297,253,327,307,168,132,163,472,236,187,162,197,244,312,311,257,275,243,268,242,231,203,213,NA,308,157,180,244,257,134,308,257,203,278,227,273,133,NA,132,295,246,97,240,288,270,189,258,223,345),g=c("placebo","placebo","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug",NA,"drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug",NA,"drug","drug","drug","drug","drug",NA,"drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug"),time=c(7.91,0.821,2.82,6.42,18,2.28,6.9,4.41,25.9,19.2,6.86,5.18,4.3,2,6.2,1,5.65,13,5.1,6.3,3.4,5.24,4,17,8.6,4.38,7.28,23.3,6.56,13,11.8,6.68,6.7,21,19,3.4,10.7,6.2,0.71,1,5.5,1.2,3.91,2.1,13.9,5.54,0.777,2.6,5.73,6.4,11.4,22,6.1,6.9,3.29,2.7,6.7,10.8,4.58,4.06,3.39,3.8,8.68,9.6,5.45,1.96,18.3,4.1,8.5),status=c(1,0,1,1,1,1,1,1,0,0,0,0,1,0,0,1,1,1,1,0,0,1,1,1,0,1,0,1,0,1,1,1,1,0,1,0,1,0,1,1,0,1,1,1,1,0,0,1,1,1,0,1,1,1,1,NA,0,0,0,1,0,0,1,1,1,1,0,1,1))
cat("## coxZph#8302011567\n")
try({fit<-coxph(Surv(time, status) ~ x1 + g + g:x1, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(6.06e-9,3.67e-9,4.7e-9,5.79e-9,4.26e-9,6.61e-9,4.71e-9,3.99e-9,3.04e-9,2.99e-9,4.31e-9,5.58e-9,6.13e-9,4.24e-9,4.06e-9,5.19e-9,3.7e-9,5.47e-9,3.81e-9,5.29e-9,5.29e-9,4.66e-9,3.96e-9,6.07e-9,5.08e-9,4.2e-9,5.73e-9,5.98e-9),x2=c(0.17,1.28,0.4,-1.65,1.22,-1.1,0.37,0.57,-0.04,1.54,-0.87,0.72,0.92,-0.45,0.15,0.27,-0.18,-1.22,-1.36,0.54,-0.02,-0.17,2.32,0.09,-0.5,0.42,1.7,1.81),g=c("a","a","a","a","a","a","a","a","b-a","a","a","a","a","a","a","a","a","a","a","a","a","a","a","a","a-b","a","a","a"),time=c(6.6,12,1.6,3.1,6.15,1.65,6.22,0.559,20,1.1,14.8,3.2,1.5,11.1,7.1,9.8,4.9,8,16,3.7,7.4,7.1,1.1,3.1,22,12,6.03,1.18),status=c(1,1,1,0,0,1,0,1,1,1,1,0,1,1,1,1,0,1,0,0,1,1,1,1,1,1,1,0))
cat("## coxZph#8302013591\n")
try({fit<-coxph(Surv(time, status) ~ x1 + x2 + g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(58.6,396,36.1,41.1,36.3,62.3,52.7,45.8,66,46.2,61.5,52.8,66.6,45.7,48.1,45.8,50.4,62.1,62.9,37.3,51.6,47,44,63.9,40.9,44.9,45.6,54.9,50.6,53.3,53,38.3,61.1,54.6,52,49.8,58.2,56.8,42.5,64.7),g=c(2020,2021,2019,2019,2019,2019,2019,2019,2019,2019,2019,2019,2019,2019,2019,2019,2019,2019,2019,2019,2019,2022,2022,2022,2022,2022,2022,2022,2022,2022,2022,2022,2022,2022,2022,2022,2022,2022,2022,2022),time=c(0.63,8.3,12,4.5,1.8,3.06,12,3.35,4.8,2.38,4.6,2.32,2.62,10.4,0.575,3.8,1.48,3.38,6.43,4.63,4.12,12,9,5.1,0.74,2.29,11.6,6.12,8.3,7.03,6.89,3.9,2.12,22,3.85,18,0.872,4.1,14,3.8),status=c(0,0,1,1,0,0,1,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,1,1,0,1,0,1,1,1,0,1,0))
cat("## coxZph#8302014444\n")
try({fit<-coxph(Surv(time, status) ~ x1 + factor(g) + x1:factor(g), data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="identity",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(5,8,7,8,5,4,4,6,9,5,3,5,8,6,1,7,6,5,6,10,5,5,8,8),g=c("yes","no","no","no","no","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown"),time=c(1.49,14.3,4.51,5.5,11,3,5.9,6.19,7.69,1.8,13,7.57,2.17,3.02,8.22,8.4,11,14,0.82,10.1,6.81,2.3,10.7,19),status=c(1,0,0,1,1,1,1,0,1,0,0,0,1,0,1,1,0,0,0,1,0,0,1,1))
cat("## coxZph#8302015275\n")
try({fit<-coxph(Surv(time, status) ~ x1 + g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(41.4,69.3,55.3,26.4,37.2,63.3,50.8,41.6,45.9,40.4,61.8,45.9,50.6,45.5,53.4,41.4,48.9,36.8,42.2,54.6),x2=c(5.8,10.7,8.8,4.8,5.2,8.3,7.8,5.2,6.7,6.4,7.9,6.5,8.7,7.6,8.7,6.1,7.4,5.3,6.7,9.5),g=c("yes","unknown","unknown","other","other","other","other","other","no","no","no","no","no","no","no","no","no","no","no","no"),time=c(8.1,0.78,0.714,3.61,13.9,12.6,11,9.8,9.5,3.5,10.8,2.9,21,12,21,2.95,10,4.5,6.8,4.8),status=c(1,1,0,0,1,1,1,1,1,0,0,0,1,0,1,1,1,0,1,0))
cat("## coxZph#8302016085\n")
try({fit<-coxph(Surv(time, status) ~ x1 + x2 + g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(4.77,2.75,5.68,2.75,6.02,4.13,3.43,4.93,6.33,3.8,4.15,6.99,5.02,5.06,5.91,5.62,5.52,4.04,3.23,3.61,6.41,5.7,7.15),x2=c(323,199,345,280,316,271,277,262,233,366,175,222,257,255,221,274,255,219,83,188,298,255,195),g=c("placebo","drug2","drug2","drug2","drug2","drug2","drug2","drug2","drug2","drug2","drug2","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug"),time=c(2.6,17,7.2,2.9,3.3,2.8,1.9,9.29,6.59,NA,13.1,8.9,4.96,1.7,5.22,3.98,8.4,5,2.2,9.62,2.6,7.5,18),status=c(1,0,1,1,0,1,0,1,1,1,0,1,0,0,0,0,1,0,0,0,0,1,0))
cat("## coxZph#8302016677\n")
try({fit<-coxph(Surv(time, status) ~ x2 + g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(0.0000084,0.0000095,0.0000115,0.0000061,0.0000063,0.0000087,0.0000062,0.0000083,0.0000085,0.0000113,0.0000078,0.0000063,0.0000067,0.0000097,0.0000093,0.0000084,0.0000098,0.0000092,0.0000067,0.000008,0.0000101,0.0000066,0.0000062,0.0000091,0.0000097,0.0000065,0.0000078,0.0000049,0.000005,0.0000094,0.0000084,0.0000081),g=c("mid","mid","mid","mid","mid","mid","mid","mid","mid","mid","mid","mid","mid","mid","control","mid","mid","mid","low","mid","mid","control","mid","mid","mid","mid","low","mid","mid","mid","mid","mid"),time=c(12.7,16.1,8.7,6.24,8.43,22.2,5.8,17.1,13,10.4,5.22,5.87,5.7,8.91,16.9,21,9.7,15,1.4,27.5,15.6,18,19,2.7,14,15.1,0.16,13,37.1,18,3.44,2.26),status=c(1,1,1,1,1,1,1,0,0,1,1,0,1,1,1,1,1,1,0,1,0,1,1,1,0,1,1,1,1,1,1,0))
cat("## coxZph#8302017295\n")
try({fit<-coxph(Surv(time, status) ~ g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="rank",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(153.6,40,58,137.2,29.8,73.6,161.1,53.5,47.1,135.7,52.3,60.2,156.4,35.4,43.5,151.9,54.1,51.3,168.8,42.8,48.8,164.4,54.6,57.1,144.5),g=c("unknown","unknown","no","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes"),time=c(11,18,15,3.87,6.87,4.61,2.26,5.2,3.78,4.9,2.86,7.2,6.05,5.59,0.79,2.7,1.07,2.27,3.4,7.2,3.1,3.15,5.26,9.45,1.88),status=c(1,1,0,1,1,1,0,1,1,1,1,0,1,1,1,0,1,1,1,0,1,1,1,1,1))
cat("## coxZph#8302018014\n")
try({fit<-coxph(Surv(time, status) ~ x1 + g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(2.8000000000000003,2.7,2,2.6,1.6,1.9000000000000001,2.1,1.4000000000000001,1.3,1.7000000000000002,1.6,2.9000000000000004,2.8000000000000003,2.1,2,2.1,1.8,1.8,2,1.5,2.6,1.8,2.2,3),g=c("10-19","20-29",">=30",">=30","10-19",">=30","10-19",">=30","10-19","20-29",">=30","10-19","20-29","10-19",">=30","20-29","10-19","10-19",">=30","<10","10-19","10-19","10-19","10-19"),time=c(6.5,1.1,1.52,14,2.06,4.63,3.4,5.98,11,11,2.5,7.55,5.5,8.59,15.5,2.81,6.4,3.1,13.2,1.1,8.2,12,8.7,11),status=c(1,1,1,1,1,1,0,0,1,0,1,0,1,1,0,0,1,1,0,0,1,1,0,1))
cat("## coxZph#8303002181\n")
try({fit<-coxph(Surv(time, status) ~ x1 + g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(8.7,5.2,8.6,7.1,7.1,10,9.6,9.5,4.9,8.1,10.5,6.2,11.1,9.7,6.9,8.5,9.7,7,9,6.4,6.6,6.9,5.6,10.1,11.4,7.8,6.8),x2=c(4.6,6.9,5.7,7.2,7.8,7.5,8.2,9.1,6.9,6.9,9.3,9.3,9.8,9.2,5.9,8.4,7.1,7.5,5.7,8.5,7.7,9,7.9,9.5,6.4,6.4,6.9),g=c("A","A","A","A","A","A","A","A","C","A","A","A","A","A","A","A","A","B","A","A","A","A","A","A","A","C","A"),time=c(2.6,4.5,8.04,3.7,0.69,3.45,0.83,2.8,19.2,4.4,3.38,3,0.75,4.2,11.2,5.1,1.5,18.8,3.17,5.6,9.81,3.5,8.15,3.38,1.1,1.4,4.6),status=c(1,0,1,0,1,0,0,1,1,1,0,1,0,0,1,1,1,1,1,1,1,1,1,1,1,0,1))
cat("## coxZph#8303002880\n")
try({fit<-coxph(Surv(time, status) ~ x1 + g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(4.91,3.16,2.87,5.07,2.55,3.48,4.47,6.37,4.62,5.68,4.21,3.3,4.74,3.54,5.99,4.44,4.8,5.56,6.09,4.95),x2=c(31.1,65.8,54,35.8,50.8,41.2,68.8,49.5,48.8,58,68.5,41.5,45.1,66.1,42.7,49.9,43.2,49.3,40.7,22.8),g=c("unknown","yes","yes","no","no","no","no","no","no","no","no","no","no","no","no","no","no","no","no","no"),time=c(0.85,4.35,3.65,6.79,1.2,3.8,4.3,4.6,13,13,1.85,2.44,3.5,1.98,5.9,7.6,10,15,7.1,24.2),status=c(1,1,1,1,1,1,1,0,1,1,0,1,1,1,0,0,1,1,1,0))
cat("## coxZph#8303005303\n")
try({fit<-coxph(Surv(time, status) ~ x1 + x2 + g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="log",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(4.39,7.97,4.06,3.98,3.62,5.81,4.53,4.12,5.12,5.43,5.23,3.82,4.08,5.02,4.89,3.71,5.38,3.46,4.9,3.3,4.25,4.53,3.18),g=c("yes","no","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes"),time=c(21,1.8,6.8,15,2.58,8.09,1.4,2,5.93,4.2,0.0687,6.6,5.5,12,5.56,9.2,2.3,28,5.9,7.4,3.1,7.89,6.5),status=c(0,0,1,1,0,1,0,1,1,1,1,1,1,0,0,1,0,1,0,0,1,0,1))
cat("## coxZph#8303006187\n")
try({fit<-coxph(Surv(time, status) ~ x1 + g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(7.1,9.2,7.2,7.8,5.8,6.1,5.1,9,6,9.6,6.8,9.6,6.8,8.8,5.5,5.5,7.7,6,5.4,8),g=c("drug2","drug2","placebo","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug"),time=c(23,2.34,1.7,12,19.9,14,10,7.79,6.4,4.72,7.6,6.69,17,6.8,28,6.83,11,4.3,13,3),status=c(1,0,1,1,1,1,1,1,0,1,1,1,1,1,1,0,1,1,0,1))
cat("## coxZph#8303006887\n")
try({fit<-coxph(Surv(time, status) ~ g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="rank",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(25,18.3,26.6,21.5,23.3,25.6,21.1,28,25,22.4,23,22,27.1,25.1,27,21.5,22.4,28,24.2,23.2,23.6),x2=c(124,45.5,168,70,40.6,117,103,158,155,91.4,72.4,46,102,74.4,123,131,38.3,240,92.5,59.6,39.7),g=c("low","low","low","low","low","low","low","low","low","low","low","low","control","control","low","low","low","low","low","low",NA),time=c(6.53,6.4,2.15,2.84,3.9,3.95,3.8,5.68,2.88,9.42,3.4,12.2,0.904,1.4,14.5,1.82,5.88,2.83,4.31,4.49,4.2),status=c(0,1,0,1,1,1,1,0,0,1,1,0,1,0,1,1,1,0,1,0,1))
cat("## coxZph#8303008282\n")
try({fit<-coxph(Surv(time, status) ~ x1 + x2 + g, data = d, ties = "breslow", x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="breslow");z<-cox.zph(f2,transform="rank",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(45.9,45.3,17.2,66,48.5,36.4,26.9,48.4,58.6,52.1,40.1,40.3,47.4,58.2,41.4,34.3,56.1,62,51.6,57.1,55,47.9),g=c("20-29","10-19","10-19","10-19","10-19","10-19","10-19","10-19","10-19","10-19","10-19","10-19","<10","<10","<10","<10","<10","<10","<10","<10","<10","<10"),time=c(0.513,3.8,4.5,14,11.1,1.6,6.7,5.83,22,2.8,11.2,7.2,12.9,2.47,12.5,6.3,7.36,13,9.75,2.6,8.1,6.91),status=c(1,0,1,1,0,0,1,1,1,0,0,0,1,1,1,1,0,1,1,1,1,1))
cat("## coxZph#8303008529\n")
try({fit<-coxph(Surv(time, status) ~ x1 + g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(195990000,198560000,197160000,197600000,197090000,198320000,197170000,197670000,196280000,198140000,197680000,196270000,198050000,199210000,196510000,197010000,198890000,195240000,196800000,196210000,197830000,198550000,196040000),g=c("B","A","A","C","D","B","B","B","A","C","B","B","B","D","D","D","A","D","C","A","A","D","A"),time=c(1.63,13.3,15,1.2,9.61,12,1.8,3.8,8.4,13,1.1,11,30,53.7,7.38,4.3,18.1,9.7,1.04,7,8.5,45,0.74),status=c(1,0,0,1,1,1,1,0,0,1,0,1,1,0,0,0,1,1,1,0,0,0,0))
cat("## coxZph#8303011975\n")
try({fit<-coxph(Surv(time, status) ~ x1 + g + g:x1, data = d, ties = "breslow", x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="breslow");z<-cox.zph(f2,transform="identity",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(4.9,4.41,5.41,4.43,4.87,5.03,4.91,4.54,3.1,5.77,6.89,4.94,5.46,5.36,4.86,4.81,5.17,4.12,3.39,5.67),g=c("control","control","control","control","low","control","control","low","control","control","control","control","control","control","control","control","control","control","control","control"),time=c(17,6.82,4.2,14,2.42,21,16,1.44,26,6.2,5.4,13,9.96,9.5,8.63,5.65,11,36.3,8.07,2.9),status=c(1,1,1,1,1,1,0,1,1,1,NA,1,1,1,1,1,1,1,1,1))
cat("## coxZph#8303013211\n")
try({fit<-coxph(Surv(time, status) ~ x1 + g + x1:g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="log",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(6.5,9,6.6,8.4,8.5,6.2,5.7,7.4,8.2,10,8.3,4.9,6.8,7.6,7.3,8.6,7.3,840,7.9,7.5,NA,7.2,8,8.3,8.8,6.4,7.4,8.2,9.7,7.7,7,9.4,10.4,9.1,6.5,6.3,6.4,8.4,10.6,7.3,7.5,8.2,6,6.8,7.7,7.1,6.6,7,7.7,10.6,5.5),g=c("placebo","placebo","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug"),time=c(2.33,1.2,NA,4,2.76,1.5,3.2,3.53,NA,2.23,0.462,16,0.371,3,2.3,1.94,2.8,7.8,5.91,3.98,0.99,2.06,1.05,6.3,5.91,9,9.2,3.48,NA,2.08,1.8,6.61,2.4,5.1,3.25,4.56,4.81,1.51,3.6,6.7,4.2,1.9,2.61,4.2,14.5,4,0.95,1.26,3.04,3.4,3.11),status=c(0,0,1,1,1,1,1,1,1,0,0,1,0,0,1,1,1,1,1,1,1,1,1,1,1,0,1,1,1,1,1,1,1,1,1,0,0,1,0,1,1,1,1,1,1,1,0,1,1,1,0))
cat("## coxZph#8303013480\n")
try({fit<-coxph(Surv(time, status) ~ x1 + g + g:x1, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(8.2,6.5,10.7,9.2,6.6,7.2,7,7.1,5.4,9.1,9.5,10.1,8.4,7.9,6.4,6.3,9.7,4.9,6.2,8.2),x2=c(4.3,8.1,11.3,8.9,8.3,8.5,6,5.9,7.7,6.5,8.1,8.9,6.1,8,7.4,4.5,10.9,6.8,7.2,9.5),g=c(1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0),time=c(1.5,7.56,15,19,8.1,8.8,2.55,7.8,6.22,19,18,18,21,4.5,3.7,8.13,8.68,4.16,14,4.6),status=c(1,0,1,0,0,1,1,1,1,1,1,1,1,0,0,0,0,1,1,1))
cat("## coxZph#8303013604\n")
try({fit<-coxph(Surv(time, status) ~ x1 + x2 + factor(g), data = d, ties = "breslow", x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="breslow");z<-cox.zph(f2,transform="log",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(22.5,8.18,4.94,15.7,8.25,10.9,16.5,9.13,21.3,9.98,9.99,28,8.95,5.78,4.5,23.7,6.41,11.3,13.2,10.1),g=c("A","B","B","B","B","C","C","C","C","C","C","C","C","C","C","C","C","C","C","C"),time=c(0.61,2.55,6.7,3.5,1.97,5.19,3.9,1.89,3.07,4.6,9.72,4.05,9.7,2.9,6.9,3.4,2.81,4.83,1.3,3.3),status=c(1,1,1,0,1,1,1,0,1,1,1,1,0,1,1,0,1,1,0,0))
cat("## coxZph#8303014857\n")
try({fit<-coxph(Surv(time, status) ~ x1 + g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(5.12,4.24,6.3,4.51,6.59,5.56,5.17,5.11,3.83,5.4,4.42,6.07,4.15,5.41,6.4,4.4,5.93,6.42,5.31,3.38),x2=c(0.71,0.8,0.77,1.07,0.9,0.74,0.81,0.65,0.66,NA,0.69,0.9,0.82,0.59,1.08,0.74,1.14,0.85,0.5,0.74),g=c("B","A","B","C","C","C","A","A","B","A","D","A","B","C","D","B","D","C","D","A"),time=c(9.67,9.7,22,4.6,11,4.7,15.7,4.99,2.42,16.7,0.5,10,3.69,20,13,17,4.3,10,1.25,4.91),status=c(1,1,1,0,1,1,1,1,1,1,1,0,1,0,NA,0,1,1,0,1))
cat("## coxZph#8303014953\n")
try({fit<-coxph(Surv(time, status) ~ x1 + g + x1:g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(120,121,112,99,142,117,137,137,126,127,108,97,141,130,110,125,114,101,122,122,112,83),x2=c(2,2.3000000000000003,1.8,1.9000000000000001,1.3,2.3000000000000003,1.9000000000000001,2.3000000000000003,1.9000000000000001,2.7,2.6,1.4000000000000001,1,1.5,2.6,1.8,1.6,1.6,1.8,1.8,1.9000000000000001,1.1),g=c("low","control","control","low","control","low","low","low","low","control","low","low","control","control","low","low","control","low","low","control","control","mid"),time=c(14,7.08,7.26,11,6.4,19,11,5.4,24.3,2.3,20.5,13,4.1,10.2,30.9,18.2,10,7.6,12.9,9.42,7.1,0.552),status=c(1,1,1,0,1,1,1,0,1,1,1,1,1,1,0,1,1,1,1,1,1,1))
cat("## coxZph#8303016823\n")
try({fit<-coxph(Surv(time, status) ~ x1 + x2 + g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="log",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(28.7,26.4,26,27.9,24.6,21.7,26.4,25.6,20.9,30,21.6,28.7,36.6,31,20.5,24.7,24.1,26.3,21.6,25.5),x2=c(5.28,5.16,4.83,6.12,4.34,4.93,3.72,3.57,4.77,4.95,4.93,4.49,6.47,5.2,4.07,6.23,5.95,3.61,5.86,6.4),g=c("control","high","high","high","high","high","low","low","low","low","low","low","mid","mid","mid","mid","mid","mid","mid","mid"),time=c(3.48,3.9,8.66,11,3.9,4.16,2.6,1.8,2.14,5.41,4.02,1.16,6.13,14.2,4.7,29.8,3.2,0.735,4.7,17.6),status=c(0,1,1,0,1,1,1,0,0,0,1,0,1,0,1,1,0,0,1,0))
cat("## coxZph#8303017986\n")
try({fit<-coxph(Surv(time, status) ~ x1 + x2 + g + I(x1^2), data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(1.6,2.4000000000000004,1.9000000000000001,1.8,1.8,2.5,2.2,2.2,2.9000000000000004,1.5,2.3000000000000003,1.7000000000000002,2.3000000000000003,2.6,2.5,2.1,1.8,1.9000000000000001,1.5,1.5),g=c("placebo","placebo","placebo","placebo","placebo","placebo","drug2","placebo","placebo","placebo","placebo","drug","placebo","placebo","drug","placebo","placebo","placebo","placebo","placebo"),time=c(6.06,7,14,37,7.91,19,0.739,1.79,8.6,10.8,7,3.2,13.1,14,4,2.8,5.93,19.1,10.5,6.98),status=c(1,1,0,1,1,1,1,0,1,0,1,1,1,0,1,1,0,1,0,0))
cat("## coxZph#8303018352\n")
try({fit<-coxph(Surv(time, status) ~ log(x1) + g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="log",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(972,196,646,248,83,87,83,20.4,352,158,69.1,45,46.6,93.5,26,82.5,795,53.4,99.6,61),g=c("control","control","control","mid","mid","high","control","control","mid","mid","control","low","mid","low","mid","mid","low","mid","control","low"),time=c(2.5,3.5,2.5,0.413,6.46,1.1,8.6,29.2,1.6,8.71,4.5,5.5,17,3.9,12,3.19,1.45,5.5,2.9,5),status=c(1,0,0,0,1,1,0,1,1,1,0,1,1,1,1,1,1,1,0,1))
cat("## coxZph#8303018444\n")
try({fit<-coxph(Surv(time, status) ~ x1 + g, data = d, ties = "breslow", x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="breslow");z<-cox.zph(f2,transform="log",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(2,0.7000000000000001,1.8,2.2,1.3,3,3.2,2.8000000000000003,1.8,2.2,2.6,2.3000000000000003,2.6,1.7000000000000002,1,1.8,1.9000000000000001,1,1.6,2.1,2),g=c("B","B","B","B","B","B","B","B","A","A","B","C","B","B","B","B","B","B","B","B","B"),time=c(3.4,10.5,5,8.55,8.16,6.06,17.4,19,3.6,23,1.76,1.43,8.6,14.7,2.9,6.8,4.5,2,4.33,13.3,39.3),status=c(1,0,0,1,0,0,0,1,1,1,1,1,1,1,1,0,1,1,1,1,1))
cat("## coxZph#8303019483\n")
try({fit<-coxph(Surv(time, status) ~ g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(4.2,5.93,6.3,4.07,5.11,2.93,4.94,4.76,5.31,4.57,5.94,4.98,6.14,3.75,5.05,4.98,4.98,4.19,5.1,3.82,4.27,2.73,5.77,4.82,5.91,5.96,6.61,3.09,4.54,4.31,6,6.61,3.6,4.49,4.61,5.05,5.61,4.17,4.26,5.6),x2=c(25,27.9,29.4,11.2,29.1,25,26.4,20.2,28,13.4,24.4,21.1,32.1,20,20.8,20.5,26.7,24.9,20.2,21.4,24.5,25.2,24.2,24.5,26.7,23.6,27.2,16.1,27.8,20.6,24.8,27.7,22.8,17.1,23.4,18.3,24.8,21.4,25.4,19.5),g=c("9","9","9","9","9","9","9","10","9","9","9","9","9","9","9","9","9","9","9","9","9","9","9","9","9","9","9","10","9","9","9","9","9","9","9","9","9","9","9","9"),time=c(6.42,12.8,10,0.379,21.3,27,1.1,1.05,5,1.65,25.2,4.6,26,2,7.6,2.6,23,7.94,3.4,11,11,18.4,4.11,12,21.1,4.9,6.99,0.682,7.5,4.27,13,1.8,37,4.93,10,0.53,7.46,22,2.7,4.21),status=c(1,1,1,0,1,1,1,0,1,1,1,1,0,0,0,1,1,0,1,1,0,1,1,1,0,1,1,1,1,1,1,1,0,0,1,0,1,1,1,1))
cat("## coxZph#8303020240\n")
try({fit<-coxph(Surv(time, status) ~ x1 + g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(36.9,37.1,37.9,36.3,36.9,36.8,37.1,37,36.7,37,36.6,360,37.1,37,37.2,37.2,37.2,36.7,36.7,36.8),g=c("群２","群１","群１","群１","群１","群１","群１","群１","男性","男性","男性","男性","男性","対照","対照","対照","対照","対照","対照","対照"),time=c(0.016,2.1,15.6,4.4,7.11,0.9,17,4.71,6,7.88,9,7.1,27.7,8.7,2.2,0.56,8.03,1.07,2.39,1.9),status=c(1,1,1,1,0,1,1,1,1,1,1,0,1,0,0,0,0,0,1,0))
cat("## coxZph#8303022269\n")
try({fit<-coxph(Surv(time, status) ~ g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="identity",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(100006.8,100006.6,100007.8,100006.5,100007.4,100006.3,100007.9,100008.6,100007.4,100008.6,100009,100007.3,100007.7,100008.9,100005.5,100005.4,100009.5,100011.3,100004.5,100008.1,100007.6,100008.9,100007.4,100010.4,100006.4,100008.3,100009.7,100009.4),g=c(2,2,1,1,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3),time=c(7.7,15,2.1,1,13.9,7.1,9,9.5,2.2,16,10,17,10.7,3.64,6.5,44.8,9.5,10,24,2.94,4.1,4.4,2.1,18,27,8.7,6.4,3.3),status=c(1,1,1,0,1,1,1,1,1,1,1,1,0,1,1,0,1,1,0,0,0,1,1,1,0,1,1,1))
cat("## coxZph#8303023460\n")
try({fit<-coxph(Surv(time, status) ~ x1 + factor(g) + factor(g):x1, data = d, ties = "breslow", x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="breslow");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(99,125,115,115,110,135,134,133,121,133,98,124,121,108,105,135,127,134,131,135),x2=c(0.79,0.78,1.05,0.94,1.17,0.9,1.17,0.9,0.99,0.81,0.98,0.99,0.84,0.76,0.71,0.96,0.93,0.56,0.5,0.73),g=c("yes","no","no","no","no","no","no","no","no","unknown","unknown","unknown","unknown","unknown","unknown",NA,"unknown","unknown","unknown","unknown"),time=c(3.9,12.7,9.5,36.3,4.9,8.45,28,15.6,14.6,NA,6,14.6,5.44,1.9,2.61,2.8,9.5,1.2,6.1,6.4),status=c(0,1,1,1,1,1,0,1,1,1,1,1,0,0,1,NA,1,0,1,1))
cat("## coxZph#8303023829\n")
try({fit<-coxph(Surv(time, status) ~ x1 + x2 + g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(-0.000032,0.000066,0.000029,-0.00014,-0.000025,0.00021,0.000162,-0.000146,0.000115,0.000104,-0.000063,0.000173,-0.000156,-0.000164,0.000074,0.000052,-0.000021,-0.000051,-0.000035,-0.00003),g=c("no","no","no","no","no","no","yes","no","no","no","no","no","yes","no","no","no","no","no","no","no"),time=c(2.3,10.2,15,2.49,1.5,8.9,11,3.5,6.25,31.1,2.5,7.8,0.73,5.18,3.3,7.9,9.3,3.6,6.93,4.7),status=c(0,1,0,1,1,0,1,0,0,1,0,0,1,1,0,1,1,1,1,1))
cat("## coxZph#8304000067\n")
try({fit<-coxph(Surv(time, status) ~ x1 + g + x1:g, data = d, ties = "breslow", x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="breslow");z<-cox.zph(f2,transform="log",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(2,3,3,1,4,5,3,3,NA,5,2,3,2,3,3,5,3,3,5,3),g=c("B","B","B","B",NA,"B","B","B","B","B","B","B","B","B","B","B","A","B","B","B"),time=c(5.5,19,14.8,20.5,4.51,1.6,11,7.9,2.38,7.8,0.0685,24,9.5,16.8,0.454,0.715,0.176,18,4.01,0.901),status=c(0,1,1,1,1,0,1,0,0,0,0,1,0,1,1,0,1,1,1,1))
cat("## coxZph#8304000612\n")
try({fit<-coxph(Surv(time, status) ~ x1 + g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(-1.47,-0.01,-1.27,1.12,1.22,0.9,0.53,0.78,-1,1.41,-1.57,0.19,1.8,-0.57,0.63,-1.17,-1.17,-0.82,1.04,-0.18),g=c("placebo","drug2","drug","drug","drug","drug2","drug","placebo","drug2","drug","drug","drug2","drug2","placebo","drug","placebo","drug2","drug","drug2","placebo"),time=c(2.8,8.94,8.4,13,19.8,0.296,2.8,6.1,11.5,16,6.07,8.42,5.19,1.8,22,4.79,6.6,11.6,18.6,4.82),status=c(0,1,1,1,0,0,0,1,1,1,1,1,1,0,0,1,0,1,1,0))
cat("## coxZph#8304001190\n")
try({fit<-coxph(Surv(time, status) ~ x1 + g + x1:g, data = d, ties = "breslow", x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="breslow");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(63.5,52,39.1,34.5,52.1,48,54,60.3,51.8,45,36.5,59.3,50.7,49.3,53.3,67.8,41.8,62.6,49.8,55.2,46.5,49.9,50.1,49.6,50.9,59.6,46.7,42.5,44.3),x2=c(0.74,NA,0.55,0.47,1.05,0.86,0.81,0.81,0.83,0.9,0.58,0.7,0.62,0.72,0.7,0.97,0.84,0.68,0.96,0.92,0.72,0.84,0.64,0.95,0.76,1.17,0.77,0.84,NA),g=c("no","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes"),time=c(0.62,5.26,12,11,6.9,7.07,9,8.1,4,8,4.37,4.74,2.67,6.5,7.28,2.5,14.7,13,7.41,12.8,3.8,10,6.77,5.5,18,4.06,3.28,1.6,2.4),status=c(1,1,1,0,0,1,0,1,1,1,0,1,1,1,1,1,1,1,1,1,1,0,0,1,0,1,1,1,1))
cat("## coxZph#8304001524\n")
try({fit<-coxph(Surv(time, status) ~ x1 + x2 + g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(2,3,2,2,2,3,3,4,3,3,5,3,2,3,3,3,4,3,3,2,2),g=c("unknown","unknown","unknown","unknown","unknown","yes","no","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown"),time=c(3.9,10.3,21.3,5.16,8.52,0.423,4.88,13.9,11.8,7.5,9.3,0.5,3.48,5,2.9,10,7.7,5.8,2.8,5.29,2.7),status=c(1,1,1,1,1,1,0,0,1,1,1,0,1,1,0,1,1,1,1,1,1))
cat("## coxZph#8304002307\n")
try({fit<-coxph(Surv(time, status) ~ x1 + g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(-0.29,-0.06,-0.91,1.42,-1.87,-0.79,0.26,0.47,-1.02,-0.21,0.21,2.15,-0.62,-0.76,20.8,0.22,-0.6,-0.39,1.3,0.57),g=c("yes","unknown","unknown","unknown","yes","yes","yes","yes","other","unknown","no","unknown","yes","unknown","yes","unknown","unknown","unknown","unknown","yes"),time=c(25.9,4.1,13,10,14.2,16.3,6,9.51,1.2,6.3,4.3,3.19,11.7,3.7,15,17.7,8.5,3.58,1.5,18),status=c(1,1,1,0,0,1,1,1,1,0,1,1,1,1,1,1,1,1,1,1))
cat("## coxZph#8304002364\n")
try({fit<-coxph(Surv(time, status) ~ x1 + g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(1.9000000000000001,1.9000000000000001,2.5,2.6,2.3000000000000003,3.6,2,2.4000000000000004,2.1,1.9000000000000001,1.4000000000000001,1.8,2.5,2.1,2.4000000000000004,1.9000000000000001,2.3000000000000003,2.7,1.5,1.8),g=c("unknown","no","no","no","no","unknown","no","no","unknown","no","other","unknown","unknown","no","no","no","yes","no","no","no"),time=c(3.9,24.3,5,3.03,8.8,12.1,8.4,1.8,2.41,3.6,2.8,21.8,10.6,9.3,12,11,1.1,3.4,13,7.4),status=c(1,0,0,1,1,1,1,1,1,0,1,1,1,0,1,0,1,0,0,1))
cat("## coxZph#8304002451\n")
try({fit<-coxph(Surv(time, status) ~ g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(325,236,124,362,273,151,302,226,382,317,239,265,248,295,280,272,266,234,NA,266),x2=c(243,277,232,315,161,200,242,214,243,188,274,222,212,283,NA,232,185,230,216,205),g=c(2.5,2.5,5,1,1,1,1,1,1,1,1,1,1,1,0.5,0.5,0.5,0.5,0.5,0.5),time=c(12.1,5.2,1.33,1.38,6.9,2.82,4.7,2.9,25,4.1,0.61,8.95,10.4,3.81,15,6.6,0.79,5.5,11.1,8.2),status=c(1,1,0,0,1,1,1,1,0,1,1,1,0,1,0,0,0,0,1,1))
cat("## coxZph#8304003077\n")
try({fit<-coxph(Surv(time, status) ~ x1 + x2 + factor(g), data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="log",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(36.7,37.3,36.8,35.6,37.5,36.9,36.1,36.6,36.9,36.9,36.2,36.3,36.6,36.1,36.6,37.4,37.1,37.5,37.2,36.7,36.9,36.9,36.2,37.6,37.3,36.2,36.8,37.9,36.8,36.9,36.7,37.1,37.5,36.7,36.3,37,37,36.2,37,35.4,37.6,36.3,36.7,36.2,36.2,36.2,35.2,36.7,36.3,36.8,36.3,36.8,36.6,37.5,37.2,36.4,35.7,36.2,36.3,37.3,37.2),x2=c(0.21,-1.27,-0.11,1.26,1.97,-0.9,2.08,-0.25,-0.14,0.34,1.11,0.11,-0.77,-0.1,-0.18,0.28,-0.39,1.24,0.55,-0.92,2,0.45,0.94,-0.1,-0.02,0.34,-0.43,1.62,0.28,1.39,-0.43,-0.35,0.89,-0.81,-0.71,-1.09,-0.15,-0.85,0.4,-0.73,2.05,-1.1,-1.03,0.51,-0.32,-1.5,0.52,-0.86,-0.23,1.04,-1.26,-0.63,0.74,-0.7,-1.16,-1.28,-1.49,-0.57,0.82,1.07,-1.44),g=c("placebo","placebo","placebo","placebo","placebo","placebo","placebo","placebo","placebo","placebo","placebo","placebo","placebo","placebo","placebo","placebo","placebo","placebo","placebo","placebo","placebo","placebo","placebo","drug","placebo","placebo","placebo","placebo","placebo","placebo","placebo","placebo","placebo","placebo","placebo","placebo","placebo","placebo","placebo","placebo","placebo","placebo","drug2","placebo","placebo","placebo","placebo","placebo","placebo","placebo","placebo","placebo","placebo","placebo","placebo","placebo","placebo","placebo","drug2","placebo","placebo"),time=c(7.9,6.4,2.23,3.4,3.82,2.7,4.09,0.126,6.1,3.7,4.6,4.3,2,2.49,0.96,1.64,2.56,4.5,3.6,0.34,7.3,7.71,3.7,32,7.3,3.5,5.08,3.05,3.1,5.71,4.2,1.83,7,1,3.25,7.09,2.48,1.54,4.2,6.35,2.7,2.9,7.1,8,3.2,3.57,6.94,2.65,0.37,7.65,6.76,7.74,2.27,3.9,2.52,1.41,1.68,9.9,1.19,3,7.5),status=c(0,1,0,0,1,1,0,0,1,0,1,0,0,1,1,1,0,1,1,1,1,1,0,1,1,1,1,1,1,0,1,1,1,1,0,1,1,1,0,1,0,1,0,1,1,1,0,0,1,1,0,1,1,1,0,0,1,0,1,1,1))
cat("## coxZph#8304003669\n")
try({fit<-coxph(Surv(time, status) ~ x1 + g + x1:g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(-0.81,-0.71,-1.09,0.93,-1.99,-0.6,0.06,-0.58,-1.63,-0.93,0.12,-0.18,0.05,-0.15,1.54,-0.07,0.65,-0.63,-0.57,0.52),x2=c(2,3,3,6,2,3,3,3,1,3,4,5,3,3,6,4,6,3,2,3),g=c("B","C","C","C","C","A","A","A","A","A","A","A","A","A","A","A","A","A","A","A"),time=c(2.2,1.69,3.36,3.6,7.3,1.39,4.88,7.33,10.5,2.6,2.71,2.2,5.9,4.6,2.7,6.9,22.7,4.03,11.3,6.9),status=c(0,0,1,1,0,0,0,1,1,0,0,1,1,1,0,1,0,1,1,1))
cat("## coxZph#8304003846\n")
try({fit<-coxph(Surv(time, status) ~ x2 + g + x2:g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="identity",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(0.00000364,0.00000365,0.00000372,0.00000369,0.00000371,0.0000036,0.00000366,0.00000363,0.00000369,0.00000367,0.00000367,0.00000371,0.00000375,0.00000364,0.00000364,0.00000372,0.00000362,0.00000365,0.00000376,0.00000372,0.00000368,0.0000037,0.00000373,0.00000365),g=c("unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","yes","unknown","unknown","unknown","unknown","unknown","no","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown"),time=c(18,6.49,8.1,10,9.9,9.2,3.28,7.6,7.35,1.5,7.9,8.89,11,15,4.3,9.64,7.7,12.1,7.54,3.92,17.6,11.7,6.9,11.5),status=c(1,0,0,0,0,1,0,1,1,1,1,1,0,0,1,1,1,0,1,1,1,1,1,0))
cat("## coxZph#8304004168\n")
try({fit<-coxph(Surv(time, status) ~ g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(41.7,56.1,42.7,48.2,61.7,47.6,49.4,68.4,30.9,63.6,47.1,52.3,30.9,38.4,43.8,42.2,65.9,59.6,54.8,50.2),g=c("yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","yes","no","no","yes","yes","yes","yes","yes","yes"),time=c(18.5,4.3,15,6.2,3.7,23,5.1,3.51,18.7,22,19.8,15,1.88,1.62,7.88,23,7.8,23.8,13.2,11),status=c(1,1,0,1,0,1,1,1,1,1,0,0,1,0,1,0,1,1,1,1))
cat("## coxZph#8304004370\n")
try({fit<-coxph(Surv(time, status) ~ x1 + g, data = d, ties = "breslow", x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="breslow");z<-cox.zph(f2,transform="rank",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(106000000000000,105000000000000,136000000000000,100000000000000,120000000000000,118000000000000,125000000000000,105000000000000,89000000000000,138000000000000,111000000000000,129000000000000,101000000000000,120000000000000,NA,119000000000000,77000000000000,111000000000000,140000000000000,109000000000000),x2=c(24.7,20.8,27.3,23.2,27.3,27,26.3,23,17,26.8,22.2,26.5,25.1,25.9,21.8,27.3,18,18.9,30.7,22.3),g=c("high","high","high","high","high","low",NA,"low","low",NA,"mid","mid","mid","control","control","control","control","control","control","control"),time=c(1.7,8.3,16,9.1,10.1,1.46,8.39,2.54,4.2,3.6,5.1,19.5,8.92,22.8,3.2,1.1,10.7,12,23.5,7.1),status=c(0,1,1,0,0,0,1,0,0,0,0,1,1,1,0,1,1,0,1,0))
cat("## coxZph#8304004786\n")
try({fit<-coxph(Surv(time, status) ~ g, data = d, ties = "breslow", x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="breslow");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(111,95,93,140,97,109,102,111,118,128,125,129,109,90,97,138,133,135,116,120,106),x2=c(1.63,-1.61,-0.04,-0.31,-0.9,-1.47,0.69,-0.97,-1.16,0.56,-0.13,-1.97,1.35,-0.48,-1.63,0.53,2.7,0.81,-0.58,0.09,-0.52),g=c("drug2","drug","drug2","placebo","drug2","drug","drug2","drug","drug2","drug","drug","drug2","drug2","drug2","drug","drug2","drug2","drug2","drug","drug2","drug"),time=c(2.2,13.8,7,1.8,5.8,5.1,3.86,5.77,3.78,7.52,3.68,6.2,2.15,6.1,8.74,4.5,3.82,6.14,11.2,23,15),status=c(1,0,1,1,1,1,1,1,1,1,1,1,0,1,1,1,1,1,0,1,0))
cat("## coxZph#8304005316\n")
try({fit<-coxph(Surv(time, status) ~ x1 + x2 + g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="rank",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(19718,19760,19451,19553,19542,19516,19766,19865,19527,19747,19593,19904,19923,19673,19570,19701,19613,19771,19554,19766,19624,19733,19604,19800),g=c("unknown","unknown","no","unknown","unknown","yes","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","unknown","no","unknown"),time=c(18.1,23,1.05,5.23,20,0.049,1.9,18.3,2.9,0.38,16,8.8,13.7,6.97,7.46,24,1.8,7.26,8.62,4.4,14.8,6.59,10.3,3.02),status=c(1,0,1,0,1,1,1,1,0,0,1,1,0,1,0,0,1,1,0,1,1,0,1,1))
cat("## coxZph#8304008002\n")
try({fit<-coxph(Surv(time, status) ~ x1 + g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(2.2,2.2,2.3000000000000003,2.3000000000000003,2.4000000000000004,2.4000000000000004,1.8,2.4000000000000004,1.2000000000000002,1.1,1.8,1.6,2,2.4000000000000004,2.3000000000000003,1.9000000000000001,2.2,1.2000000000000002,2.4000000000000004,2,1.8,1.2000000000000002,1.8,1.9000000000000001,2.3000000000000003),g=c("placebo","drug2","drug2","drug2","drug2","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug"),time=c(0.07,3.4,7.95,6.5,2,7.8,10.1,10,0.75,4.49,8.08,15.3,3.44,10.8,12,14,1.2,2.1,8.65,11,4.16,9.47,6.5,13.7,7.5),status=c(1,1,0,0,1,0,0,1,1,0,1,0,1,1,1,1,1,1,1,1,1,1,1,1,1))
cat("## coxZph#8304010940\n")
try({fit<-coxph(Surv(time, status) ~ g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(8.8,8.9,8,6.5,7.8,5.7,4.1,10.2,7,6.7,9.5,7.8,6.8,7,8.6,8.3,6,4.5,6.1,7.6),x2=c(38,35.9,37,37,37.3,37.3,36.8,36.9,36.8,36.5,37,36.7,36.8,37,37.7,36.6,36.7,37.8,36.8,36.3),g=c("mid","low","control","low","control","low","control","high","mid","low","control","low","high","low","control","control","high","high","control","control"),time=c(2.3,4.7,3.41,9.88,3.03,17.1,9.23,3,1.5,9.38,3.49,4.8,8.5,4.48,5.1,13.9,10.3,12.9,7.54,7.48),status=c(0,1,1,0,1,1,0,1,1,1,1,1,1,1,0,0,1,0,1,0))
cat("## coxZph#8304011685\n")
try({fit<-coxph(Surv(time, status) ~ x1 + x2 + g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="rank",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(61,58.1,52.4,43.9,32.5,49.6,26.6,47.4,44.5,66.7,52.5,46.5,55.7,33.3,50,46.8,43.9,40,44,39.8,68.6,41.5,55.4,51.3,64.5),x2=c(139,134,143,121,111,122,115,126,118,125,141,123,122,137,107,102,108,121,134,110,125,132,130,137,121),g=c("群１","群１","対照","群２","群２","群２","群２","群２","群２","群２","群２","群２","群２","男性","男性","男性","男性","男性","男性","男性","男性","男性","男性","男性","男性"),time=c(1.2,21.5,41,0.877,2.2,12,1.8,2,0.157,14,2,3.2,4.09,6.74,0.239,0.681,2,9.8,10.2,2,0.54,7.4,3.3,0.818,5.3),status=c(0,1,1,1,1,0,1,1,0,0,0,0,1,0,1,0,1,1,1,0,1,1,1,1,0))
cat("## coxZph#8304012070\n")
try({fit<-coxph(Surv(time, status) ~ log(x1) + x2 + g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="log",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(3,3,3,3,4,4,5,4,2,2,2,4,3,5,4,6,5,4,5,4,6,5,4,6,3,4,5,5),g=c("drug2","placebo","placebo","placebo","placebo","placebo","placebo","placebo","placebo","placebo","placebo","placebo","placebo","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug","drug"),time=c(0.44,9.67,3.75,9.43,0.244,6.43,1.31,6.08,6,16,1.77,12,5.42,11,10.1,12.2,1.19,15.1,1.7,3.79,5.93,4.3,8.73,3.75,6.05,12.4,11,5.3),status=c(1,1,0,1,0,0,1,1,0,1,1,0,0,1,0,1,0,1,1,1,1,1,1,0,0,1,0,0))
cat("## coxZph#8304012192\n")
try({fit<-coxph(Surv(time, status) ~ log(x1) + g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="log",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(230,136,128,217,111,138,222,112,105,246,118,104,228,123,95,226,134,124,241,119,109,221,136,120,208,128,114,221,103,111,219,116,114,211,110,103,241,126),g=c("10","10","10","10","10","10","10","10","10","10","10","10","10","10","10","10","10","10","10","10","9","10","9","10","10","10","10","10","10","10","10","10","10","10","10","10","10","10"),time=c(5.23,3.1,1.66,14.3,12.7,6.4,13,2.3,10.7,6.25,2.3,21.7,16,4,2.1,10,6.83,7.4,3.9,6.7,1.56,3.98,8.7,8.03,5.1,3.9,14,0.186,8.29,4.9,7.31,17.8,7.89,6.94,0.695,4.6,4.36,3.2),status=c(1,1,1,1,1,1,1,1,0,1,1,1,0,0,1,0,0,1,1,0,0,1,1,1,0,1,1,1,1,1,1,1,1,1,0,1,1,1))
cat("## coxZph#8304012530\n")
try({fit<-coxph(Surv(time, status) ~ x1 + g + x1:g, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(2.4000000000000004,1.3,1.6,2.2,1.9000000000000001,1.9000000000000001,1.6,1.3,1.6,1.7000000000000002,2.8000000000000003,2.4000000000000004,2.5,2.1,1.3,0.2,2,2.3000000000000003,2.8000000000000003,1.7000000000000002),x2=c(285,172,213,266,229,219,193,196,143,266,330,339,327,222,172,88,224,330,375,148),g=c(0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1),time=c(1.9,8,5.69,3.8,0.168,4.66,6.6,15,1.5,26,6.9,40,17,15.4,0.875,3.6,13.2,25.8,17.1,4),status=c(1,1,0,1,0,1,1,1,0,0,1,1,1,0,0,1,1,0,1,1))
cat("## coxZph#8304012770\n")
try({fit<-coxph(Surv(time, status) ~ x1 + x2 + factor(g) + x1:factor(g), data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="km",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
d<-data.frame(x1=c(50000,40000,40000,50000,50000,70000,50000,50000,40000,60000,20000,40000,10000,30000,40000,70000,60000,20000,60000,30000),g=c("placebo","drug2","drug3","drug3","placebo","placebo","drug2","drug2","drug2","drug3","drug3","drug","placebo","placebo","drug","drug2","drug3","drug2","drug","drug"),time=c(0.58,10.3,5.9,19.7,16,3.3,2.5,26,7,13,12.8,5.5,9.23,0.75,6.57,0.69,8.24,8.24,2.9,0.47),status=c(1,1,0,1,0,1,0,0,1,1,1,1,1,1,1,1,1,1,0,1))
cat("## coxZph#8304013213\n")
try({fit<-coxph(Surv(time, status) ~ x1 + g + g:x1, data = d, x=TRUE, y=TRUE)
b<-coef(fit);k0<-which(!is.na(b));X<-fit$x[,k0,drop=FALSE];b<-b[k0]
w<-which(abs(b)*apply(X,2,function(v)diff(range(v)))>=15)
sets<-c(as.list(w),if(length(w)>1)combn(w,2,simplify=FALSE))
for(k in sets){ if(length(b)<=length(k)) next
r<-try({f2<-coxph(fit$y~X[,-k,drop=FALSE]+offset(drop(X[,k,drop=FALSE]%*%b[k])),init=b[-k],control=coxph.control(iter.max=0),ties="efron");z<-cox.zph(f2,transform="identity",terms=FALSE);z$table[nrow(z$table),]},silent=TRUE)
if(!inherits(r,"try-error")) cat("OFF",length(k),r[1],r[2],"\n") else cat("BAD",length(k),"\n")} })
