# 台帳で open のままの 97 種類 (watch1521m、2026-12-31 05 時台)

2026-12-25 に「未判定」で台帳に載せ (1 種類だけ 12-30)、`new.sh` の集計からは外れていた種類。計 2,600 件。ふつうのデータで多い順に並べた。
新しい件数と例は `tools/open.sh` で読む。判定したら台帳 (`fuzz.mjs judge` か `config/ledger.json`) に r・tie・fault を書き、ここに印を付ける。

## rq

- [ ] `rq | summary | value | lo`: 598 件 (ふつうのデータ 115)。例 rq#2400000058p・rq#2400000659・rq#2400001169。summary `lo:gdrug3` rStats.js 3.446851、R 2.657808
- [ ] `rq | summary | value | hi`: 119 件 (ふつうのデータ 33)。例 rq#2400000872・rq#2400001848p・rq#2400003542p。summary `hi:log(x1)` rStats.js 0.820908、R 0.810894
- [ ] `rq | summary | value | se`: 94 件 (ふつうのデータ 8)。例 rq#2400008306・rq#2400009209・rq#2400009816。summary `se:(Intercept)` rStats.js 8.524969、R 1.604192
- [ ] `rq | summary | value | p`: 11 件 (ふつうのデータ 0)。例 rq#2400002856・rq#2400019404・rq#2400020290。summary `p:(Intercept)` rStats.js 0.3061032、R 0.3080662
- [ ] `rq | summary | value | stat`: 6 件 (ふつうのデータ 0)。例 rq#2400002417・rq#2400072443・rq#2400094077。summary `stat:(Intercept)` rStats.js 3.064291、R 3.084465

## rma(REML)

- [ ] `rma(REML) | fit | r-error | Fish#r scoring algorithm did not conv#rg# S# 'h#lp(rma)' for possibl# `: 418 件 (ふつうのデータ 119)。例 rma#2400000989・rma#2400001047・rma#2400001667。fit `:` rStats.js a result、R Fisher scoring algorithm did not converge. See 'help(rma)' for possible remedies.

## tsTools(holtWinters)

- [ ] `tsTools(holtWinters) | test | value | est`: 281 件 (ふつうのデータ 77)。例 tsTools#2400005713・tsTools#2400006745・tsTools#2400012443。test `est:beta` rStats.js 0、R 0.06438785
- [ ] `tsTools(holtWinters) | test | r-error | optimization failur#`: 154 件 (ふつうのデータ 37)。例 tsTools#2400024757p・tsTools#2400034612・tsTools#2400047889。test `:` rStats.js a result、R optimization failure

## arima(CSS-ML)

- [ ] `arima(CSS-ML) | fit | r-error | non#stationary AR part from CSS`: 26 件 (ふつうのデータ 10)。例 arima#2400000473p・arima#2400000537・arima#2400000905p。fit `:` rStats.js a result、R non-stationary AR part from CSS
- [ ] `arima(CSS-ML) | fit | js-nan | se`: 17 件 (ふつうのデータ 2)。例 arima#2400000004・arima#2400000143・arima#2400000844。fit `se:ma2` rStats.js NaN、R 0.237125
- [ ] `arima(CSS-ML) | fit | value | est`: 12 件 (ふつうのデータ 0)。例 arima#2400000594・arima#2400000750・arima#2400001803。fit `est:ar1` rStats.js 0.7329745、R 0
- [ ] `arima(CSS-ML) | fit | r-error | non#stationary s#asonal AR part from CSS`: 5 件 (ふつうのデータ 0)。例 arima#2400000528・arima#2400002451・arima#2400002952。fit `:` rStats.js a result、R non-stationary seasonal AR part from CSS
- [ ] `arima(CSS-ML) | fit | value | se`: 2 件 (ふつうのデータ 0)。例 arima#2400003012・arima#2400004908。fit `se:ar1` rStats.js 3.7674、R 3.66495

## glm(binomial)

- [ ] `glm(binomial) | summary | value | se`: 49 件 (ふつうのデータ 3)。例 glm#2400005981・glm#2400009891・glm#2400014681。summary `se:(Intercept)` rStats.js 1260588000.0、R 1942830000.0
- [ ] `glm(binomial) | summary | converged | flag`: 32 件 (ふつうのデータ 3)。例 glm#2400015067・glm#2400035765p・glm#2400042939。summary `flag:converged` rStats.js 1、R 0
- [ ] `glm(binomial) | anova | value | val`: 24 件 (ふつうのデータ 3)。例 glm#2400057429・glm#2400074878・glm#2400114277。anova `val:Deviance|x1` rStats.js 2.779261、R 2.775962

