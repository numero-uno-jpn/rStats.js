# 作業報告

## 初回区切り: 日本語 API の未訳・stale の解消

- 対象: `generalized-linear-models.json`、`linear-models-and-anova.json`、`mixed-models.json`、`regression.json`
- 未訳 58 件を翻訳し、stale 29 件を訳し直して `stale` を削除しました (計 87 件)。
- 自己チェック: 対象 4 ファイルの 2,628 エントリを再読込。空の `ja` 0 件、`stale` 0 件、プレースホルダー・`{@link ...}`・インラインコードの不一致 0 件。
- 試験は実行していません。指定どおり翻訳 JSON のみを変更しました。
- 新しく決めた用語:
  - player columns → プレイヤー列 → BTM のモデルでプレイヤーを表す列の意味を明示。
  - categorical response → カテゴリ応答 → 応答がカテゴリ値であることを簡潔に表現。
  - predictor matrix → 説明変数行列 → 行が観測値、列が説明変数である行列を表現。
  - penalty value → ペナルティ値 → 正則化に用いる値を表現。
  - lambda sequence → lambda の系列 → 当てはめで用いる lambda の並びを表現。
  - class labels → クラスラベル → 多項応答のクラスを表すラベル。
  - reduced model → 縮小モデル → ネストしたモデル比較における小さい側のモデル。
- (要確認) として残した語: ありません。
- モデル ID: GPT-6。
- クリーンルーム確認: R、R パッケージ、GPL ソースにはアクセスせず、内容を参照・再現していません。ウェブ検索も行わず、リポジトリ内の英語 API 説明と翻訳規則・用語集だけを使用しました。

## 区切り 1: numerics (check-1)

- 対象: `experiments/w147/spec/missing-descriptions.json` の `numerics` 64 件。指定順の最初の分野を完了しました。
- 変更: `src/numerics/interp.ts`、`deriv.ts`、`integrate.ts`、`ode.ts`、`polyroot.ts`、`src/optim/constrOptim.ts`、`nlm.ts`、`nlminb.ts`、`optim.ts` の TSDoc `@param` のみ。
- 説明を追加した引数: 64 件。選択肢・コード本体・実行ロジックは変更していません。
- 自己チェック: 一覧の 64 件すべてに対応する `@param` があることを確認。作業前の指定土台 SHA と各ファイルを比較し、追加した TSDoc 行を除けば内容が完全一致することを確認しました。
- check-2: `tsc --noEmit` エラー 0 件、対象 763 試験の失敗 0 件、`spec:validate` 終了コード 0。
- 判断に迷ったもの: ありません。引数の役割は公開関数の既存説明、型、オプション定義、使用例から説明できる範囲に限定しました。
- モデル ID: GPT-6。
- クリーンルーム確認: R、R パッケージ、GPL ソースは参照せず、ウェブ検索もしていません。リポジトリ内の公開 API 説明・型・使用例のみを根拠にしました。


## 日本語 API: check-1 で追加された項目

- 対象: `docs/ja/api/numerical-methods.json` の未訳 64 件。すべて訳し、`stale` の残存はありません。
- 自己チェック: 全 266 エントリを検査し、空の `ja` 0 件、`stale` 0 件、`⟦codeN⟧`・`{@link ...}`・インラインコードの不一致 0 件。
- `en`、`hash`、キー、順序は check-1 のコミットから変更していないことを比較で確認しました。
- check-1: `tsc --noEmit` エラー 0 件、対象 763 試験の失敗 0 件、`spec:validate` 終了コード 0。
- 新しく決めた用語: interpolation node → 補間節点 → 補間点の値と区別して節点を明示。Hermite interpolating polynomial → Hermite 補間多項式 → 手法名は英字のままにして対象を明示。feasible region → 実行可能領域 → 制約付き最適化で制約を満たす領域を表現。scalar-valued / vector-valued function → スカラー値関数 / ベクトル値関数 → 関数の値域の型を区別。
- (要確認) として残した語: ありません。
- モデル ID: GPT-6。
- クリーンルーム確認: R、R パッケージ、GPL ソースにはアクセスせず、ウェブ検索もしていません。リポジトリ内の英語 API 説明、型、既存の訳語・翻訳規則だけを根拠にしました。

## 区切り 2: distributions (check-2)

