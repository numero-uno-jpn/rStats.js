# 1.35.0 mixed (experiments/feat135-mixed-log.md): rStats.js's glmer fails ("PIRLS loop resulted in NaN value", in
# lme4's initial PIRLS at nAGQ = 0) on the first bootstrap response of the Gamma case of oracle/mixedboot.R. Does lme4
# fit the same response (rStats.js's simulation, 17 digits)?
suppressPackageStartupMessages(library(lme4))
d <- data.frame(
  y = c(1.2116769432878083,1.0422278105774265,4.158464945924174,3.993054179564698,1.087336247626499,5.313389457615775,0.9699058189513444,2.776218173181822,1.4169097392887615,3.3416665156530185,1.9509626982933925,9.49531657022463,2.015010708986473,4.340221112942463,3.2525743353360648,2.1878678784679617,1.2982359806452026,4.348368775675757,3.5498610627346965,1.8763358363384657,0.9087709322775824,2.7623012858227614,3.988983169094826,3.9457063477206398,2.7229620918749124,1.3195370316246202,3.1784921145441145,2.781003317672619,1.4689726783262747,3.0981355377964954),
  x = c(-0.984,-0.071,1.059,1.111,-1.191,0.811,-1.261,0.052,-0.631,0.471,-0.434,1.745,-0.265,-0.415,0.116,-0.64,-0.749,2.012,0.515,-0.693,-1.227,0.529,1.996,0.22,0.242,-0.153,0.184,0.788,-0.555,-0.632),
  g = rep(paste0("k", 1:6), each = 5))
f <- glmer(y ~ x + (1 | g), data = d, family = Gamma())
cat(sprintf("theta %.10g fixef %s sigma %.10g\n", getME(f, "theta"), paste(sprintf("%.10g", fixef(f)), collapse = " "), sigma(f)))
f0 <- glmer(y ~ x + (1 | g), data = d, family = Gamma(), nAGQ = 0L)
cat(sprintf("nAGQ 0: theta %.10g fixef %s\n", getME(f0, "theta"), paste(sprintf("%.10g", fixef(f0)), collapse = " ")))