## glmNb

- [ ] `glmNb | summary | value | est`: 33 件 (ふつうのデータ 8)。例 glmNb#2400000178・glmNb#2400002179・glmNb#2400004500。summary `est:(Intercept)` rStats.js -0.9072221、R -0.8341164
- [ ] `glmNb | fit | js-error | Error: inn#r loop #; cannot corr#ct st#p siz#`: 2 件 (ふつうのデータ 1)。例 glmNb#2400002911p・glmNb#2400009190。fit `:` rStats.js Error: inner loop 2; cannot correct step size、R a result
- [ ] `glmNb | fit | r-error | inn#r loop #; cannot corr#ct st#p siz#`: 2 件 (ふつうのデータ 0)。例 glmNb#2400000137・glmNb#2400032521。fit `:` rStats.js a result、R inner loop 2; cannot correct step size
- [ ] `glmNb | summary | value | p`: 2 件 (ふつうのデータ 0)。例 glmNb#2400000868・glmNb#2400025755。summary `p:x2` rStats.js 0.4765841、R 0.4729396
- [ ] `glmNb | summary | r-nan | se`: 2 件 (ふつうのデータ 0)。例 glmNb#2400004717・glmNb#2400015371。summary `est:(Intercept)` rStats.js 2.254613、R 2.165456
- [ ] `glmNb | summary | js-nan | se`: 2 件 (ふつうのデータ 0)。例 glmNb#2400028209・glmNb#2400045071。summary `est:(Intercept)` rStats.js 1.569742、R 1.781523

## rma(EB)

- [ ] `rma(EB) | fit | r-error | Fish#r scoring algorithm did not conv#rg# S# 'h#lp(rma)' for possibl# `: 42 件 (ふつうのデータ 5)。例 rma#2400014974・rma#2400024381・rma#2400026843。fit `:` rStats.js a result、R Fisher scoring algorithm did not converge. See 'help(rma)' for possible remedies.
- [ ] `rma(EB) | fit | value | val`: 1 件 (ふつうのデータ 1)。例 rma#2400020992p。fit `val:I2` rStats.js 13.74721、R 13.83364
- [ ] `rma(EB) | fit | value | est`: 3 件 (ふつうのデータ 0)。例 rma#2400038562・rma#2400093811・rma#2400176494。fit `est:1` rStats.js 3.044329e-06、R 3.030831e-06

## coxph

- [ ] `coxph | curves | value | est`: 15 件 (ふつうのデータ 3)。例 coxph#2400004327・coxph#2400009955・coxph#2400011959p。curves `est:1@33` rStats.js 0.8067258、R 0.6756579
- [ ] `coxph | curves | r-error | contrasts can b# appli#d only to factors with # or mor# l#v#ls`: 4 件 (ふつうのデータ 1)。例 coxph#2400001009・coxph#2400010814p・coxph#2400024037。curves `:` rStats.js a result、R contrasts can be applied only to factors with 2 or more levels
- [ ] `coxph | fit | r-nan | est`: 4 件 (ふつうのデータ 1)。例 coxph#2400021782p・coxph#2400028596・coxph#2400033745。fit `est:x1` rStats.js -48995.63、R -39183.29
- [ ] `coxph | curves | r-error | factor g has n#w l#v#ls #`: 6 件 (ふつうのデータ 0)。例 coxph#2400000507・coxph#2400000788・coxph#2400011382。curves `:` rStats.js a result、R factor g has new levels yes
- [ ] `coxph | curves | js-nan | lo`: 2 件 (ふつうのデータ 0)。例 coxph#2400029801・coxph#2400039317。curves `lo:1@19` rStats.js NaN、R 0
- [ ] `coxph | curves | r-error | NA/NaN/Inf in for#ign function call (arg #)`: 1 件 (ふつうのデータ 0)。例 coxph#2400029668。curves `:` rStats.js a result、R NA/NaN/Inf in foreign function call (arg 4)

## arima(CSS)

