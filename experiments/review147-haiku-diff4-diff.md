# Review (anthropic/claude-haiku-5.5): diff4

the change from origin/main, chunk 4. Model anthropic/claude-haiku-5.5 via OpenRouter; scripts run by scripts/glm-review.mjs (confined), R in the oracle image after the checker. Work files: /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/glm/review147-haiku/diff4-diff.

| id | file:line | summary | severity | verdict |
|---|---|---|---|---|
| G1 | src/format/warningCatalog.ts:1010 | translatePatternWithPatterns fills placeholders with sequential split/join, so a value inserted earlier (such as a column name) that contains a later placeholder token like {lines} gets rewritten by that later substitution, changing the text the user sees. | low | confirmed |
| H1 | src/format/warningCatalog.ts:1 | Two catalogue keys (multivariate.class-intervals.n-exceeds-distinct and n-equals-distinct) use the escape \\n, a literal backslash followed by n, where the real warning text contains a newline. The exact-match lookup therefore never matches the English message, and those warnings are never translated. | medium | confirmed |
| H2 | src/format/warningCatalog.ts:1 | models.warning.counted substitutes the inner message through a recursive translation without the unchanged-check that models.warning.prefixed has. An uncatalogued inner message therefore comes back half-translated (wrapper in German, inner text in English), which contradicts the documented rule that unknown text is returned unchanged. | low | confirmed |

## Confirmed by the model (to be checked before fixing)

### G1
translatePatternWithPatterns fills placeholders with sequential split/join, so a value inserted earlier (such as a column name) that contains a later placeholder token like {lines} gets rewritten by that later substitution, changing the text the user sees.

Expected: Each placeholder should be filled in one pass over the template, so captured text is inserted verbatim and never re-scanned. For the input below the result should equal the input, since an English translation of a catalogued warning should reproduce it.

```js
const msg = "column a{lines}: 1 value is not numeric (3): read as NA";
return T.translateWarning(msg);
```
Output:
```
"column a3: 1 value is not numeric (3): read as NA"
```
Verdict: The output is "column a3: ..." rather than the input "column a{lines}: ...", so the later {lines} placeholder rewrote text captured earlier in the message.

### H1
Two catalogue keys (multivariate.class-intervals.n-exceeds-distinct and n-equals-distinct) use the escape \\n, a literal backslash followed by n, where the real warning text contains a newline. The exact-match lookup therefore never matches the English message, and those warnings are never translated.

Expected: The R message contains a real newline, as the other multi-line keys in this catalogue (for example ckmeans and htest.trend) do. The key should use \n so that translateWarning returns the German text for these messages.

```js
const msg = "n greater than number of different finite values\nn reset to number of different finite values";
return T.translateWarning(msg, { tag: "de" });
```
Output:
```
"n greater than number of different finite values\nn reset to number of different finite values"
```
Verdict: With tag "de" the two-line message comes back unchanged in English, so the lookup missed the catalogue key, which is what the finding predicts.

### H2
models.warning.counted substitutes the inner message through a recursive translation without the unchanged-check that models.warning.prefixed has. An uncatalogued inner message therefore comes back half-translated (wrapper in German, inner text in English), which contradicts the documented rule that unknown text is returned unchanged.

Expected: When the inner message is not catalogued, the whole warning should be returned unchanged, as the prefixed pattern does.

```js
return T.translateWarning("2 warning(s): some unknown text", { tag: "de" });
```
Output:
```
"2 Warnung(en): some unknown text"
```
Verdict: The output "2 Warnung(en): some unknown text" has a German wrapper around untranslated English inner text, instead of returning the whole warning unchanged.

Confirmed by the model: 3 of 3
