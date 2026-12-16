# levels 1.46.0 stage a review (HEAD 6f9c39880)

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| L1 | src/htest/trendTests.ts (orderedGroups, `index.get(levelText(g[i]))`) | jonckheereTest with boolean group labels and `levels` ([false,true] or ["FALSE","TRUE"]) throws "the group 'true' is not among 'levels'": data side uses levelText (String -> "true"), list side uses levelKey ("TRUE") | confirmed | medium |
| L2 | src/htest/chisqTest.ts, src/htest/mcnemarTest.ts | `levels` accepted and ignored on the matrix (counts) form and on chisqTest's `p` form, even with a key that cannot apply ({x:[..]}); other forms (frd*, pageTest, tTest x,y) throw | confirmed | medium |
| L3 | formula forms (tTest/wilcoxTest/varTest formula, glm, lm, ...; src/models/modelFrame.ts, formulaExpr.ts) | a misspelt or unused key in `levels` ({gg:[..]}) is accepted and ignored, the default order is used silently | confirmed | medium |
| L4 | src/models/bradleyterry.ts:212 | btm `levels` / `levels.players` with duplicates by text ([1,"1",2,3]) is accepted: result has duplicated player "1" (levels, btAbilities), no LevelsError | confirmed | low |
| L5 | src/internal/levels.ts levelList (indexOf dup check), formulaExpr givenFactor | O(k^2) duplicate check: 30000 levels 1.5 s vs 22 ms without levels, 50000 levels 7.1 s (>70x) | confirmed | low |

Everything else tried matched the hand-recoded run (see list at end).

## L1
```js
const x=[5.1,4.9,6.2,7.7,3.3,8.1,6.6,5.5], gb=[true,false,true,false,true,false,true,false];
L.jonckheereTest(x,gb,{levels:[false,true]})   // ERR the group 'true' is not among 'levels'
L.jonckheereTest(x,gb.map(v=>v?'2':'1'))       // statistic 5, pValue 0.4857142857142857
L.jonckheereTest(x,gb)                          // works (no levels)
```

## L2
```js
const M=[[10,5],[3,12]];
L.chisqTest(M,{levels:{x:['a','b']}}).statistic   // 4.886877828054299 (same as without levels, no error)
L.chisqTest([10,20,30],{p:[.2,.3,.5],levels:{x:['a','b','c']}}).statistic // 0.5555555555555556, no error
L.mcnemarTest(M,{levels:{x:['a','b']}}).statistic // 0.125, no error
```

## L3
```js
const d={y:[5.1,4.9,6.2,7.7,3.3,8.1,6.6,5.5,9.2,7.1,4.4,6.8],g:['a','b','a','b','a','b','a','b','a','b','a','b']};
L.tTest('y ~ g',d,{levels:{g:['b','a']}}).estimate   // [6.683,5.8]
L.tTest('y ~ g',d,{levels:{gg:['b','a']}}).estimate  // [5.8,6.683] no error (typo ignored)
L.glm('y ~ g',d,{levels:{gg:['b','a']}}).coefficients // default order, no error
```

## L4
```js
const d={p1:[1,2,3,1,2,3,1],p2:[2,3,1,3,1,2,2],w:[1,0,1,0,1,1,0]}, o={outcome:'w',player1:'p1',player2:'p2'};
L.btm(d,{...o,levels:[1,'1',2,3]}).levels      // ['1','1','2','3']
L.btm(d,{...o,levels:{players:[1,'1',2,3]}}).levels // same, no LevelsError
```

## L5
```js
const lv=Array.from({length:30000},(_,i)=>'L'+i), x=...30000 numbers;
L.tapply(x,lv,v=>v.length,{levels:{index:lv}})  // 1551 ms
L.tapply(x,lv,v=>v.length)                       // 22 ms
// 50000 numeric levels: 7109 ms
```

## Checked and matching the hand-recoded run (no finding)
x/g group tests (26 functions incl. frd long form, pageTest, free1way with blocks/weights/event, pairwise paired with NaN, jonckheere strings/numbers), tTest/wilcox/var/ansari/mood/ks formulas, survfit/survdiff/cuminc/coxph/survreg/survSplit/rmst2/clogit/survivalROC (arrays and formulas, strata, weights, id, start/stop, frailty, tt, naAction exclude, survfit/predict/anova/drop1/step/cox.zph of fits), glm/lm/multinom/polr/clm/clmm/lmer/glmer/rq/glmNb/geeglm (predict, anova, drop1, add1, step, emmeans, confint, bootMer, simulate), glmnet/cvGlmnet, lda, naiveBayes, match/weightit/balTab/tableOneSmd/trimWeights, powerCT/ssizeCT/powerEpi/ssizeEpi/numDEpi, kappa2, cochranQTest, tapply/split/aggregate/xtabs, Float64Array, -0, 0.1+0.2, 1e15, booleans, frozen inputs (no mutation).

Confirmed findings: 5