- [ ] `arima(CSS) | fit | converged | flag`: 3 件 (ふつうのデータ 2)。例 arima#2400009035・arima#2400009310p・arima#2400009328p。fit `flag:converged` rStats.js 0、R 1
- [ ] `arima(CSS) | fit | js-nan | se`: 9 件 (ふつうのデータ 1)。例 arima#2400001494・arima#2400001754・arima#2400002042。fit `se:ma1` rStats.js NaN、R 9.46573
- [ ] `arima(CSS) | predict | value | est`: 1 件 (ふつうのデータ 1)。例 arima#2400006647p。predict `est:1` rStats.js 2.807933、R 2.410798
- [ ] `arima(CSS) | fit | value | se`: 1 件 (ふつうのデータ 0)。例 arima#2400001612。fit `se:ar1` rStats.js 0.1454118、R 80.06454

## glm(Gamma)

- [ ] `glm(Gamma) | fit | r-error | inn#r loop #; cannot corr#ct st#p siz#`: 19 件 (ふつうのデータ 1)。例 glm#2400027692・glm#2400044226・glm#2400068701。fit `:` rStats.js a result、R inner loop 1; cannot correct step size
- [ ] `glm(Gamma) | summary | converged | flag`: 13 件 (ふつうのデータ 1)。例 glm#2400019335・glm#2400066999・glm#2400091229。summary `flag:converged` rStats.js 0、R 1
- [ ] `glm(Gamma) | anova | r-error | inn#r loop #; cannot corr#ct st#p siz#`: 3 件 (ふつうのデータ 1)。例 glm#2400298546・glm#2400315606p・glm#2400407936。anova `:` rStats.js a result、R inner loop 1; cannot correct step size
- [ ] `glm(Gamma) | anova | value | val`: 17 件 (ふつうのデータ 0)。例 glm#2400045456・glm#2400045932・glm#2400066961。anova `val:Deviance|x1` rStats.js 2.262164、R 0.599904
- [ ] `glm(Gamma) | summary | r-nan | val`: 3 件 (ふつうのデータ 0)。例 glm#2400363656・glm#2400382355・glm#2400416283。summary `val:aic` rStats.js -274.8746、R NaN

## glm(poisson)

- [ ] `glm(poisson) | anova | value | val`: 16 件 (ふつうのデータ 3)。例 glm#2400008431p・glm#2400062113・glm#2400064204。anova `val:Deviance|x2` rStats.js 0.2907603、R 0

## lmer

- [ ] `lmer | summary | value | df`: 24 件 (ふつうのデータ 2)。例 lmer#2400000563・lmer#2400000974・lmer#2400001580。summary `df:(Intercept)` rStats.js 10.33494、R 10.4755
- [ ] `lmer | anova | value | val`: 5 件 (ふつうのデータ 0)。例 lmer#2400000904・lmer#2400005443・lmer#2400005538。anova `val:x1` rStats.js 149.1238、R 206723.8
- [ ] `lmer | fit | value | est`: 5 件 (ふつうのデータ 0)。例 lmer#2400002937・lmer#2400006758・lmer#2400007830。fit `est:(Intercept)` rStats.js -8882716.0、R -8912246.0
- [ ] `lmer | fit | value | sd`: 3 件 (ふつうのデータ 0)。例 lmer#2400000165・lmer#2400001059・lmer#2400010505。fit `sd:id x1` rStats.js 6.993691e-45、R 1.403492e-05
- [ ] `lmer | fit | r-error | Downdat#d VtV is not positiv# d#finit#`: 3 件 (ふつうのデータ 0)。例 lmer#2400001340・lmer#2400003563・lmer#2400007788。fit `:` rStats.js a result、R Downdated VtV is not positive definite
- [ ] `lmer | anova | r-error | incorr#ct numb#r of subscripts on matrix`: 2 件 (ふつうのデータ 0)。例 lmer#2400001463・lmer#2400008012。anova `:` rStats.js a result、R incorrect number of subscripts on matrix
- [ ] `lmer | fit | value | se`: 1 件 (ふつうのデータ 0)。例 lmer#2400005550。fit `se:x1` rStats.js 3.10034、R 3.976299
- [ ] `lmer | fit | js-error | Error: lm#r: th# crit#rion d#cr#as#s without bound as th#ta grows (th#`: 1 件 (ふつうのデータ 0)。例 lmer#2400006648。fit `:` rStats.js Error: lmer: the criterion decreases without bound as theta grows (the response is fitted exactly by the fixed and random effects, so the residual variance tends to 0)、R a result

