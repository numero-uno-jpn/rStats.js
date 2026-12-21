# Review (anthropic/claude-haiku-5.5): diff2

the change from origin/main, chunk 2. Model anthropic/claude-haiku-5.5 via OpenRouter; scripts run by scripts/glm-review.mjs (confined), R in the oracle image after the checker. Work files: /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/glm/review147-haiku/diff2-diff.

| id | file:line | summary | severity | verdict |
|---|---|---|---|---|
| G1 | src/format/generic.ts:386 | The new alias filter in objectTable removes both members of the stdError/stdErr pair when they are identical, because ALIASES maps each of them to the other, so neither column is shown. | medium | confirmed |
| G2 | src/format/families.ts:718 | In metaInfluence, heterogeneity columns (tau2, tau, I2) are blanked with "." whenever k is not a number >= 2. For action "omit" the layout never reads k, so every omit row shows no heterogeneity, even though the reduced fit has tau2 and I2. | medium | confirmed |

## Confirmed by the model (to be checked before fixing)

### G1
The new alias filter in objectTable removes both members of the stdError/stdErr pair when they are identical, because ALIASES maps each of them to the other, so neither column is shown.

Expected: When two identical columns are declared aliases, only the alias should be dropped and the primary kept. The change's own comment says it omits only the declared alias, so at least one of stdError or stdErr must still be shown.

```js
const x = { estimate: [1, 2], stdError: [0.5, 0.6], stdErr: [0.5, 0.6] };
const blocks = T.toBlocks(x);
return JSON.stringify(blocks.filter((b) => b.type === "table").map((b) => b.columns));
```
Output:
```
"[[{\"label\":\"estimate\"}]]"
```
Verdict: With stdError and stdErr identical, the output shows only the "estimate" column, so both members of the alias pair were dropped and no primary column remains.

### G2
In metaInfluence, heterogeneity columns (tau2, tau, I2) are blanked with "." whenever k is not a number >= 2. For action "omit" the layout never reads k, so every omit row shows no heterogeneity, even though the reduced fit has tau2 and I2.

Expected: For "omit" the reduced analysis's tau2, tau and I2 should be shown. The k>=2 test is meant only to hide heterogeneity for single-study additions, so it should not apply when k is absent.

```js
const x = { action: "omit", studlab: ["a", "b"], TE: [0.1, 0.2], seTE: [0.1, 0.1], lower: [0, 0], upper: [0.3, 0.4], pval: [0.1, 0.2], tau2: [0.05, 0.06], I2: [0.5, 0.6] };
const blocks = T.toBlocks(x);
return JSON.stringify(blocks.filter((b) => b.type === "table").map((b) => b.cells));
```
Output:
```
"[[[\"0.1\",\"0.1\",\"[0; 0.3]\",\"0.1\",\".\",\".\",\".\"],[\"0.2\",\"0.1\",\"[0; 0.4]\",\"0.2\",\".\",\".\",\".\"]]]"
```
Verdict: For action "omit" with tau2 and I2 supplied, the last three cells of each row are "." rather than the reduced fit's heterogeneity values, so the heterogeneity columns are blanked as described.

Confirmed by the model: 2 of 2
