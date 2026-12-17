# check-10 (土台 a280e4604)

Claude がこのブランチの先端で流した検査の結果です (experiments/w147/tools/check-branch.sh)。

| 検査 | 結果 |
|---|---|
| `tsc --noEmit` | エラー 7 件 (`check-10-tsc.txt`) |
| 試験 | 1291 件のうち失敗 9 件 (`check-10-failures.json`: 試験の名前と、期待と実際)。対象: test/arima.test.ts test/autoArima.test.ts test/coxphRobust.test.ts test/coxphRobustScale.test.ts test/demoCodeFormat.test.ts test/demoRformat.test.ts test/forecastArima.test.ts test/forecastFromArimaStats.test.ts test/forecastSimple.test.ts test/format.test.ts test/format1442.test.ts test/formatAll.test.ts test/formatAnova1451.test.ts test/formatB2146-stage1.test.ts test/formatB2146-stage2.test.ts test/formatB2146-stage3.test.ts test/formatB2146-stage4.test.ts test/formatData.test.ts test/formatDataUsage146.test.ts test/formatDictionaries.test.ts test/formatLocales.test.ts test/formatWarnings.test.ts test/fuzz1351-regression-robust.test.ts test/fuzz1351-timeseries-arima.test.ts test/fuzz1351-timeseries-fcarima-auto1.test.ts test/fuzz1351-timeseries-fcarima-auto2.test.ts test/fuzz1351-timeseries-fcarima-auto3.test.ts test/fuzz1351-timeseries-fcarima.test.ts test/fuzz1351-timeseries-fcstl-forecast.test.ts test/htestWarnings.test.ts test/naaction143.test.ts test/naaction143review.test.ts test/resultWarnings134.test.ts test/resultWarnings134b.test.ts test/resultWarnings134c.test.ts test/rmamv135.test.ts test/warningAudit.validate.test.ts test/warningAuditCollector.test.ts test/warningHandler.test.ts test/warningInventory.test.ts test/warningJapaneseSpacing.test.ts test/warningTSDoc.test.ts |
| 日本語の API (`scripts/api-ja-extract.mjs`) | untranslated 0, stale 0。新しい TSDoc の項目は、このコミットで `docs/ja/api/*.json` に入っています (訳して stale を外す) |
| `npm run spec:validate` | 終了コード 0 (`check-10-spec.txt` に fail・error の行が 2 行) |

失敗があれば、それぞれのファイルを読んで直し、push してください。直す必要のない失敗 (試験の期待が古いなど) は、報告に理由を書いてください。