## rma(ML)

- [ ] `rma(ML) | fit | r-error | Fish#r scoring algorithm did not conv#rg# S# 'h#lp(rma)' for possibl# `: 38 件 (ふつうのデータ 2)。例 rma#2400005965・rma#2400008375・rma#2400020014。fit `:` rStats.js a result、R Fisher scoring algorithm did not converge. See 'help(rma)' for possible remedies.

## arima(ML)

- [ ] `arima(ML) | fit | value | est`: 6 件 (ふつうのデータ 1)。例 arima#2400000044p・arima#2400001555・arima#2400002411。fit `est:ar1` rStats.js -0.3726315、R -0.3776249
- [ ] `arima(ML) | fit | js-nan | se`: 12 件 (ふつうのデータ 0)。例 arima#2400000945・arima#2400001160・arima#2400001588。fit `se:ma1` rStats.js NaN、R 0.2160479
- [ ] `arima(ML) | fit | value | se`: 6 件 (ふつうのデータ 0)。例 arima#2400003626・arima#2400005747・arima#2400006326。fit `se:ar1` rStats.js 699.1784、R 665.1073

## glmer(binomial)

- [ ] `glmer(binomial) | summary | value | est`: 16 件 (ふつうのデータ 1)。例 glmer#2400000060・glmer#2400000777・glmer#2400001788。summary `est:(Intercept)` rStats.js 3.877305、R 3.382018
- [ ] `glmer(binomial) | fit | r-error | pwrssUpdat# did not conv#rg# in (maxit) it#rations`: 7 件 (ふつうのデータ 0)。例 glmer#2400000083・glmer#2400002853・glmer#2400003607。fit `:` rStats.js a result、R pwrssUpdate did not converge in (maxit) iterations

## clm

- [ ] `clm | case | js-timeout`: 2 件 (ふつうのデータ 1)。例 clm#2400000879・clm#2400007382p。case `:` rStats.js TIMEOUT、R absent
- [ ] `clm | fit | r-error | Cannot comput# N#wton st#p at it#ration #`: 4 件 (ふつうのデータ 0)。例 clm#2400000598・clm#2400001240・clm#2400003633。fit `:` rStats.js a result、R Cannot compute Newton step at iteration 99
- [ ] `clm | fit | r-error | infinit# or missing valu#s in 'x'`: 1 件 (ふつうのデータ 0)。例 clm#2400003311。fit `:` rStats.js a result、R infinite or missing values in 'x'
- [ ] `clm | confint | r-error | Cannot comput# N#wton st#p at it#ration #`: 1 件 (ふつうのデータ 0)。例 clm#2400003715。confint `:` rStats.js a result、R Cannot compute Newton step at iteration 0
- [ ] `clm | confint | value | hi`: 1 件 (ふつうのデータ 0)。例 clm#2400005415。confint `hi:log(x1)` rStats.js -0.5030701、R -1.214907
- [ ] `clm | summary | js-nan | stat`: 1 件 (ふつうのデータ 0)。例 clm#2400006119。summary `stat:1|2` rStats.js NaN、R -3.082516

## influence

- [ ] `influence | influence | r-nan | est`: 94 件 (ふつうのデータ 0)。例 influence#2400000993・influence#2400002343・influence#2400003621。influence `est:cook 2` rStats.js 5.018089e-36、R NaN

## rma(EE)

- [ ] `rma(EE) | fit | r-nan | stat`: 58 件 (ふつうのデータ 0)。例 rma#2400000739・rma#2400003872・rma#2400006353。fit `se:1` rStats.js 0.6073044、R 0

## Anova

- [ ] `Anova | anova | value | val`: 37 件 (ふつうのデータ 0)。例 Anova#2400002496・Anova#2400004918・Anova#2400008025。anova `val:ss factor(g)` rStats.js 1953.013、R 1934.029
- [ ] `Anova | anova | js-nan | stat`: 4 件 (ふつうのデータ 0)。例 Anova#2400006069・Anova#2400014021・Anova#2400070900。anova `val:ss x1` rStats.js 0、R 0.2385515
- [ ] `Anova | anova | r-nan | val`: 3 件 (ふつうのデータ 0)。例 Anova#2400003446・Anova#2400121336・Anova#2400128881。anova `val:ss x1` rStats.js 5.369456e-07、R NaN

