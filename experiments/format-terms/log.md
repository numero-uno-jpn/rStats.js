# format の誤訳の直し (2026-12-23、dev/format-terms、土台 8f82bca48)

材料: origin/chatgpt/statistical-glossary の候補。1 件ずつ src の欄と TSDoc で意味を確かめた。

## 直し方
- 1 つの意味しかない key は訳を直した。
- 同じ名前が結果によって違う意味になるもの (frequency・dist・spec・order・mode・correct・zeta・fixed・phase) は、src/format/sense.ts が値の形と隣の欄で見分けて別の key を引く。最初の版では英語の辞書に元と同じ語を入れた (英語は下の「英語の表示」で直した)。
- sides の値 "left"・"right" は messages の sidesLeft・sidesRight。terms の right は空間の右の意味で残した。
- key は消していない・改名していない。一から作った custom の locale では、分けた場面だけ英語に戻る (新しい key を足せば訳せる)。
- 試験 test/formatTerms.test.ts (直す前は 22 件中 20 件が失敗)。

## 見送った候補
- TE (terms の「効果量」): 尺度を指定しないメタ分析の列見出し。メタ分析の一般の語として正しい (de・fr・es・pt は「治療効果」)。好みの違い。
- remainder (ja 残り・ko 나머지)、trend (ja 傾向): 分解の表で季節と並んで読め、意味は誤っていない。
- studlab (研究): 研究の名前の列の見出しとして自然。
- differenceInPseudoMedian: 英語 "difference in (pseudo)median" の忠実な訳 (R の語)。Hodges-Lehmann 推定値への言い換えは好み。
- yi (効果量など): 定着した語。
- effects (Q'y): docs/ja/api も「効果 Q'y」。
- scale (尺度)、pseudoRSquared、median-unbiased の手法名: 定着した語で、結果の種類から分かる。
- ja の Poisson: ja の辞書は人名をローマ字で書く方針 (ja.ts の冒頭)。
- margin (loglin): 表示に出ない欄。equivalence の「マージン」は正しい。
- stress (zh 应力・es estrés): MDS で使われる語。

## 英語の表示 (2026-12-23、ユーザーが推奨どおり直すと決定)
- 判断待ちだった英語を直した。前後と varCorr・ranef の 8 言語は changes.md の末尾。
- seasonalFrequency (R の ts の frequency)、sequenceOrder (order) は英語で誤解がないので残した。sides の left / right はオプションに渡す値と同じなので残した。
- ciMethod の "package" は terms ではなく messages.ciMethodPackage に移した (terms は欄を問わず同じ文字列に当たるため)。
- 他の英語の label に同じ種類の明らかな誤りは見つけなかった (methodRandomCi は変量効果モデルの区間の手法で、誤りではない)。
- 値・オプション名・report の数値は変えていない。demo/examples-display.json・手引き・README に変わる表示の例はなかった。

## 残り (英語のまま出る欄)
demo の例題の呼び出しが返す結果を toBlocks (brief と full) にかけて数えた (ja)。直す前は label の名前が 667 個と term の文字列が 225 個、ja の辞書になかった。直した後の label は 638 個。
多くは R の引数名・記号・利用者のデータの名前。
- term で統計の語として残るもの: "{n}-sample test for equality of proportions ..." (2 標本以外)、"... with simulated p-value"、多重比較の手法名 (Dunn・Conover・Nemenyi・Games-Howell・DSCF など)、予測の手法名 (Naive method など)、プロットの軸の名前 (Theoretical Quantiles など)、side の値 "upper"・"lower"、additive・multiplicative。
- label (まだ辞書にない名前の全部):

    epsilon r qraux useLapack u v logLower logUpper aov y x aic Pr(>Chi) P L U absError subdivisions ier optimum 
    root fRoot initIt estimPrec multistratum rowNames num Df den Df MSE F ges univariate Error SS corrections GG 
    eps Pr(>F[GG]) HF eps Pr(>F[HF]) Test statistic p-value AIC BIC eliminated RSS ciLow ciHigh Eta2 CI CI_low 
    CI_high Omega2 Epsilon2 p1 p2 betweenVar withinVar n1 n2 h w k f f2 Z t 0.95LCL 0.95UCL (O-E)^2/E (O-E)^2/V 
    Fvalue lbound ubound rawAlpha stdAlpha G6 averageR alphaDrop rho rowCuts colCuts STATISTIC dof PVAL rotmat 
    alpha ECV phi T Q concordance std tiedX tiedY tiedXY count robustSe rscore naiveVar robscore auc tn tp fn fp 
    raw J n.id transform strataNames strataShort strataSummary at bfitj inf invinf res tfs parms tableRowNames 
    nTotalUnrounded nTreatUnrounded nControlUnrounded pb pc nullOddsRatio ng nm nscor url target D pu pa beta 
    nmax r1 enP0 petP0 qLo qHi minimax optimal admissible out ci.null lb.sign ub.sign tau2.min sevar het digits 
    pi lb ub predictor dfs bic low|medium medium|high op Pr(Chi) lrStatistic stddev robustWeights (Intercept) 
    covarianceUnscaled wtMethod psi scaleEst a b c k2 observationWeights Vm K conc baseline corstr 
    modelCovariance independenceCovariance clusterIds waves meanFormula hasExternalOffset termAssign 
    responseVariable scaleFix scaleValue ids id wave QIC QICu CIC params QICC npasses lambda a0 devRatio 
    kktResidual xMean xScale lambdaMin lambda1se cvm cvsd cvup cvlo nzero foldid responseNames termNames termDf 
    residualDf responseScales residualSSP termRoots _residualSSPScaled termSSP _termSSPScaled royFIsUpperBound 
    Pillai Wilks Hotelling-Lawley Roy Eigenvalues SS Residuals lev _activeLev _tol svd _center _scale _origin 
    _spread _xNames scaling _means _scaling _covInverse _x class xcenter ycenter xcoef ycoef diag ifault eig ac 
    GOF clim sv nd rowmass rowdist rowinertia colmass coldist colinertia rowcoord colcoord scree inertiaE 
    inertiaT inertiaEt ndMax colnames colsup subsetcol BurtUpd omitted rowctr rowcor indmat levelnames levelsN 
    colpcoord colctr colcor Burt subinertia rownames rowpcoord reason caliper ecaliper M ps focal coefOfVar 
    scaledMad negativeEntropy numZeros ess top glm g exps nullLogLik mcFadden coxSnell nagelkerke oddsRatios 
    residDev lrStat d0 d1 z0 z1 n0 sa sb ab indirect direct low high precisionRhs pearson A B C A.B A.C B.C 
    frequencies formulas deltaDeviance deltaDf beyondLimits grid exp indices medians ranges refcat abilityDesign 
    ability relerrs relerrsNames quasiSE quasiVar covmat player1 player2 win1 win2 varSigma ipcwTimes 
    ipcwSubjectTimes iid cAlpha bandLower bandUpper positive negative sp1 sp2 npv1 npv2 predictTime survival 
    cutValues sigma2Mle biasadj q constant ic nParams mse amse damped season m l states gamma SSE inner outer win 
    deg jump stl figure ar varPred orderMax partialacf s critical lagOrder ME RMSE MAE MPE MAPE MASE ACF1 
    training CV AdjR2 replacements lH uH lI2 uI2 R2 referenceGroup prop.random prop.common direct.random 
    indirect.random compare.random direct.common indirect.common compare.common Q.decomp Q.het.design design A:B 
    A:C A:D B:C B:D C:D n.subnets E subnet comps Comp.common seComp.common Comb.common seComb.common Q.additive 
    df.Q.additive xLabel yLabel steps censor riskTable pvalQ studies weight pooled diamonds reference region xmin 
    xmax treatments nodes edges from to x1 y1 x2 y2 line curve rug boxes notchLower notchUpper outliers bars x0 
    mid confLower confUpper predLower predUpper diagonal best segments leaves variable odds.ratio model term 
    F.ratio x.trend lines yvar tvar xvar the.emmean pri.fac W 1|2 2|3 3|4 4|5 tempwarm contactyes tJac Theta 
    nominal 1|2.(Intercept) 2|3.(Intercept) 3|4.(Intercept) 4|5.(Intercept) 1|2.contactyes 2|3.contactyes 
    3|4.contactyes 4|5.contactyes alphaMat tempwarm:contactyes mean.class exc.prob category coefDf distribution 
    penalty iLoglik sparse frailty frail var2 early late gap leading trailing tied missid death pctRisk cumEvent 
    cumCensor yi.f vi.f Qp ML V cluster.sizes adjust pi.lb pi.ub tau2.level gamma2.level llMax sqrt emmprep 
    identity ncases ncontrols calibrationEnd violatingRuns sums violation boundaries smooth rowVars colVars 
    cumulative wt brks style yc iKnots isOrd yf minimum evaluations outerIterations barrierValue free xhalf 
    details m2logL Asym xmid scal coh cum s2 resid Delta Pn loglik0 model0 acfBand stdResiduals boundaryKnots 
    basis block N:P N:K P:K grandMean balanced replications N:P:K logLikNull mu rao raoScore nBlocks jeffreys 
    centred perm yb ys ml emmeans contrasts lcmpl rcmpl t0 multivariate pairs jackknife R designs p0 rho2 G pilot 
    RRlambda deltaFb futilityBoundary numEvents alcohol volatile_acidity 5|6 6|7 7|8 8|9 slices quad eigenValues 
    maxGrad info