- 対象: `experiments/w147/spec/missing-descriptions.json` の distributions 50 件。指定順の次の分野を完了しました。
- 変更: `src/distributions/smirnov.ts`、`src/random/extra.ts`、`beta.ts`、`continuous.ts`、`gamma.ts`、`poisson.ts` の TSDoc のみ。
- 内容: `psmirnov`・`qsmirnov` のベクトル引数説明、乱数生成 20 関数の options 引数説明と 30 プロパティの説明を追加しました。
- 自己チェック: 一覧の 50 件すべてに説明があることを check-2 上で再確認。6 ファイルを check-1 後の土台と比較し、コメントを除いたコードが完全一致することを確認しました。
- check-3: `tsc --noEmit` エラー 0 件、対象 763 試験の失敗 0 件、`spec:validate` 終了コード 0。
- 判断に迷ったもの: ありません。各プロパティの役割・既定値は関数の公開説明、型、実装で確認できる範囲に限定しました。
- モデル ID: GPT-6。
- クリーンルーム確認: R、R パッケージ、GPL ソースは参照せず、ウェブ検索もしていません。リポジトリ内の公開 API 説明・型・使用例のみを根拠にしました。


## 日本語 API: check-2 で追加された項目

- 対象: `random-numbers.json` の未訳 14 件、`distributions.json` の stale 4 件。計 18 件を翻訳し、stale 4 件を解除しました。
- 自己チェック: 対象ファイルの全エントリを検査し、プレースホルダー・`{@link ...}`・インラインコードの不一致 0 件。翻訳対象以外の `ja` は変更せず、`en`・`hash`・キー・順序も不変です。
- 新しく決めた用語: rate parameter → 率パラメータ → 分布のパラメータ名として「率」を明示。inverse-gamma distribution → 逆ガンマ分布 → 分布名の標準的な表記を使用。
- (要確認) として残した語: ありません。
- モデル ID: GPT-6。
- クリーンルーム確認: R、R パッケージ、GPL ソースは参照せず、ウェブ検索もしていません。リポジトリ内の英語 API 説明、翻訳規則、用語集のみを使用しました。

## 区切り 3: plot (check-3)

- 対象: `missing-descriptions.json` の plot 48 件、27 関数。
- 変更: `src/plot/models.ts`、`meta.ts`、`multivariate.ts`、`quality.ts`、`distribution.ts`、`survival.ts`、`emmeans.ts` の TSDoc のみ。
- 説明を追加したもの: 関数引数 45 件、options 型リテラルのプロパティ 3 件。各入力の役割と options の用途を関数の既存説明・型・オプション定義から個別に記述しました。
- 自己チェック: 一覧の 48 件すべてに説明があることを確認。7 ファイルを作業前の check-2 と比較し、コメントを除いたコードが完全一致することを確認しました。
- 試験は実行していません。型検査・関連試験は依頼者の check に委ねます。
- 判断に迷ったもの: ありません。既定値は型・実装で確認できるものだけを記載し、説明にない挙動を追加していません。
- モデル ID: GPT-6。
- クリーンルーム確認: R、R パッケージ、GPL ソースは参照せず、ウェブ検索もしていません。リポジトリ内の公開 API 説明・型・オプション定義・使用例のみを根拠にしました。


## 日本語 API: check-3 で追加された項目

- 対象: `docs/ja/api/plot-data.json` の未訳 44 件、stale 27 件。未訳 44 件を翻訳し、stale 27 件を訳し直して `stale` を削除しました。
- 自己チェック: 対象 71 件を確認。プレースホルダー `⟦codeN⟧`、`{@link ...}`、インラインコードの不一致 0 件。その他の訳済み項目は変更せず、`en`、`hash`、キー、順序も不変です。
- 新しく決めた用語: ありません。用語集の「推定周辺平均」「管理限界」「信頼帯」「統合推定値」などに従いました。
- (要確認) として残した語: ありません。
- モデル ID: GPT-6。
- クリーンルーム確認: R、R パッケージ、GPL ソースにはアクセスせず、ウェブ検索もしていません。リポジトリ内の API 英語説明、翻訳規則、用語集のみを使用しました。

## 区切り 4: timeseries (check-3 後)