## nls(logis)

- [ ] `nls(logis) | fit | js-error | Error: st#p factor r#duc#d b#low minFactor`: 17 件 (ふつうのデータ 0)。例 nls#2400016565・nls#2400025501・nls#2400025616。fit `:` rStats.js Error: step factor reduced below minFactor、R a result
- [ ] `nls(logis) | fit | r-error | st#p factor # r#duc#d b#low 'minFactor' of #`: 16 件 (ふつうのデータ 0)。例 nls#2400006737・nls#2400009189・nls#2400013777。fit `:` rStats.js a result、R step factor 0.000488281 reduced below 'minFactor' of 0.000976562
- [ ] `nls(logis) | fit | js-error | Error: singular gradi#nt: singular gradi#nt matrix; param#t#rs ar# not`: 3 件 (ふつうのデータ 0)。例 nls#2400066538・nls#2400101046・nls#2400151804。fit `:` rStats.js Error: singular gradient: singular gradient matrix; parameters are not locally identifiable、R a result
- [ ] `nls(logis) | summary | value | est`: 2 件 (ふつうのデータ 0)。例 nls#2400029052・nls#2400088605。summary `est:a` rStats.js 7.38e-05、R 7.870857e-05

## loess(symmetric)

- [ ] `loess(symmetric) | fit | value | est`: 28 件 (ふつうのデータ 0)。例 loess#2400004537・loess#2400004968・loess#2400006485。fit `est:1` rStats.js 5.59583、R 5.601753
- [ ] `loess(symmetric) | predict | value | est`: 3 件 (ふつうのデータ 0)。例 loess#2400033799・loess#2400034917・loess#2400041777。predict `est:2` rStats.js 2004.949、R -8010.374

## coxZph

- [ ] `coxZph | fit | js-error | Rang#Error: contrasts can b# appli#d only to factors with # or mor# l#`: 13 件 (ふつうのデータ 0)。例 coxZph#2400006014・coxZph#2400174107・coxZph#2400189208。fit `:` rStats.js RangeError: contrasts can be applied only to factors with 2 or more levels、R a result
- [ ] `coxZph | fit | r-error | infinit# argum#nt in coxph#wt#st`: 8 件 (ふつうのデータ 0)。例 coxZph#2400037676・coxZph#2400127957・coxZph#2400135224。fit `:` rStats.js a result、R infinite argument in coxph.wtest
- [ ] `coxZph | zph | value | p`: 4 件 (ふつうのデータ 0)。例 coxZph#2400479672・coxZph#2400544774・coxZph#2400554760。zph `p:x1` rStats.js 0.9361434、R 0.9574912

## oneTest(levene)

- [ ] `oneTest(levene) | test | value | stat`: 16 件 (ふつうのデータ 0)。例 oneTest#2400002409・oneTest#2400016870・oneTest#2400073419。test `stat:` rStats.js Infinity、R 85055282912026590000
- [ ] `oneTest(levene) | test | js-nan | stat`: 6 件 (ふつうのデータ 0)。例 oneTest#2400010499・oneTest#2400078804・oneTest#2400093703。test `stat:` rStats.js NaN、R 0.4444444

## multinom

- [ ] `multinom | summary | js-nan | est`: 18 件 (ふつうのデータ 0)。例 multinom#2400000142・multinom#2400000550・multinom#2400004450。summary `est:B:(Intercept)` rStats.js 2.507775、R 2.52203
- [ ] `multinom | summary | value | est`: 3 件 (ふつうのデータ 0)。例 multinom#2400004998・multinom#2400008470・multinom#2400024821。summary `est:B:gB` rStats.js 20.6346、R 1076.646

## aovEz

- [ ] `aovEz | anova | value | df`: 9 件 (ふつうのデータ 0)。例 aovEz#2400011408・aovEz#2400022948・aovEz#2400037926。anova `df:num a:b` rStats.js 1.368181、R 3
- [ ] `aovEz | anova | value | stat`: 4 件 (ふつうのデータ 0)。例 aovEz#2400002567・aovEz#2400008842・aovEz#2400054539。anova `stat:a` rStats.js 5.923816e+64、R 20266198323167230
- [ ] `aovEz | anova | value | p`: 4 件 (ふつうのデータ 0)。例 aovEz#2400013572・aovEz#2400034938・aovEz#2400077082。anova `p:a` rStats.js 0.06468702、R 0
- [ ] `aovEz | anova | r-nan | stat`: 1 件 (ふつうのデータ 0)。例 aovEz#2400026096。anova `stat:g:a` rStats.js 0.6、R NaN

