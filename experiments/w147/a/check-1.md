# check-1 (土台 e4f86650f)

Claude がこのブランチの先端で流した検査の結果です (experiments/w147/tools/check-branch.sh)。

| 検査 | 結果 |
|---|---|
| `tsc --noEmit` | エラー 0 件 (`check-1-tsc.txt`) |
| 試験 | 94 件のうち失敗 2 件 (`check-1-failures.json`: 試験の名前と、期待と実際)。対象: test/arima.test.ts test/autoArima.test.ts test/forecastArima.test.ts test/forecastFromArimaStats.test.ts test/forecastSimple.test.ts test/fuzz1351-timeseries-arima.test.ts test/fuzz1351-timeseries-fcarima-auto1.test.ts test/fuzz1351-timeseries-fcarima-auto2.test.ts test/fuzz1351-timeseries-fcarima-auto3.test.ts test/fuzz1351-timeseries-fcarima.test.ts test/fuzz1351-timeseries-fcstl-forecast.test.ts |
| 日本語の API (`scripts/api-ja-extract.mjs`) | untranslated 0, stale 1。新しい TSDoc の項目は、このコミットで `docs/ja/api/*.json` に入っています (訳して stale を外す) |
| `npm run spec:validate` | 終了コード 1 (`check-1-spec.txt` に fail・error の行が 6 行) |

失敗があれば、それぞれのファイルを読んで直し、push してください。直す必要のない失敗 (試験の期待が古いなど) は、報告に理由を書いてください。
