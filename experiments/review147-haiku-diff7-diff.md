# Review (anthropic/claude-haiku-5.5): diff7

the change from origin/main, chunk 7. Model anthropic/claude-haiku-5.5 via OpenRouter; scripts run by scripts/glm-review.mjs (confined), R in the oracle image after the checker. Work files: /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/glm/review147-haiku/diff7-diff.

| id | file:line | summary | severity | verdict |
|---|---|---|---|---|
| G1 | src/internal/dataUsage.ts:1 | withStudies drops a study once per input vector that is missing there, without checking whether the row is already dropped (the TE/seTE loop does check u.has(i)), so one study can be recorded as dropped several times. | low | not_confirmed |
| H1 | src/htest/rankTests.ts:240 | The formula form of pageTest is said to rank a missing response last in its block, as the long form does, but it may not get that result. The formula path may drop rows with a missing response before blockData sees them, so the two forms could disagree. | medium | not_confirmed |
| H2 | src/htest/mcreg.ts:1063 | The errorRatio check now runs for every method, so a finite-but-invalid ratio (0 or negative) makes Passing-Bablok and Theil-Sen throw. The code comment says mcr ignores errorRatio for these methods, so the new check rejects input R accepts. | medium | confirmed |

## Confirmed by the model (to be checked before fixing)

### H2
The errorRatio check now runs for every method, so a finite-but-invalid ratio (0 or negative) makes Passing-Bablok and Theil-Sen throw. The code comment says mcr ignores errorRatio for these methods, so the new check rejects input R accepts.

Expected: For methodReg PB, PBequi or TS, errorRatio should be ignored, as the comment says mcr does, so no error is raised. Only Deming, WDeming and LinReg should be checked.

```js
const x = [1, 2, 3, 4, 5, 6];
const y = [1.1, 2.3, 2.9, 4.2, 5.1, 6.3];
try {
  const r = await T.mcreg(x, y, { methodReg: "PB", methodCi: "analytical", errorRatio: 0 });
  return { ok: true, slope: r.slope };
} catch (e) {
  return { ok: false, message: String(e.message) };
}
```
Output:
```
{"ok":false,"message":"'errorRatio' must be a positive finite number"}
```
Verdict: With methodReg "PB" and errorRatio 0, the call throws "'errorRatio' must be a positive finite number", even though errorRatio should be ignored for PB, so this is a wrong error.

Confirmed by the model: 1 of 3