- 対象: `missing-descriptions.json` の timeseries 39 件、22 関数、8 ファイル。
- 変更: `src/timeseries/armaTools.ts`、`forecastUtils.ts`、`kernel.ts`、`fft.ts`、`kalman.ts`、`arima.ts`、`tseries.ts`、`structTS.ts`。引数の `@param` と options のプロパティコメントのみを追加しました。
- 内容: 自己相関からの AR 係数、ARIMA 次数、カーネルの係数・帯域幅・適用、FFT・畳み込み、Kalman の予測・平滑化、時系列交差検証、残差検定、欠測補間、外れ値検出などの入力を説明しました。
- 自己チェック: 一覧の各引数と options プロパティに説明を追加。関数本体のロジックは変更していません。試験は実行していません。型検査・関連試験は依頼者の次の check に委ねます。
- 判断に迷ったもの: ありません。説明は既存の関数説明、型、options 定義に限定しました。
- モデル ID: GPT-6。
- クリーンルーム確認: R、R パッケージ、GPL ソースにはアクセスせず、ウェブ検索もしていません。リポジトリ内の公開 API 説明・型・options 定義のみを根拠にしました。


## 区切り 5: hypothesis-tests (check-3 後)

- 対象: `missing-descriptions.json` の hypothesis-tests 30 件。
- 監査結果: 21 件は options のインライン型に既に TSDoc が書かれていました。重複追加はせず、残る 9 件 (aovSummary の 2 オーバーロード、powerRocTest の 3 オーバーロードの引数) に説明を追加しました。
- 変更: `src/models/anovaSequential.ts`、`src/htest/rocVar.ts` のコメントのみ。検定・計算ロジックは変更していません。
- 自己チェック: 既存の options プロパティ説明を含め、一覧の 30 件すべてに説明が存在することを確認しました。試験は実行していません。
- 判断に迷ったもの: ありません。オーバーロードごとに引数の意味を区別して記述しました。
- モデル ID: GPT-6。
- クリーンルーム確認: R、R パッケージ、GPL ソースにはアクセスせず、ウェブ検索もしていません。リポジトリ内の API 説明・型・オーバーロード定義のみを根拠にしました。

## 区切り 6: smoothing (check-3 後)

- 対象: `missing-descriptions.json` の smoothing 29 件、13 関数、7 ファイル。
- 変更: `src/smoothing/loess.ts`、`ksmooth.ts`、`smoothSpline.ts`、`ppr.ts`、`src/models/splines.ts`、`runmed.ts`、`tukeySmooth.ts` の TSDoc のみ。
- 内容: loess の比較・予測・平滑化、単調回帰、カーネル回帰、平滑化スプライン、射影追跡回帰の予測、移動中央値、Tukey 平滑化の引数と `predictSpline` の `deriv` を説明しました。
- 自己チェック: 一覧の 29 件すべてを照合し、未対応 0 件。関数本体のロジックは変更していません。試験は実行していません。
- 判断に迷ったもの: ありません。オプションの意味と既定値は既存の型コメントに合わせました。
- モデル ID: GPT-6。
- クリーンルーム確認: R、R パッケージ、GPL ソースにはアクセスせず、ウェブ検索もしていません。リポジトリ内の API 説明・型・options 定義のみを根拠にしました。

## 区切り 7: descriptive (check-3 後)

- 対象: `missing-descriptions.json` の descriptive 28 件、10 関数、5 ファイル。
- 変更: `src/data/grouping.ts`、`src/descriptive/qcc.ts`、`table.ts`、`missing.ts`、`qccTools.ts` の TSDoc のみ。
- 内容: `aggregate`、`split`、`tapply` のグループ化入力、`naOmit` のオーバーロード、区間分割、CUSUM/EWMA 管理図、OC 曲線、工程能力の引数と `shewhartRules` の `runLength` を説明しました。
- 自己チェック: 一覧の 28 件すべてを照合し、未対応 0 件。関数本体のロジックは変更していません。試験は実行していません。
- 判断に迷ったもの: ありません。説明は既存の関数説明と型・options 定義に基づきました。
- モデル ID: GPT-6。
- クリーンルーム確認: R、R パッケージ、GPL ソースにはアクセスせず、ウェブ検索もしていません。リポジトリ内の API 説明・型・options 定義のみを根拠にしました。


## 区切り 8: linalg (check-3 後)

