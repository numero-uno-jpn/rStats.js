# Review 1.44.3 (GLM-5.3 Flash): diff5

the change from origin/main, chunk 5. Model z-ai/glm-5.3-flash via OpenRouter; scripts run by scripts/glm-review.mjs (confined), R in the oracle image after the checker. Work files: /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/glm/diff5-diff.

| id | file:line | summary | severity | verdict |
|---|---|---|---|---|
| G1 | src/htest/timeROC.ts:958 | The new 'same rows kept' check in timeROCCompare compares the kept index arrays positionally, so two fits on exactly the same subjects are rejected when the subject with the missing marker sits at a different row of the two inputs (the check's own rationale is 'markers missing at different rows', i.e. different subjects, but different kept arrays also occur for identical subjects). | medium | confirmed |
| G2 | src/htest/types.ts:471 | The U4 fix's own comment names chisqTest([['12','5'],['7','9']]) returning X-squared 328 as the bug, but checkNotCharacter is only wired into propTrendTest in this change; chisqTest still computes a silently wrong statistic from string counts. | high | not_confirmed |
| H1 | src/htest/webPower.ts:170 | The X6 fix (null alpha is a missing value, not the default) was applied only to wpRmanova; wpCorrelation, which is listed in NULLABLE_OPTIONS with a nullable 'alpha' (so checkOptions lets null through), still takes null alpha as its default silently. | medium | not_confirmed |
| H2 | src/htest/trendTests.ts:88 | The U4 fix wires checkNotCharacter into propTrendTest for x and n only, not for the third vector 'score', so a character score is still accepted and silently coerced numerically where R errors. | low | not_confirmed |

## Confirmed by the model (to be checked before fixing)

### G1
The new 'same rows kept' check in timeROCCompare compares the kept index arrays positionally, so two fits on exactly the same subjects are rejected when the subject with the missing marker sits at a different row of the two inputs (the check's own rationale is 'markers missing at different rows', i.e. different subjects, but different kept arrays also occur for identical subjects).

Expected: The check should compare which subjects (their time/delta/marker values) were kept, not the raw index positions; two fits on the same subjects must remain comparable as R's compare() allows.

```js
const t=[1,2,3,4], d=[1,0,1,0];
const x=T.timeROC(t,d,[0.5,NaN,0.9,0.3],{times:[2],iid:true});
const y=T.timeROC(t,d,[NaN,0.5,0.9,0.3],{times:[2],iid:true});
try { T.timeROCCompare(x,y); return "compared"; }
catch(e){ return String(e.message); }
```
Output:
```
"the two fits must come from the same subjects and times"
```
Verdict: The two fits use the same four subjects (only the position of the missing marker differs), yet timeROCCompare threw "the two fits must come from the same subjects and times", showing the positional index comparison wrongly rejects identical subjects.

Confirmed by the model: 1 of 4