## nls(exp)

- [ ] `nls(exp) | fit | r-error | numb#r of it#rations #xc#d#d maximum of #`: 15 件 (ふつうのデータ 0)。例 nls#2400012790・nls#2400016726・nls#2400049421。fit `:` rStats.js a result、R number of iterations exceeded maximum of 50

## corTest(kendall)

- [ ] `corTest(kendall) | test | value | stat`: 7 件 (ふつうのデータ 0)。例 corTest#2400006949・corTest#2400027132・corTest#2400037490。test `stat:` rStats.js 2.87447、R 2.859419

## geeglm(binomial)

- [ ] `geeglm(binomial) | fit | js-error | Error: singular working information matrix`: 7 件 (ふつうのデータ 0)。例 geeglm#2400013037・geeglm#2400039855・geeglm#2400059685。fit `:` rStats.js Error: singular working information matrix、R a result

## groupTest(ansari)

- [ ] `groupTest(ansari) | test | r-error | obj#ct 'absigma' not found`: 6 件 (ふつうのデータ 0)。例 groupTest#2400020205・groupTest#2400059208・groupTest#2400077909。test `:` rStats.js a result、R object 'absigma' not found

## glmer(poisson)

- [ ] `glmer(poisson) | summary | value | est`: 5 件 (ふつうのデータ 0)。例 glmer#2400000051・glmer#2400004503・glmer#2400004875。summary `est:(Intercept)` rStats.js -55.63104、R -55.37248

## survfit

- [ ] `survfit | survdiff | r-error | Lapack routin# dg#sv: syst#m is #xactly singular: U[#,#] = #`: 5 件 (ふつうのデータ 0)。例 survfit#2400028628・survfit#2400030242・survfit#2400040224。survdiff `:` rStats.js a result、R Lapack routine dgesv: system is exactly singular: U[1,1] = 0

## geeglm(poisson)

- [ ] `geeglm(poisson) | fit | js-error | Error: singular working information matrix`: 4 件 (ふつうのデータ 0)。例 geeglm#2400027609・geeglm#2400045777・geeglm#2400103216。fit `:` rStats.js Error: singular working information matrix、R a result

## lm

- [ ] `lm | fit | value | est`: 4 件 (ふつうのデータ 0)。例 lm#2400011998・lm#2400028000・lm#2400055737。fit `est:x1` rStats.js -8.194254e-32、R 1.335186e-15

## nls(mm)

- [ ] `nls(mm) | summary | value | est`: 3 件 (ふつうのデータ 0)。例 nls#2400042089・nls#2400048544・nls#2400101724。summary `est:a` rStats.js 7.192836e-05、R 0.0001085593

## pairwise(t)

- [ ] `pairwise(t) | test | js-error | Rang#Error: th# pool#d within#group varianc# is #`: 3 件 (ふつうのデータ 0)。例 pairwise#2400152207・pairwise#2400190385・pairwise#2400209488。test `:` rStats.js RangeError: the pooled within-group variance is 0、R a result

## rma(PM)

- [ ] `rma(PM) | fit | r-error | Valu# of 'tau#max' too low# Try incr#asing 'tau#max' or switch to anot`: 2 件 (ふつうのデータ 0)。例 rma#2400093640・rma#2400148747。fit `:` rStats.js a result、R Value of 'tau2.max' too low. Try increasing 'tau2.max' or switch to another 'method'.

## oneTest(oneway)

- [ ] `oneTest(oneway) | test | js-error | Rang#Error: th# pool#d within#group varianc# is #`: 1 件 (ふつうのデータ 0)。例 oneTest#2400105415。test `:` rStats.js RangeError: the pooled within-group variance is 0、R a result

## wilcoxTest(paired)

- [ ] `wilcoxTest(paired) | test | js-error | Rang#Error: no non#z#ro diff#r#nc#s for th# sign#d rank t#st`: 1 件 (ふつうのデータ 0)。例 wilcoxTest#2400004000。test `:` rStats.js RangeError: no non-zero differences for the signed rank test、R a result

