# The dictionaries of rStats.js/locales (1.40.0): how they were made

The user's decision (2026-12-09): six more languages for `format` and `print` (Chinese (Simplified), Korean, Spanish,
German, French, Portuguese), translated by Claude Haiku 5.5 through OpenRouter, then compared with jamovi's
translations and corrected where needed. Portuguese is Brazil's (more users; jamovi has `pt_BR`). The words go in
`src/format/{zh,ko,es,de,fr,pt}.ts`, keyed as the Japanese dictionary (`src/format/ja.ts`), exported from the new
subpath `/locales` so that `dist/format.js` does not grow.

## Steps, in the order they were run

1. `extract.mjs <repo> source.json`: every key of the English and Japanese dictionaries with the English the user
   sees (the label, else the property's name split into words) and the Japanese as context: 597 keys. The 9 without a
   Japanese word (AIC, BIC, alpha, ...) stay English. `units.mjs` makes 524 units: labels and terms by their English
   (one translation for every key with the same English), messages and explanations by key.
2. `translate.mjs <lang>` (Haiku 5.5, temperature 0, batches of 120): `out/<lang>.pass1.json`. All 524 units in each
   language, about 52,000 tokens each.
3. `check.mjs <lang>`: jamovi's translations of its analyses (https://github.com/jamovi/jmv-i18n, commit 9a387f74,
   2026-11-28; MIT per its Weblate project; read from `../jmvi18n/<file>.po`, not copied here) as a glossary of the
   entries of at most five words (about 670 per language); each unit's English searched for those terms (exact or as
   whole words, the longest ones). About 240 units contain a jamovi term; those whose translation does not use
   jamovi's word are `out/<lang>.flags.json`: zh 88, ko 115, es 62, de 81, fr 68, pt 64.
4. `revise.mjs <lang>` (Haiku 5.5, first attempt): Haiku decided each flag, told to adopt jamovi's term "where it
   names the same concept". **Not used**: it took jamovi's words too readily, also where jamovi is wrong or a UI
   phrase (German "Log-Wahrscheinlichkeit" for log-likelihood, "Wahrscheinlichkeitsverhältnis" for likelihood ratio,
   "Mittlere quad. Abw" for mean square, "Fisher's exakter Test"). Kept in `out/haiku-revise/` (34 to 82 changes per
   language).
5. `review.mjs <lang>`, first with Claude Opus 5.5 as the reviewer: **a mistake of the session** (the user had asked
   for Haiku); it stopped at the OpenRouter key's credit limit after a few batches and nothing of it was kept. The
   user raised the limit and told the session to use Haiku.
6. `review.mjs <lang>` with Haiku 5.5 (the prompt rewritten: jamovi's words are a reference, community-made and
   sometimes wrong, e.g. likelihood is not probability; the standard textbook term wins; every unit reviewed, only
   the changes returned): `out/<lang>.review.json`, zh 20, ko 15, es 13, de 15, fr 15, pt 14 changes.
7. Corrections by Claude in the session (`out/<lang>.fixes.json`, each with its reason), after reading the changes,
   the key terms across the six languages and the outputs of a test and a model:
   - `random` / `common` (meta's two models, Japanese 変量効果 / 共通効果): "random effects" / "common effect" in every
     language (German had `common` as "fester Effekt", fixed).
   - `level` is a confidence level (a number) in the results: German "Niveau", French "niveau" (Haiku's review had
     made them the levels of a factor).
   - Korean "p-값" and "p 값" mixed: "p 값" everywhere, as jamovi's label; `score` "스코어" (the score statistic).
   - Chinese `Df` "自由度" as the other df labels, `n start` as `n at start`.
   - The alternative hypothesis in German, Spanish, French and Korean: the name is inserted with any gender (or
     Korean particle), so the sentence is phrased as "the true value of {name} ..." (German "wahres
     Mittelwertdifferenz" before).
   The result is `out/<lang>.final.json`.
8. `gen.mjs <lang> <repo>`: `src/format/<lang>.ts` from `out/<lang>.final.json`.
9. A review by Gemini (pasted by the user after the first push of 1.40.0's main, whose CI was cancelled), each point
   checked against the English and Japanese dictionaries before it was taken (`out/<lang>.fixes.json`, "Gemini's
   review"): Chinese `studlab` (the studies' labels, not their number), `control` (glm.control's settings, not a
   control group), `hat` (杠杆值), the word order of the approximate correlation power calculation, `oneway.test`
   without "ANOVA" (also Korean), `emmean` kept as a column name; German `hat` ("Hebelwert", it was "Hut") and the
   confidence-limit labels with KI; French "log-vraisemblance" in the G-tests; Spanish "gl" in the messages and
   Korean "자유도" in the Q tests; Korean "선형 예측자" for both linear-predictor labels; exact2x2's "Central" Fisher test
   as the method's name (Japanese, Chinese, Korean; the Japanese dictionary too: "Fisher の正確検定 (central 法、mid-p
   版)"). Not taken: `kurtosis` (its English label is "excess kurtosis", so the translations are right) and the
   Portuguese "postos sinalizados" (jamovi's pt_BR and Brazilian textbooks use it).
10. Gemini's second review ("Gemini's second review" in `out/<lang>.fixes.json`), checked the same way. Taken: the
    null distribution's `parameter` (Japanese パラメータ, Korean 매개변수, not a population parameter); collisions (Spanish
    range "amplitud" vs rank "rango", Korean ratio "비" vs proportion "비율", Portuguese "deviância" vs "desvio", Chinese
    deviation "离差" vs deviance "偏差"); one variant in a file (Spanish "desviación estándar", Portuguese "desvio padrão",
    French "erreur standard", "ddl", "effectif" for counts, the Mood test's "paramètre d'échelle"); Korean "스코어" for
    the score test; Spanish "de un factor" and the French word order of oneway.test; German "Freiheitsgraden" in the F
    line; the explanations' endings and capitals; the Japanese dictionary's Observed/Expected (観測度数, 期待度数),
    "n は*各*群の数", "条件付き正確検定" and "相関係数の近似検出力の計算". Not taken: Chinese `stress` 应力 (the Chinese term of
    Kruskal's stress), `band` (a confidence band and a spectrum's band, 帯 in Japanese too), `margin` (marge, margen,
    Rand: the standard words for a table's margins), and linear-by-linear (SPSS's own terms in French, Spanish and
    Portuguese; the Japanese as SPSS's 線型と線型による連関).

11. 1.40.1 (the user's decision of 2026-12-09): the hints for the programmer left the dictionaries (`notShown`,
    `emmSummaryNote`; `moreRows` without its code part): they are English strings outside format's text. `source.json`
    and `out/<lang>.final.json` were edited accordingly (recorded in `out/<lang>.fixes.json`) and `gen.mjs` rerun.

## Checks

`test/formatLocales.test.ts`: every key of the Japanese dictionary in each, no empty word, the placeholders of the
English messages kept, a test and a model formatted without the English of the layout (snapshots for review).
`test/formatAll.test.ts`: every value of every doc example formatted in each language without throwing, without
"[object Object]" or "undefined", and every message it uses present in each dictionary.

To change a word, edit `out/<lang>.final.json` (and record why in `out/<lang>.fixes.json`), then run `gen.mjs`.