- 対象: `missing-descriptions.json` の linalg 14 件。
- 変更: `src/linalg/ops.ts`、`solve.ts`、`kappa.ts`、`qr.ts` の TSDoc のみ。
- 内容: データフレームの行・列結合オーバーロード、`outer` の options オーバーロード、行列式、一般化逆行列、QR 分解の fitted values・R・solve・X に関する引数と options プロパティを説明しました。
- 自己チェック: 一覧の 14 件すべてに対応する説明を追加。関数本体は変更していません。試験は実行していません。
- 判断に迷ったもの: ありません。既存の `@param options` の記述と型の既定値を保ち、型のプロパティに説明を加えました。
- モデル ID: GPT-6。
- クリーンルーム確認: R、R パッケージ、GPL ソースにはアクセスせず、ウェブ検索もしていません。リポジトリ内の型・関数説明のみを根拠にしました。

## 区切り 9: causal (check-3 後)

- 対象: `missing-descriptions.json` の causal 12 件。
- 変更: `src/causal/balance.ts`、`match.ts`、`weightit.ts` の TSDoc のみ。
- 内容: マッチング結果、処置指標、スコア、共変量列、重み付け設定、トリミング対象と設定、重みの要約対象を説明しました。オーバーロード間で共通する説明は共有 TSDoc に記載しました。
- 自己チェック: 一覧の 12 件すべてに対応する説明を追加。関数本体は変更していません。試験は実行していません。
- 判断に迷ったもの: ありません。既存の関数説明と型の範囲に限定しました。
- モデル ID: GPT-6。
- クリーンルーム確認: R、R パッケージ、GPL ソースにはアクセスせず、ウェブ検索もしていません。リポジトリ内の型・関数説明のみを根拠にしました。

## 区切り 10: io (check-3 後)

- 対象: `missing-descriptions.json` の io 12 件。
- 変更: `src/io/haven.ts`、`delim.ts`、`readxl.ts` の TSDoc のみ。
- 内容: labelled columns の因子化、CSV・区切りテキスト・Stata・SPSS・SAS・Excel ファイルの読み込みオプションを説明しました。
- 自己チェック: 一覧の 12 件すべてに `@param options` を追加。関数本体は変更していません。試験は実行していません。
- 判断に迷ったもの: ありません。説明は各オプション型と関数の既存説明に基づきました。
- モデル ID: GPT-6。
- クリーンルーム確認: R、R パッケージ、GPL ソースにはアクセスせず、ウェブ検索もしていません。リポジトリ内の型・関数説明のみを根拠にしました。

## 区切り 11: multivariate (check-3 後)

- 対象: `missing-descriptions.json` の multivariate 11 件。
- 変更: `src/multivariate/ckmeans.ts`、`classIntervals.ts`、`naiveBayes.ts` の TSDoc のみ。
- 内容: 1 次元 k-means と階級区分のオプション、naive Bayes の学習・予測オーバーロードの入力、行列入力の予測変数名を説明しました。
- 自己チェック: 一覧の 11 件すべてに対応する説明を追加。関数本体は変更していません。試験は実行していません。
- 判断に迷ったもの: ありません。行列入力の `names` は列と予測変数の対応を示すものとして説明しました。
- モデル ID: GPT-6。
- クリーンルーム確認: R、R パッケージ、GPL ソースにはアクセスせず、ウェブ検索もしていません。リポジトリ内の型・関数説明のみを根拠にしました。

## 区切り 12: format (check-3 後)

- 対象: `missing-descriptions.json` の format 11 件。
- 変更: `src/format/index.ts`、`src/format/report.ts` の TSDoc のみ。
- 内容: readable output の対象、表示形式・locale・精度などの設定、APA 形式レポートの対象と設定を説明しました。`FormatOptions.backtransf` は `exponentiate` の deprecated alias であることと対応値を明記しました。
- 自己チェック: 一覧の 11 件すべてに対応する説明を追加。関数本体は変更していません。試験は実行していません。
- 判断に迷ったもの: ありません。deprecated alias の意味は既存の型コメントと整合させました。
- モデル ID: GPT-6。
- クリーンルーム確認: R、R パッケージ、GPL ソースにはアクセスせず、ウェブ検索もしていません。リポジトリ内の型・関数説明のみを根拠にしました。

## 区切り 13: regression (check-3 後)

- 対象: `missing-descriptions.json` の regression 2 件。
- 変更: `src/models/rlm.ts` の `rlmSummary` と `rlmVcov` の TSDoc のみ。
- 内容: 現在は空オブジェクトのみを受け付ける予約 options 引数であることを説明しました。
- 自己チェック: 一覧の 2 件に説明を追加。関数本体は変更していません。試験は実行していません。
- 判断に迷ったもの: ありません。型 `Record<string, never>` に従い、未実装の設定項目を推測していません。
- モデル ID: GPT-6。
- クリーンルーム確認: R、R パッケージ、GPL ソースにはアクセスせず、ウェブ検索もしていません。リポジトリ内の型・関数説明のみを根拠にしました。


