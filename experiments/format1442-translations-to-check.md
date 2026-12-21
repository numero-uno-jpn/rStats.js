# 1.44.2: translations to have checked by a native reader (the user's decision: the 6 languages other than Japanese
# get the clear errors fixed here; word choices go to an outside check)

The new entries are in experiments/format1442-labels.tsv (name, English, Japanese), format1442-labels-6.tsv (zh-Hans,
ko, es, de, fr, pt-BR, by a Haiku agent, spot-read) and format1442-terms*.tsv; src/format/<lang>.ts after the comment
"(1.44.2: ...)".

| Key | Where | Question |
|---|---|---|
| margin | loglin (the margins fitted: 周辺), binomDiffEquivalenceTest and trialSize (equivalence / non-inferiority margin) | one label for two meanings; now the margin of a test (ja マージン, zh 界值, ko 마진, de Marge). Is that acceptable for loglin? |
| SE | emmeans' tables | fr ES, pt EP, de SE: the usual abbreviations? |
| statistic | every language | de Prüfgröße (the existing word) and "test statistic" also Prüfgröße: fine? |
| uniquenesses | factanal | de Eindeutigkeiten, others: the factor-analysis term? |
| uncensored | tobit | ko 비중도절단 수 |
| within / between | aovEz (factors), blandAltmanRepeated (variance components) | now "within subjects" / "between subjects" in all 7 (was 群内 etc. for within) |
| two | blandAltman (the multiple of the SD in the limits of agreement) | "SD multiple" and its translations |
| seShift, headStart, decisionInterval | cusumPlotData | quality-control terms in each language |
| ACME, ADE | mediate | kept as abbreviations in every language |
| num df / denom df | var.test, oneway.test | de Zähler-df / Nenner-df, zh 分子 df / 分母 df |