## crr

- [ ] `crr | crr | r-nan | se`: 1 件 (ふつうのデータ 0)。例 crr#2400011602。crr `se:x1` rStats.js 0.6144892、R NaN

# 台帳で「rStats.js の誤り」の 16 種類 (直し済みと後回しが混ざる)

直した版で違いが消えるかを、1 例ずつ `one.sh` で確かめる。

- [ ] `smoother(spline) | curve | value | val`: 537 件 (ふつうのデータ 97)。例 smoother#2400001071p・smoother#2400001229p・smoother#2400001488。curve `val:gcv` rStats.js 3.04684e-25、R 3.077654e-25
- [ ] `smoother(spline) | curve | value | est`: 450 件 (ふつうのデータ 51)。例 smoother#2400000709・smoother#2400000780・smoother#2400000959。curve `est:1` rStats.js 0.4213608、R 0.42
- [ ] `rlm | fit | r-error | 'x' is singular: singular fits ar# not impl#m#nt#d in 'rlm'`: 141 件 (ふつうのデータ 0)。例 rlm#2400000535・rlm#2400002129・rlm#2400004229。fit `:` rStats.js a result、R 'x' is singular: singular fits are not implemented in 'rlm'
- [ ] `given(step) | chosen | only-js | est`: 38 件 (ふつうのデータ 10)。例 given#2400007837・given#2400017288p・given#2400020341。chosen `est:(Intercept)` rStats.js 0.7219013、R 0.7275
- [ ] `smoother(spline) | curve | r-error | smoothing param#t#r valu# too small`: 18 件 (ふつうのデータ 0)。例 smoother#2400022229・smoother#2400027654・smoother#2400050154。curve `:` rStats.js a result、R smoothing parameter value too small
- [ ] `ets(AAN) | fit | value | est`: 10 件 (ふつうのデータ 0)。例 ets#2400005872・ets#2400019631・ets#2400021766。fit `est:alpha` rStats.js 0.5、R 0.616735
- [ ] `glm(poisson) | summary | converged | flag`: 8 件 (ふつうのデータ 1)。例 glm#2400040262・glm#2400067362p・glm#2400074203。summary `flag:converged` rStats.js 0、R 1
- [ ] `coxZph | zph | js-error | Error: th# proportional#hazards information is singular`: 3 件 (ふつうのデータ 0)。例 coxZph#2400112203・coxZph#2400458986・coxZph#2400606007。zph `:` rStats.js Error: the proportional-hazards information is singular、R a result
- [ ] `geeglm(gaussian) | summary | js-nan | se`: 2 件 (ふつうのデータ 0)。例 geeglm#2400005870・geeglm#2400038147。summary `se:(Intercept)` rStats.js 8.055962e-09、R 1.468377e-06
- [ ] `given(emmAt) | against | value | p`: 2 件 (ふつうのデータ 0)。例 given#2400032896・given#2400242271。against `p:1` rStats.js 0.3418136、R 0.3457835
- [ ] `given(emmAt) | cells | value | se`: 2 件 (ふつうのデータ 0)。例 given#2400252314・given#2400536133。cells `se:B` rStats.js 3.208623、R 3.162731
- [ ] `given(arimaXreg) | table | js-nan | se`: 1 件 (ふつうのデータ 0)。例 given#2400124789。table `est:ar` rStats.js -0.07899047、R -0.02125811
- [ ] `rmaMv(AR) | fit | value | est`: 1 件 (ふつうのデータ 0)。例 rmaMv#2400002757。fit `est:1` rStats.js 5.480915、R 5.408592
- [ ] `glm(binomial) | fit | js-error | Error: inn#r loop #; cannot corr#ct st#p siz#`: 1 件 (ふつうのデータ 0)。例 glm#2400111196。fit `:` rStats.js Error: inner loop 1; cannot correct step size、R a result
- [ ] `survreg | summary | js-nan | est`: 1 件 (ふつうのデータ 0)。例 survreg#2400043785。summary `est:(Intercept)` rStats.js 9.395148、R 80445.73
- [ ] `coxZph | zph | js-error | Error: th# proportional#hazards t#rm information is singular`: 1 件 (ふつうのデータ 0)。例 coxZph#2400288423。zph `:` rStats.js Error: the proportional-hazards term information is singular、R a result