## 日本語 API: check-4 (37d6b9de8)

- 対象: 日本語 API の未訳 135 件、stale 7 件。未訳を訳し、stale の訳を英語の更新内容に合わせて修正して `stale` を削除しました。
- 変更: `docs/ja/api/*.json` の `ja` 値のみ。英語 `en`、`hash`、キー、順序は維持し、TSDoc や実装コードは変更していません。
- 対象分野: 因果推論、データファイル、データフレーム、記述統計、仮説検定、線形代数、線形モデル、 多変量解析、出力、回帰、平滑化、時系列。
- 自己チェック: API JSON 全ファイルを再走査し、空の `ja` 0 件、`stale` 0 件を確認しました。プレースホルダー・インラインコード・`{@link ...}` は原文に対応させました。
- TSDoc の行頭形式は変更していません。乱数関数の説明や、2 つ目以降の overload の引数説明も追加していません。
- 試験は実行していません。依頼どおり翻訳 JSON とこの報告だけを変更しました。
- 判断に迷ったもの: ありません。既存の用語集と各 API の英語説明に従いました。
- クリーンルーム確認: R、R パッケージ、GPL ソースにはアクセスせず、ウェブ検索もしていません。リポジトリ内の英語 API 説明、既存訳、翻訳規則・用語集のみを根拠にしました。


## 品質再監査: 日本語 API 翻訳 (2026-12-18)

- 対象: check-4 で変更した 12 ファイル。合計 6,272 エントリを、土台 `37d6b9de8` と再比較しました。
- 品質修正:
  - 用語集の `sample size → 標本サイズ` に合わせ、ROC 検定の訳語を統一しました。
  - ROC の `binormal model` を「二正規モデル」とし、「二項正規モデル」と読める表現を避けました。
  - 既存訳の `forecastFromArima#summary` にあったリンク不一致 (`{@link arima}` の欠落) と、原文にないインラインコード `forecast.Arima()` を修正しました。
- 差分: check-4 の未訳 135 件と stale 7 件の計 142 件に加え、上記の既存訳 1 件を修正しました。合計 143 エントリの `ja` を変更し、stale 7 件を解除しました。
- 再検査: 12 ファイルすべてで JSON の読み込みに成功。空の `ja` 0 件、`stale` 0 件、プレースホルダー・`{@link ...}`・インラインコードの不一致 0 件。キーと順序、全 `en`、全 `hash` は土台から不変で、stale の削除以外にエントリ構造の変更はありません。
- コード、TSDoc、英語原文、用語集は変更していません。試験は実行していません。
- 新たに記録する用語: binormal model → 二正規モデル → ROC の二正規モデルを指し、二項分布と誤解される表現を避けるため。
- 残る注意: この再監査は翻訳 JSON の構造・原文トークンとの対応と、各訳文の意味・用語を確認したものです。アプリケーションの試験や TypeDoc の再生成は行っていません。


## 品質再監査: TSDoc の重複タグ (2026-12-18)

- 対象: `missing-descriptions.json` が参照する 65 個のソースファイルの TSDoc ブロック。
- 監査: 各ブロックの `@param` タグを走査し、同一コメント内の重複パラメータ名を検出しました。
- 修正: `src/descriptive/missing.ts` の `naOmit` に重複していた `@param x` を 1 件に統合し、ベクトルの受け付ける型を過不足なく記述しました。`src/data/grouping.ts` の `aggregate` に重複していた `@param options` を 1 件に統合し、`AggregateOptions` へのリンクと設定内容を明示しました。
- 再監査: 65 ファイルすべてで同一 TSDoc ブロック内の重複 `@param` 名 0 件。
- 変更は TSDoc コメントのみ。関数シグネチャ、実装、翻訳 JSON は変更していません。
- この再監査後の型検査・試験は未実行です。直前の check-5 では型検査 0 件、対象 763 試験の失敗 0 件、日本語 API 未訳 0・stale 0、`spec:validate` 成功でした。
- クリーンルーム確認: R、R パッケージ、GPL ソースにはアクセスせず、ウェブ検索もしていません。リポジトリ内の TSDoc と型定義のみを確認しました。
