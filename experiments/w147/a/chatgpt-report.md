# 担当① 実装報告

## C4: stats の arima fit からの予測

- check-2: **合格**。型検査 0 件、関連試験 274 件すべて成功、日本語 API は翻訳 1 件を除き stale 0。仕様検査の5件の fail/error は依頼者側で扱うため変更しない。
- 日本語 API: `forecastFromArima#@param fit` を「{@link forecastArima} または {@link arima} が返す ARIMA の当てはめ結果。」と翻訳。

- check: **check-1 を確認・修正済み。check-2 待ち**。check-1 の失敗 2 件は、ARIMA fit 自体の最適化誤差を予測計算の誤差として扱っていた過度に厳しい許容差が原因。既存の `forecastArima.test.ts` と同じ 3e-5 × 系列スケールを適用し、17 桁の基準値は保持した。次の check で再確認するまで A には進まない。
- check-1 の API 仕様検査は、意図した公開型拡張 (`ForecastArimaResult | ArimaResult`) が旧 scaffold (`ForecastArimaResult` のみ) と異なるため 2 mismatch が残る。仕様ファイルは指示書 0 節で書込禁止かつ Claude が scaffold を追随させる担当なので変更していない。引数名 `given` は既存契約に合わせ `fit` に戻した。
- check-1 の日本語 API 検査で stale だった `forecastFromArima#summary` は、現行英文に対応する既存訳を保持したまま stale を解除した。
- 公開 API: 既存の `forecastFromArima(fit, options)` が `ArimaResult` も受け付ける。追加関数名なし。stats fit は `series = x.slice()`、`lambda = null`、`biasadj = false`、`drift = false` として正規化。架空の AICc/BIC/fitted は作らない。
- `forecast()` の stats fit 分岐も同じ正規化経路を使い、二重 adapter を除去。既存 `ForecastArimaResult` は同じ計算経路を維持。
- 入力検査: ARIMA order、state-space の期待次元 (ARMA 状態長 + differencing 状態長)、状態値、共分散行列、sigma2、学習時 xreg の列長、将来 xreg の列数・horizon・有限値を確認。不正な状態や xreg を NaN 予測として通さず明示エラーにする。
- 試験 `test/forecastFromArimaStats.test.ts`: `experiments/w147/c-studio/print-reference.R` と同じ y を使用。ARIMA(1,0,0) の mean/lower/upper を17桁の基準値と比較し、ARIMA(2,1,1) の mean と80/95%区間を比較。さらに h=1・単一level、forecast() との一致、xregの列数/長さ/NaN、警告伝播、不正状態、fit非変更、極端スケールを検査する。
- 試験はこの環境では実行していない。17桁の一致は試験コードに固定したが、実際の合格は check-1 の結果で確認する。
- 表示例: `forecastFromArima(arima(y, { order: [1, 0, 0] }), { h: 3, level: [95] })`。英語 method は `ARIMA(1,0,0) with non-zero mean`。予測 API 自体は locale 依存の表示文を生成しない。
- 誤りの台帳: 指示書 2 節は `reliability/bugs.json` への追記を求める一方、0 節の書込許可リストには同ファイルがありません。ユーザーの「0節にある所だけ」という明示制約を優先し、同ファイルへの変更は取り消しました。CHANGELOG の 1.47.0 Unreleased には記録済み。許可リストの矛盾は check-1 の取り込み前に依頼者側で解消が必要です。
- Choice WC4: 推奨どおり直接受け付け、`forecast()` と正規化を共有。明示拒否案は、必要状態が stats fit にあり、既存 dispatch も adapter していたため採らない。
- Choice WC7: stats fit は Box-Cox 変換なしとして扱い、fit の sigma2 と状態を使用。lambda は null とし、逆 Box-Cox 経路に入れない。

クリーンルーム確認: R・R パッケージ・GPL のソースは参照・想起・転記していない。根拠はリポジトリ内の型・実装と `experiments/w147/c-studio/print-reference.R/.txt` の公開呼び出し・print 出力のみ。R の実行や外部ソース検索は行っていない。
