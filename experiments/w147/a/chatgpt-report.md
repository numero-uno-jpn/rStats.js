# 担当① 実装報告

## C4: stats の arima fit からの予測

- 検査: Claude による `check-1` 待ち。実装コミットを push 後、この区切りの check 結果を受け取ってから A に進む。
- 変更: `src/timeseries/forecastArima.ts` で `forecastFromArima` の入力を `ForecastArimaResult | ArimaResult` に拡張。forecast 固有欄を要求しない `ForecastInput` と正規化を追加し、stats fit は `series = x.slice()`、`lambda = null`、`biasadj = false`、`drift = false` とする。架空の AICc/BIC/fitted 値は作らない。
- `src/timeseries/forecastDispatch.ts` の stats fit 用 adapter を除き、両 API が同じ経路を通るようにした。入力 fit は変更しない。
- 将来の xreg 列数・各列の horizon、ARIMA order と状態空間行列の寸法、有限かつ非負の `sigma2` を検査し、不正状態を NaN 予測として通さず明示エラーにする。
- 新規試験: `test/forecastFromArimaStats.test.ts`。直接 API と `forecast()` の予測一致、有限値、xreg 次元の不一致、状態行列の不正、fit の非変更を確認する。試験はこの環境では実行していない。
- 公開 API: 既存の `forecastFromArima(fit, options)` が stats `arima()` の結果も受ける。新しい関数名は追加していない。
- 表示例: stats fit を渡した `forecastFromArima(fit, { h: 3 })` は有限の `mean/lower/upper` を返す。英語の method 例: `ARIMA(1,0,0) with non-zero mean`。日本語アプリでは同じ数値結果を利用できる (予測 API 自体は表示文を生成しない)。
- 誤りの台帳: `reliability/bugs.json` に TS1 として記録。CHANGELOG の 1.47.0 Unreleased にも記載。
- Choice WC4: 推奨どおり直接受け付け、forecast dispatch と正規化を共有。他案の明示拒否は、必要状態が stats fit にすでに存在し、既存 dispatch も adapter していたため採らない。
- Choice WC7: 計算値は変換せず、fit の `sigma2` と状態を使用。stats fit の lambda は null とし、予測値の逆 Box-Cox 経路を通さない。

クリーンルーム確認: R・R パッケージ・GPL のソースは参照・想起・転記していない。根拠はリポジトリ内の型・実装・print-reference のみ。R の実行や外部ソース検索は行っていない。
