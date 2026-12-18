# 担当① 実装報告

## A: 警告の多言語化

### 区切り A-1: 表示境界と初期カタログ

- C4 の check-2 は型検査 0、関連試験 274 件成功。仕様検査の5件は依頼者側で扱うため変更しない。日本語 API の未訳 `forecastFromArima#@param fit` を翻訳し、stale なし。
- 公開 API: `translateWarning(message, locale?)` を追加。`src/entries/format.ts` から公開し、既存の `FormatLocale` を受け取る。locale 省略時は英語。カタログにない文は原文のまま返す。
- 表示境界: `toBlocks` が `warnings` list の項目だけを翻訳する。`messages` / `notes`、通常のフィールド文字列は変更しない。`format` / `print` は既存の `toBlocks` 経路を共有する。結果オブジェクトの `warnings` と `setWarningHandler` のメッセージは変更しない。
- 新規ファイル: `src/format/warningCatalog.ts` と `src/format/warnings/{en,ja,zh,ko,es,de,fr,pt}.ts`。固定文 12 件を安定 ID で登録し、8 locale すべての辞書キーが完全一致すること、英語辞書が原文テンプレートと一致することを module initialization で検証する。重複する英文テンプレートも起動時エラーにする。
- 試験: `test/formatWarnings.test.ts`。8 locale の訳、未知文の原文 fallback、空文字、`toBlocks` / `format` の警告 list のみの翻訳、messages への非適用、元オブジェクト非変更を確認する。
- **進捗の範囲:** これは A の最初の実装区切りであり、A 完了ではない。基準 inventory は開始時点の `5e54e7f45cb07054ea415405a6b5e85b4ecf9702` にある `experiments/w147/warnings-inventory.json` (blob `4e862d9a4afeb5d6698c9a626cc554bbedfb2668`)。literal 166 distinct + template 84 distinct のうち、現時点のカタログは固定文 12 件 (literal 12/166、template 0/84、variable 由来 0)。残りの固定文・全 template・variable 由来の完成文、365 record の台帳分類、全 Vitest/TSDoc runtime coverage は次区切りで追加する。未登録文は安全側に倒して原文表示する。
- この区切りのテストは追加したが、この環境では実行していない。check-3 で型・試験・API 文書生成を確認する。
- Choice WA1/WA2/WA3/WA4/WA5/WA7: 推奨どおり独立カタログ・完全一致・未知文原文 fallback・handler 英語維持・8 locale の辞書を採用。現段階で8辞書は同一12 ID集合。WA6 の静的/runtime 網羅は未完了であり、完了と報告しない。
- 表示例: English `glm.fit: algorithm did not converge`; 日本語 `glm.fit: アルゴリズムが収束しませんでした`。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照・想起・転記していない。根拠はリポジトリの警告 inventory、TypeScript の表示経路、既存 locale の構造と設計書のみ。

## C4: stats の arima fit からの予測

- check-2: **合格**。型検査 0 件、関連試験 274 件すべて成功、日本語 API は翻訳 1 件を除き stale 0。仕様検査の5件の fail/error は依頼者側で扱うため変更しない。
- 日本語 API: `forecastFromArima#@param fit` を「{@link forecastArima} または {@link arima} が返す ARIMA の当てはめ結果。」と翻訳。

- check: **check-2 合格**。型検査 0 件、関連試験 274 件すべて成功。check-1 で見つかった ARIMA fit の収束誤差に対する過度に厳しい許容差を修正した結果、再確認で失敗は解消した。
- check-1 の API 仕様検査は、意図した公開型拡張 (`ForecastArimaResult | ArimaResult`) が旧 scaffold (`ForecastArimaResult` のみ) と異なるため 2 mismatch が残る。仕様ファイルは指示書 0 節で書込禁止かつ Claude が scaffold を追随させる担当なので変更していない。引数名 `given` は既存契約に合わせ `fit` に戻した。
- check-1 の日本語 API 検査で stale だった `forecastFromArima#summary` は、現行英文に対応する既存訳を保持したまま stale を解除した。
- 公開 API: 既存の `forecastFromArima(fit, options)` が `ArimaResult` も受け付ける。追加関数名なし。stats fit は `series = x.slice()`、`lambda = null`、`biasadj = false`、`drift = false` として正規化。架空の AICc/BIC/fitted は作らない。
- `forecast()` の stats fit 分岐も同じ正規化経路を使い、二重 adapter を除去。既存 `ForecastArimaResult` は同じ計算経路を維持。
- 入力検査: ARIMA order、state-space の期待次元 (ARMA 状態長 + differencing 状態長)、状態値、共分散行列、sigma2、学習時 xreg の列長、将来 xreg の列数・horizon・有限値を確認。不正な状態や xreg を NaN 予測として通さず明示エラーにする。
- 試験 `test/forecastFromArimaStats.test.ts`: `experiments/w147/c-studio/print-reference.R` と同じ y を使用。ARIMA(1,0,0) の mean/lower/upper を17桁の基準値と比較し、ARIMA(2,1,1) の mean と80/95%区間を比較。さらに h=1・単一level、forecast() との一致、xregの列数/長さ/NaN、警告伝播、不正状態、fit非変更、極端スケールを検査する。
- 試験はこの環境では実行していない。17桁の基準値を保持した試験は check-2 で成功した。
- 表示例: `forecastFromArima(arima(y, { order: [1, 0, 0] }), { h: 3, level: [95] })`。英語 method は `ARIMA(1,0,0) with non-zero mean`。予測 API 自体は locale 依存の表示文を生成しない。
- 誤りの台帳: 指示書 2 節は `reliability/bugs.json` への追記を求める一方、0 節の書込許可リストには同ファイルがありません。ユーザーの「0節にある所だけ」という明示制約を優先し、同ファイルへの変更は取り消しました。CHANGELOG の 1.47.0 Unreleased には記録済み。許可リストの矛盾は check-1 の取り込み前に依頼者側で解消が必要です。
- Choice WC4: 推奨どおり直接受け付け、`forecast()` と正規化を共有。明示拒否案は、必要状態が stats fit にあり、既存 dispatch も adapter していたため採らない。
- Choice WC7: stats fit は Box-Cox 変換なしとして扱い、fit の sigma2 と状態を使用。lambda は null とし、逆 Box-Cox 経路に入れない。

クリーンルーム確認: R・R パッケージ・GPL のソースは参照・想起・転記していない。根拠はリポジトリ内の型・実装と `experiments/w147/c-studio/print-reference.R/.txt` の公開呼び出し・print 出力のみ。R の実行や外部ソース検索は行っていない。

### 区切り A-2: check-3 の修正

- check-3 の型エラー 1 件を修正。8 言語の辞書を構築した後も TypeScript が `dictionaries.en` を未定義と扱うため、全辞書のキー集合を先に検証した制御フローに合わせて参照を明示的に絞り込んだ。
- `test/formatAll.test.ts` と `test/formatDictionaries.test.ts`: 公開 API の宣言を `src/format/index.ts` に明示した。再 export のみでは既存の静的検査が要求する `export function translateWarning` を満たさなかったため、カタログ関数への薄い委譲関数に変更した。
- `test/formatWarnings.test.ts`: `warnings` だけを持つオブジェクトが table 認識に先取りされ、warning list が生成されない経路を修正。table 判定から `warnings` / `messages` / `notes` を除き、これらを文の list block として扱う。
- 変更ファイル: `src/format/warningCatalog.ts`、`src/format/index.ts`、`src/format/walk.ts`。
- check-3 の失敗内容に対応するコード修正は完了。こちらでは指定環境の npm/Vitest/tsc を実行できないため、修正後の合格は未確認。次の check で再検証する。仕様検査の fail/error は指示どおり変更していない。
- 日本語 API: check-3 の結果は「不明」で、抽出後の `docs/ja/api/output.json` に `translateWarning` の新規項目はまだ存在しない。新しい TSDoc 項目が生成された check で、翻訳対象と範囲を確認して処理する。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照・想起・転記していない。根拠は本リポジトリの実装、既存試験、設計書、check-3 の出力のみ。

### 区切り A-3: check-4 の修正

- 試験失敗 8 件 (formatDictionaries の en/ja/zh-Hans/ko/es/de/fr/pt-BR) は、文書例の `coefci` が表示する `colNames` ラベルの辞書漏れが共通原因。英語に `column names`、日本語に `列名)、中国語に `列名)、韓国語に `열 이름)、スペイン語に `nombres de columnas`、ドイツ語に `Spaltennamen`、フランス語に `noms des colonnes`、ポルトガル語に `nomes das colunas` を追加した。
- TukeyHSD の snapshot 不一致は、結果型に同じ配列を指す `pAdj` と `pAdjusted` があり、generic table の列認識で別々の列として扱われる点を修正。既存 alias 表に `pAdjusted: "pAdj"` を加え、`objectTable` で primary と alias が同じ数値配列の場合に alias 列だけを除外する。別値の場合は両方を保持する。
- 日本語 API の未訳 4 件 (`translateWarning#summary`、`@param message`、`@param locale`、`@returns`) を翻訳。古くなった `toBlocks#summary` は警告リスト項目の locale 翻訳を含む現行英文に合わせて訳し直し、stale を解除した。
- 変更ファイル: `src/format/locale.ts`、`src/format/{ja,zh,ko,es,de,fr,pt}.ts`、`src/format/generic.ts`、`docs/ja/api/output.json`。
- check-4 の型検査は失敗 0 件。今回の修正後の Vitest / tsc はこの実行環境から起動できないため未再実行。原因に対応する修正を行ったが、合格は次の check で確認すること。仕様検査の fail/error は依頼どおり変更していない。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照・想起・転記していない。根拠はリポジトリ内の結果型、formatter、辞書、テスト、check-4 の出力のみ。

### 区切り A-4: WA6 の静的 inventory 基準を固定

- check-5: **合格**。型検査 0 件、対象試験 1130 件すべて成功、日本語 API untranslated/stale とも 0、仕様検査終了コード 0。これを次の実装の基準 HEAD とした。
- 設計書の inventory を再集計し、365 source-position records (literal 189 / template 88 / variable 88)、distinct literal 166 / template 84 を確認した。「約250型」は固定文とテンプレートの distinct 合計であり、variable 37 identifier は別途生成元追跡が必要。
- WA6 の最初の自動検査として `test/warningInventory.test.ts` を追加。基準レコード数、kind 別件数、distinct 数、同一位置・同一内容の重複レコードがないことを固定する。inventory の縮退・意図しない再生成を検出するための基礎試験であり、**カタログとの全件対応や runtime/TSDoc coverage を証明する試験ではない**。
- 現時点のカタログは固定文 12 ID のまま。残る literal/template と variable 由来の完成文の登録・8 locale 翻訳、365 records の catalog/upstream/non-message の一意分類、全 Vitest と TSDoc example の collector は未完了。A 完了とは扱わない。
- 変更ファイル: `test/warningInventory.test.ts`。
- 表示境界・警告発生条件・handler の契約は変更していない。テストはこの実行環境では実行していない。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照・想起・転記していない。根拠はこのリポジトリの inventory、設計書、実装のみ。

### 区切り A-5: inventory 由来の追加警告と8言語辞書

- カタログに autoArima の固定警告 5 件を追加: Guerrero/Box-Cox の正値条件、季節差分の重複、過剰な差分回数、alpha の下限・上限補正。
- causal.match / causal.mediate から固定警告 4 件を追加: treated/control の不均衡による未マッチ (2型)、有効な Match がない場合、ノンパラメトリック bootstrap で robustSE を無視する場合。
- 追加した9 IDは en/ja/zh-Hans/ko/es/de/fr/pt-BR の全辞書に同じキーで登録。既存の完全一致 lookup による照合を使い、警告生成元や handler は変更していない。
- `test/formatWarnings.test.ts` に9件の全 locale 翻訳・英語原文維持のテストを追加。既存の8 locale の辞書キー一致チェックも全件適用される。
- 変更ファイル: `src/format/warningCatalog.ts`、`src/format/warnings/{en,ja,zh,ko,es,de,fr,pt}.ts`、`test/formatWarnings.test.ts`。
- **残作業を明記:** inventory の literal 166 distinct / template 84 distinct の全件登録はまだ終わっていない。現カタログは既存12 ID + 今回9 ID。テンプレートの型付き placeholder 照合、variable 由来の完成文41件の登録、365 record 全件の一意分類、全 Vitest/TSDoc runtime collector は未完了。したがって A および WA6 は未完了であり、完了とは報告しない。
- この環境では Vitest / tsc を実行できていない。check-5 は今回の変更前の基準結果であり、今回の変更後に合格したとは主張しない。次の check で型・辞書・翻訳試験を再実行する必要がある。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照・想起・転記していない。根拠は repository 内の inventory、設計書、TypeScript の警告生成箇所と既存テストのみ。


### 区切り A-6: 入出力警告の固定文を追加

- inventory の src/io/delim.ts から固定文4件（ISO-2022-JP 判定、不完全な最終行、引用文字列内 EOF、header と col.names の長さ不一致）を登録した。
- en/ja/zh-Hans/ko/es/de/fr/pt-BR の全辞書に同じ4 IDを追加。source warning は変更せず、表示境界での既存完全一致照合を利用する。
- test/formatWarnings.test.ts に4文 × 7非英語 locale の翻訳照合と、英語原文維持の試験を追加。
- warningCatalog.ts の欠落カンマは直前の修正コミットで補った。今回の追加を含む tsc / Vitest は未実行であり、次の check で確認する。
- 進捗: カタログ36 ID。365 inventory の全件分類、全固定文・テンプレート、variable 由来の完成文、型付き placeholder、runtime/TSDoc collector は未完了。A 完了とは扱わない。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照・想起・転記していない。根拠は repository 内の inventory、設計書、TypeScript の警告生成箇所、既存辞書とテストのみ。


### 区切り A-7: 文字コード・表計算日付の固定警告

- inventory の src/io/delim.ts、src/io/haven.ts、src/io/readxl.ts から固定文6 distinct を追加した。文字コード判定の windows-1252 fallback はテキスト本体と統計ファイル内文字列で意味の異なる2 IDに分け、readTableHeader の不完全行警告と readxl の日付警告3件を登録した。
- 8 locale の辞書を同一 ID 集合に更新し、formatWarnings.test.ts に6文 × 7非英語 locale の翻訳照合を追加した。
- 現在のカタログは31 ID。固定文のうち残りの未登録分、84 distinct template の型付き照合、variable 由来完成文、365位置の一意分類、全 runtime/TSDoc coverage は未完了。A 完了とは扱わない。
- この環境では tsc / Vitest を実行できないため、合格は主張しない。次の check でカタログ構文・型・辞書集合・翻訳テストを確認する。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照・想起・転記していない。根拠は repository 内の inventory、設計書、TypeScript の警告生成箇所、既存辞書とテストのみ。


### 区切り A-8: クラスタリング・階級区分の固定警告

- inventory の src/multivariate/ckmeans.ts と src/multivariate/classIntervals.ts をソース位置で確認し、固定警告9 distinct を登録した。クラスター数の入力上限補正・探索範囲端の助言、欠損値の除外、n の補正と各値を独立階級とする通知、fixedBreaks の範囲不足、大規模データのサンプリング通知を含む。
- ckmeans の改行と classIntervals の文字どおりの backslash+n を区別して原文テンプレートに保持した。表示文の改行・エスケープを正規化して同一視していない。
- 8 locale の辞書と formatWarnings.test.ts を更新し、9文の原文照合と各 locale の非空翻訳を試験対象に加えた。
- カタログは40 ID。残る literal / template / variable の全件分類と、動的テンプレート照合、runtime/TSDoc collector は未完了。A 完了とは扱わない。
- tsc / Vitest はこの環境で実行できないため、合格は主張しない。次の check で構文、型、全辞書キー、翻訳試験を確認する。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照・想起・転記していない。根拠は repository 内の inventory、設計書、TypeScript の警告生成箇所、既存辞書とテストのみ。


### 区切り A-9: 平滑化・最適化の固定警告

- inventory と src/smoothing/{loess,smoothSpline}.ts、src/optim/{nlm,optim}.ts の発生箇所を確認し、固定警告7 distinct を追加した。span/enp.target の競合、重複 x を用いた交差検証、gradient の不整合、最適化手法と bounds/control の制約、整数範囲への変換警告を含む。
- Nelder-Mead の1次元警告は改行と引用符を保持し、全8 locale で関数名・手法名・引数名を保持した。
- 8 locale の辞書と formatWarnings.test.ts を更新し、7文すべての原文照合と非英語 locale 翻訳を追加した。
- カタログは47 ID。残る literal / template / variable の全件分類、動的テンプレート照合、runtime/TSDoc collector は未完了。A 完了とは扱わない。
- tsc / Vitest はこの環境で実行できないため、合格は主張しない。次の check で構文、型、全辞書キー、翻訳試験を確認する。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照・想起・転記していない。根拠は repository 内の inventory、設計書、TypeScript の警告生成箇所、既存辞書とテストのみ。


### 区切り A-10: 因果推論・メタ解析の固定警告

- inventory の src/causal/match.ts と src/meta/{metabin,metaother,rmaGlmm,rmaMh,rmaMv,rmaRobust}.ts の生成箇所を確認し、固定警告13 distinct を追加した。対照群過多での未マッチ除外、Q.Cochrane / Peto の注意、標準偏差による研究除外、NA を含む研究の除外、UM.RS の nAGQ 制約、飽和モデル不成立、yi/vi の NA、R と random の不整合、非正の標本分散、内側因子の単一水準、予測時に無視される引数を含む。
- 8 locale の辞書と formatWarnings.test.ts を更新し、13文の完全一致と非英語 locale 翻訳を試験対象に加えた。
- カタログは60 ID。inventory 全体の literal/template/variable の一意分類、動的テンプレートの型付き照合、runtime/TSDoc collector は未完了。A 完了とは扱わない。
- tsc / Vitest はこの環境で実行できないため、合格は主張しない。次の check で構文、型、辞書キー、翻訳試験を確認する。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照・想起・転記していない。根拠は repository 内の inventory、設計書、TypeScript の警告生成箇所、既存辞書とテストのみ。


### 区切り A-11: GLM の反復・収束警告

- inventory の src/models/glm.ts の発生箇所を確認し、固定警告7 distinct を登録した。IRLS の発散・範囲外・逸脱度増加に伴うステップ縮小、内部ループの補正失敗、分離の可能性を示す収束時の線形予測子変化、境界値停止、帰無逸脱度の計算不収束を含む。
- 8 locale の辞書と formatWarnings.test.ts を更新し、7文の原文照合と非英語 locale 翻訳を追加した。
- カタログは67 ID。literal 166 distinct のうち登録済みのものは一部であり、残りの固定文、84 distinct template、variable 由来完成文、365位置の一意分類、runtime/TSDoc collector は未完了。A 完了とは扱わない。
- tsc / Vitest はこの環境で実行できないため、合格は主張しない。次の check で構文、型、辞書キー、翻訳試験を確認する。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照・想起・転記していない。根拠は repository 内の inventory、設計書、TypeScript の警告生成箇所、既存辞書とテストのみ。


### 区切り A-12: Ansari–Bradley 検定・ROC の固定警告

- inventory と src/htest/ansariTest.ts / rocTest.ts の発生箇所を確認し、固定警告12 distinct を追加した。Ansari–Bradley 検定の ties・信頼集合・推定量の計算不能、ROC の AUC=1 に関する注意、bootstrap の NA 除外、対応ありの可能性、DeLong / Venkatraman 検定の方向条件を含む。
- 同一文が複数の Ansari–Bradley 経路で発生する信頼集合警告は1 IDへ統合し、元の英語文と返却条件は変更していない。
- 8 locale の辞書と formatWarnings.test.ts を更新し、12文の原文照合と非英語 locale 翻訳を追加した。
- カタログは79 ID。literal inventory の未登録文、84 distinct template の型付き照合、variable 由来完成文、365位置の一意分類、runtime/TSDoc collector は未完了。A 完了とは扱わない。
- tsc / Vitest はこの環境で実行できないため、合格は主張しない。次の check で構文、型、辞書キー、翻訳試験を確認する。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照・想起・転記していない。根拠は repository 内の inventory、設計書、TypeScript の警告生成箇所、既存辞書とテストのみ。


### 区切り A-13: free1way・検出力・ROC 分散の固定警告

- inventory と src/htest/free1way.ts、power.ts、rocVar.ts の発生箇所を確認し、固定警告10 distinct を登録した。free1way の引数長・ペナルティ付き尤度・群分離・厳密置換分布、検出力計算で解が得られない場合、ROC 分散・共分散の AUC=1 と非対応データに関する注意を含む。
- free1way の厳密置換分布の警告は複数条件から同じ英文で発生するため1 IDへ統合した。ROC bootstrap の NA 警告は A-12 で登録済みの同一英文を共有し、重複登録していない。
- 8 locale の辞書と formatWarnings.test.ts を更新し、10文の原文照合と非英語 locale 翻訳を追加した。
- カタログは89 ID。残る literal / template / variable の全件分類、型付き placeholder 照合、runtime/TSDoc collector は未完了。A 完了とは扱わない。
- tsc / Vitest はこの環境で実行できないため、合格は主張しない。次の check で構文、型、辞書キー、翻訳試験を確認する。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照・想起・転記していない。根拠は repository 内の inventory、設計書、TypeScript の警告生成箇所、既存辞書とテストのみ。


### 区切り A-14: glmnet・混合モデル・分散分析・順序モデルの固定警告

- inventory と src/models/glmnet.ts、mixedConfint.ts、aovTables.ts、clm.ts の発生箇所を確認し、固定警告11 distinct を追加した。glmnet の family 別 type.measure 制約と fold 内 AUC 件数、プロファイル中の NA と分散プロファイル区間、ANOVA の不均衡・未実装標準誤差、順序モデルの切片仮定・class 予測時の標準誤差抑止・ランク欠損予測の注意を含む。
- 8 locale の辞書と formatWarnings.test.ts を更新し、11文の原文照合と非英語 locale 翻訳を追加した。
- カタログは100 ID。literal inventory の未登録分、84 distinct template の型付き照合、variable 由来完成文、365位置の一意分類、runtime/TSDoc collector は未完了。A 完了とは扱わない。
- tsc / Vitest はこの環境で実行できないため、合格は主張しない。次の check で構文、型、辞書キー、翻訳試験を確認する。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照・想起・転記していない。根拠は repository 内の inventory、設計書、TypeScript の警告生成箇所、既存辞書とテストのみ。


### 区切り A-15: Cox・メタ解析・スプライン・生存時間の固定警告

- inventory と src/models/coxph.ts、metaAnalysis.ts、splines.ts、survreg.ts の発生箇所を確認し、固定警告10 distinct を追加した。robust=FALSE での cluster 無視、反復上限・無限係数、ni が小さい場合の標本分散推定不可、無限大の yi/vi の NA 化、境界ノットの重複・移動、境界外 x による基底の条件不良、無効 status / interval の NA 化を含む。
- Cox 系の「Ran out of iterations and did not converge」は複数ファイルで共通の同一英文であるため1 IDへ統合。survreg の同一 interval 警告も1 IDへ統合した。
- 8 locale の辞書と formatWarnings.test.ts を更新し、10文の原文照合と非英語 locale 翻訳を追加した。
- カタログは110 ID。残る literal / template / variable の全件分類、型付き placeholder 照合、runtime/TSDoc collector は未完了。A 完了とは扱わない。
- tsc / Vitest はこの環境で実行できないため、合格は主張しない。次の check で構文、型、辞書キー、翻訳試験を確認する。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照・想起・転記していない。根拠は repository 内の inventory、設計書、TypeScript の警告生成箇所、既存辞書とテストのみ。


### 区切り A-16: inventory のソース表記と実行時警告文の区別

- warning-inventory.py を確認したところ、literal の text は TypeScript の文字列リテラル本体を引用符だけ除いて保存しており、JavaScript のエスケープを実行時文字列へ復号していない。したがって inventory の "\\n" と実行時の改行、"\\\\n" と実行時の文字どおりの backslash+n は異なる。単純な文字列一致では coverage を誤判定する。
- test/warningInventory.test.ts にソースリテラルの escape decoder を追加し、改行とエスケープされた backslash+n を区別する試験を追加した。
- 現在の登録済み固定警告は、ソース literal の escape を復号して比較すると 110 distinct。raw text のまま比較したときに漏れに見えた ckmeans の4文も、実行時メッセージとしてはカタログに登録済みである。
- これは inventory の件数を変える変更ではなく、coverage 判定の基準を正しくするための補正。template / variable の分類・照合は引き続き別工程とする。
- tsc / Vitest はこの環境で実行できないため、試験合格は主張しない。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照・想起・転記していない。根拠は repository 内の inventory 生成スクリプト、TypeScript の警告生成箇所、既存テストのみ。


### 区切り A-17: Bradley–Terry・GLM family・混合モデル・多項ロジスティックの固定警告

- inventory と src/models/bradleyterry.ts、glmFamily.ts、lmerAnova.ts、multinom.ts の発生箇所を確認し、固定警告8 distinct を追加した。Bradley–Terry の飽和能力・ランダム効果なし、二項 GLM の非整数度数・成功数、モデル名の汎用化、REML 設定の混在、多項ロジスティックの分離と Newton 非収束を含む。
- 8 locale の辞書と formatWarnings.test.ts を更新し、8文の原文照合と非英語 locale 翻訳を追加した。
- カタログは118 ID。literal inventory の未登録分、84 distinct template の型付き照合、variable 由来完成文、365位置の一意分類、runtime/TSDoc collector は未完了。A 完了とは扱わない。
- tsc / Vitest はこの環境で実行できないため、合格は主張しない。次の check で構文、型、辞書キー、翻訳試験を確認する。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照・想起・転記していない。根拠は repository 内の inventory、設計書、TypeScript の警告生成箇所、既存辞書とテストのみ。


### 区切り A-18: 密度推定・品質管理図の固定警告

- inventory と src/descriptive/density.ts、qccTools.ts、qcc.ts の発生箇所を確認し、固定警告7 distinct を追加した。重みの合計と密度の関係、重みを使わない帯域幅選択、x の重複値の統合、二項 / Poisson の離散性による ARL 値への注意、規格限界外の目標値、チャート種別の既定値を含む。
- 8 locale の辞書と formatWarnings.test.ts を更新し、7文の原文照合と非英語 locale 翻訳を追加した。
- カタログは125 ID。残る固定文・テンプレート・variable 由来完成文の全件分類と照合、runtime/TSDoc collector は未完了。A 完了とは扱わない。
- tsc / Vitest はこの環境で実行できないため、合格は主張しない。次の check で構文、型、辞書キー、翻訳試験を確認する。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照・想起・転記していない。根拠は repository 内の inventory、設計書、TypeScript の警告生成箇所、既存辞書とテストのみ。


### 区切り A-19: 連結式で組み立てられる警告の分類と型付き照合

- inventory 生成スクリプトは warning 呼び出しの第1引数の先頭 token だけを記録するため、文字列連結で後続文字列や変数を足す警告の一部を literal fragment として分類していた。src/causal/weightit.ts、src/io/delim.ts、src/models/gee.ts、nls.ts、rlm.ts を確認し、静的連結で完成する WeightIt 警告1件と、動的値を含むテンプレート5件を区別した。
- WeightIt は2つの静的文字列を結合した完全な警告文をカタログに登録。精度損失の数値文字列、GEE / rlm の反復回数、NLS のパラメータ名は型付き placeholder として登録した。
- translateWarning に完全一致を先に試し、その後で専用 pattern を照合する経路を追加。integer は数字列に限定し、identifier は空値を拒否し、numeric-text は元の表記を変換せず保持する。捕捉値は翻訳文にそのまま戻す。
- 8 locale の辞書と formatWarnings.test.ts を更新し、5動的文の値保持・全 locale 翻訳・整数以外の反復回数を拒否する試験を追加した。
- これらは inventory の literal fragment として記録されていたが、実際の表示文は連結後の全文である。以後の coverage はソース表記ではなく実行時メッセージを対象にする。
- カタログは131 ID。残る固定文35 distinct、template literal 84 distinct と連結式由来 template 5 distinct、その他の variable 由来警告、365位置の一意分類、runtime/TSDoc collector は未完了。A 完了とは扱わない。
- tsc / Vitest はこの環境で実行できないため、合格は主張しない。次の check で構文、型、pattern の曖昧一致、辞書キー、翻訳試験を確認する。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照・想起・転記していない。根拠は repository 内の inventory 生成スクリプト、TypeScript の警告生成箇所、既存辞書とテストのみ。


### 区切り A-20: ANOVA・混合モデル・回帰の固定警告

- inventory と src/models/aovEz.ts、aovStrata.ts、carAnova.ts、clmm.ts、coxme.ts、formula.ts、glmAnova.ts、glmNb.ts、lmerTest.ts、mixedSimulate.ts、mle.ts、rq.ts、step.ts の発生箇所を確認し、固定警告13 distinct を追加した。
- 8 locale の辞書と formatWarnings.test.ts を更新し、13文の完全一致照合と非英語 locale 翻訳を追加した。
- カタログは144 ID。残る固定文、84 distinct template と連結式由来 template、variable 由来警告、365位置の一意分類、runtime/TSDoc collector は未完了。A 完了とは扱わない。
- tsc / Vitest はこの環境で実行できないため、合格は主張しない。次の check で構文、型、辞書キー、翻訳試験を確認する。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照・想起・転記していない。根拠は repository 内の inventory、TypeScript の警告生成箇所、既存辞書とテストのみ。


### 区切り A-21: 一致度・ICC・推測検定の固定警告

- inventory と src/htest/agreement.ts、blandAltmanMore.ts、chisqTest.ts、ciCoords.ts、iccPsych.ts、mcreg.ts、normalityTests.ts、および nls.ts / rlm.ts の発生箇所を確認し、固定警告10 distinct を追加した。
- 項目分散なしの削除、Bland–Altman の標準偏差・被験者間分散、周辺度数ゼロのシミュレーション、AUC=1 の ROC 座標区間、ICC の完全適合、Passing-Bablok の点数不足、p 値下限、完全適合 NLS / RLM を含む。
- 8 locale の辞書と formatWarnings.test.ts を更新し、10文の完全一致照合と非英語 locale 翻訳を追加した。
- カタログは154 ID。残る固定文と動的 template、variable 由来警告、365位置の一意分類、runtime/TSDoc collector は未完了。A 完了とは扱わない。
- tsc / Vitest はこの環境で実行できないため、合格は主張しない。次の check で構文、型、辞書キー、翻訳試験を確認する。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照・想起・転記していない。根拠は repository 内の inventory、TypeScript の警告生成箇所、既存辞書とテストのみ。


### 区切り A-22: 文字コード・ROC・同等性・順位検定の固定警告

- inventory と src/io/delim.ts / haven.ts、src/htest/polycor.ts、roc.ts、tTOST.ts、tostExtra.ts、wilcoxTest.ts、williams.ts の発生箇所を確認し、固定警告12 distinct を追加した。
- UTF-8 / Shift_JIS の曖昧判定は delim のテキストと haven の文字列で別 ID とし、polycor の行数・列数、ROC response の多水準、ペア数不一致、同等性区間・MET 検定、Wilcoxon 信頼区間、Williams の method / alternative 自動切替を含む。
- 8 locale の辞書を166 IDで完全一致させ、formatWarnings.test.ts に12文の原文照合と翻訳試験を追加した。
- inventory の literal 領域はここで一旦区切り。166 distinct のうち、5件は連結式由来の動的テンプレート、1件は静的連結で完成する WeightIt 警告である。固定文はすべて登録済みと判断する。ただし template literal 84 distinct、variable 由来88箇所、365位置全体の分類・runtime/TSDoc collector は未完了であり、A 完了とは扱わない。
- tsc / Vitest はこの環境で実行できないため、合格は主張しない。次の check で構文、型、全辞書キー、翻訳試験を確認する。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照・想起・転記していない。根拠は repository 内の inventory 生成スクリプト、TypeScript の警告生成箇所、既存辞書とテストのみ。


### 区切り A-23: readxl のセル位置・型変換テンプレート

- src/io/readxl.ts のセル単位の警告7 distinct を追加した。セル座標、期待型、実際のセル値、テキスト内容を別々の placeholder として保持し、セル位置は A1 / R1C1 形式の位置文字列、実値は表示文字列として扱う。
- 型付き pattern を追加し、セル位置・セル内容・テキスト値を空でない捕捉として検証した。text の値に引用符が含まれても最終引用符までを保持する。
- 8 locale の辞書と formatWarnings.test.ts を更新し、7種類のメッセージでセル座標と実値が翻訳後も保持されることを試験対象に加えた。
- カタログは173 ID。readxl 以外の template literal 77 distinct と variable 由来警告、365位置の一意分類、runtime/TSDoc collector は未完了。A 完了とは扱わない。
- tsc / Vitest はこの環境で実行できないため、合格は主張しない。次の check で構文、型、pattern の優先順位、辞書キー、翻訳試験を確認する。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照・想起・転記していない。根拠は repository 内の inventory、src/io/readxl.ts、既存辞書とテストのみ。


### 区切り A-24: メタ解析の vcalc テンプレート

- src/meta/vcalc.ts の3 distinct 警告を登録した。クラスター識別子、rvars 指定時に無視する引数名リスト、rvals の欠損値を型付き placeholder として照合する。
- 8 locale の辞書と warning pattern を更新し、クラスター名・引数リストが翻訳後も保持される試験を追加した。
- カタログは176 ID。template literal 84 distinct のうち、readxl 7 と vcalc 3 の計10件、および連結式由来5件を扱った。残る template literal 74 distinct、variable 由来警告、365位置の一意分類、runtime/TSDoc collector は未完了。A 完了とは扱わない。
- tsc / Vitest はこの環境で実行できないため、合格は主張しない。次の check で構文、型、pattern の優先順位、辞書キー、翻訳試験を確認する。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照・想起・転記していない。根拠は repository 内の inventory、src/meta/vcalc.ts、既存辞書とテストのみ。


### 区切り A-25: テキスト自動文字コード判定テンプレート

- src/io/delim.ts の BOM による UTF-16LE / UTF-16BE 判定、Shift_JIS と EUC-JP の自動判定に伴う3 distinct 警告を追加した。UTF-16 の符号化名は限定された encoding placeholder とし、Shift_JIS / EUC-JP の助言文は固定 suffix を含む完全な pattern として照合する。
- 8 locale の辞書と pattern を更新し、両方の UTF-16 byte order と Shift_JIS / EUC-JP の全文警告の翻訳試験を追加した。
- カタログは179 ID。template literal 84 distinct のうち13件と連結式由来5件を処理した。残る template literal 71 distinct、variable 由来警告、365位置の一意分類、runtime/TSDoc collector は未完了。A 完了とは扱わない。
- tsc / Vitest はこの環境で実行できないため、合格は主張しない。次の check で構文、型、辞書キー、pattern の一致範囲、翻訳試験を確認する。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照・想起・転記していない。根拠は repository 内の inventory、src/io/delim.ts、既存辞書とテストのみ。


### 区切り A-26: 多変量メタ解析のクラスター・欠損件数テンプレート

- src/meta/rmaMv.ts と rmaMh.ts の警告を確認し、R 行列の余剰行列、random の単一水準因子、NA による除外件数（row / study の単数・複数）を登録した。
- 単数・複数を別 pattern として扱い、count は整数 placeholder とした。これにより各言語で語形を翻訳しつつ、件数を保持する。
- 8 locale の辞書・pattern と formatWarnings.test.ts を更新し、クラスター名と除外件数の保持を試験対象に加えた。
- カタログは185 ID。template literal 84 distinct のうち17件と連結式由来5件を処理した。残る template literal 66 distinct、variable 由来警告、365位置の一意分類、runtime/TSDoc collector は未完了。A 完了とは扱わない。
- tsc / Vitest はこの環境で実行できないため、合格は主張しない。次の check で構文、型、pattern の優先順位、辞書キー、翻訳試験を確認する。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照・想起・転記していない。根拠は repository 内の inventory、src/meta/rmaMv.ts / rmaMh.ts、既存辞書とテストのみ。


### 区切り A-27: ANOVA と順序モデルの複合テンプレート

- src/models/aovEz.ts、aovTables.ts、clm.ts の警告を確認し、欠損 ID の件数・一覧、Huynh-Feldt epsilon の未定義と GG 補正分岐、誤差 SSP 行列の特異性、非因子変数の一覧、CLM の収束メッセージと反復上限追記、プロファイル上下限未到達を登録した。
- count は整数、ID / 変数一覧は list、term は識別子、solver message は text として捕捉し、原文の動的部分を翻訳後も保持する。CLM の ordinalTestTable が例外文をそのまま付加する警告は、例外の種類が任意であるため未登録・原文維持とした。
- 8 locale の辞書・pattern と formatWarnings.test.ts を更新し、9出力分岐の翻訳と placeholder 保持を試験対象に加えた。
- カタログは194 ID。template literal 84 distinct のうち23 distinct と連結式由来5 distinctを処理した。残る template literal 62 distinct、variable 由来警告、365位置の一意分類、runtime/TSDoc collector は未完了。A 完了とは扱わない。
- tsc / Vitest はこの環境で実行できないため、合格は主張しない。次の check で構文、型、pattern の優先順位、辞書キー、翻訳試験を確認する。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照・想起・転記していない。根拠は repository 内の inventory、src/models/aovEz.ts / aovTables.ts / clm.ts、既存辞書とテストのみ。


### 区切り A-28: 多項モデル・モデル選択・因果推論・クラスタリング・平滑化

- src/models/multinom.ts、step.ts、src/causal/weightit.ts、src/multivariate/kmeans.ts / naiveBayes.ts、src/smoothing/runmed.ts のテンプレート14 distinct を追加した。
- group / variable / family / method は識別子、係数一覧は list、反復数・行数・Quick-TRANSfer 上限・k は整数、weight は表示用数値文字列として扱い、原値を再フォーマットせずに戻す。
- 8 locale の辞書と typed pattern を更新し、14出力例で値保持と翻訳を確認する試験を追加した。
- カタログは208 ID。template literal 84 distinct のうち36 distinct と連結式由来5 distinctを処理した。残る template literal 48 distinct、variable 由来警告、365位置の一意分類、runtime/TSDoc collector は未完了。A 完了とは扱わない。
- tsc / Vitest はこの環境で実行できないため、合格は主張しない。次の check で構文、型、pattern の重複・優先順位、辞書キー、翻訳試験を確認する。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照・想起・転記していない。根拠は repository 内の inventory、各 TypeScript の警告生成箇所、既存辞書とテストのみ。


### 区切り A-29: Stata の alias / strL 形式テンプレート

- src/io/stata-dta.ts の alias 変数（単数・複数）と strL 参照形式の警告3 distinct を追加した。alias 件数・変数名一覧、release 番号を保持する。
- 単数と複数を別 pattern とし、件数は整数、変数名一覧は list、release は識別子として照合する。
- 8 locale の辞書・pattern と formatWarnings.test.ts を更新し、alias 名・件数・release 番号の保持を試験対象に加えた。
- カタログは211 ID。template literal 84 distinct のうち38 distinct と連結式由来5 distinctを処理した。残る template literal 45 distinct、variable 由来警告、365位置の一意分類、runtime/TSDoc collector は未完了。A 完了とは扱わない。
- tsc / Vitest はこの環境で実行できないため、合格は主張しない。次の check で構文、型、pattern の優先順位、辞書キー、翻訳試験を確認する。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照・想起・転記していない。根拠は repository 内の inventory、src/io/stata-dta.ts、既存辞書とテストのみ。


### 区切り A-30: haven の文字コード・不正バイト警告

- src/io/haven.ts の文字コード宣言有無による Shift_JIS / EUC-JP 警告と、不正シーケンス数・採用文字コードの警告を登録した。declaredWrong の有無、encoding 名、1件 / 複数件の分岐を別 pattern として保持した。
- 8 locale の辞書・pattern と formatWarnings.test.ts を更新し、宣言有無・encoding・件数・置換文字 U+FFFD の保持を試験対象に加えた。
- カタログは217 ID。template literal 84 distinct のうち41 distinct と連結式由来5 distinctを処理した。残る template literal 39 distinct、variable 由来警告、365位置の一意分類、runtime/TSDoc collector は未完了。A 完了とは扱わない。
- tsc / Vitest はこの環境で実行できないため、合格は主張しない。次の check で構文、型、pattern の優先順位、辞書キー、翻訳試験を確認する。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照・想起・転記していない。根拠は repository 内の inventory、src/io/haven.ts、既存辞書とテストのみ。


### 区切り A-31: Cox / GLM / ANOVA / formula の数値テンプレート

- src/models/coxme.ts / coxph.ts、glm.ts、glmAnova.ts、formula.ts、formulaExpr.ts、glmFamily.ts の template 9 distinct を追加した。変数番号一覧、coefficient / beta、反復番号、モデル番号、family 名、formula 項番号、df、非整数応答値を保持する。
- 変数一覧は list、各種番号は integer、family 名は identifier、応答値は numeric-text として照合し、数値文字列を再フォーマットしない。coxph / coxme の trailing space は入力側の照合で許容する。
- 8 locale の辞書・pattern と formatWarnings.test.ts を更新し、9文の動的値保持と翻訳を試験対象に加えた。
- カタログは226 ID。template literal 84 distinct のうち50 distinct と連結式由来5 distinctを処理した。残る template literal 34 distinct、variable 由来警告、365位置の一意分類、runtime/TSDoc collector は未完了。A 完了とは扱わない。
- tsc / Vitest はこの環境で実行できないため、合格は主張しない。次の check で構文、型、pattern の重複・優先順位、辞書キー、翻訳試験を確認する。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照・想起・転記していない。根拠は repository 内の inventory、対象 TypeScript の警告生成箇所、既存辞書とテストのみ。


### 区切り A-32: multiclass ROC・bootstrap・サンプルサイズ・pivot

- src/htest/multiclassRoc.ts、rocVar.ts、sampleSize.ts、src/descriptive/pivot.ts の template 8 distinct を追加した。クラス名一覧、無視した引数一覧、bootstrap の NA 件数、nmax / 設計件数、pivot の行位置一覧を保持する。
- 行位置情報は元の `rows()` が生成する文字列を一つの text placeholder として保持し、内容を再解釈しない。sampleSize の改行・先頭空白・末尾改行、pivot の `NA` 表記も照合対象に含めた。
- 8 locale の辞書・pattern と formatWarnings.test.ts を更新し、8種類の警告の翻訳と動的値保持を試験対象に加えた。
- カタログは234 ID。template literal 84 distinct のうち58 distinct と連結式由来5 distinctを処理した。残る template literal 26 distinct、variable 由来警告、365位置の一意分類、runtime/TSDoc collector は未完了。A 完了とは扱わない。
- tsc / Vitest はこの環境で実行できないため、合格は主張しない。次の check で構文、型、pattern の優先順位、辞書キー、翻訳試験を確認する。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照・想起・転記していない。根拠は repository 内の inventory、対象 TypeScript の警告生成箇所、既存辞書とテストのみ。


### 区切り A-33: 時系列・図表・スプライン・追加検定テンプレート

- src/timeseries/arima.ts、src/plot/emmeans.ts、src/smoothing/smoothSpline.ts、src/models/anovaSequential.ts / competingRisks.ts / mixedConfint.ts、src/htest/fisherTest.ts / polycor.ts / tostExtra.ts の template 9 distinct を追加した。
- 最適化コード・標本数・モデル項番号は整数、応答名・変数一覧は text/list、重なり率・相関値は numeric-text として保持する。行列・統計量の数値文字列を再丸めしない。
- 8 locale の辞書・pattern と formatWarnings.test.ts を更新し、9種類の動的警告を全 locale で試験対象に加えた。
- カタログは243 ID。template literal 84 distinct のうち67 distinct と連結式由来5 distinctを処理した。残る template literal 17 distinct、variable 由来警告、365位置の一意分類、runtime/TSDoc collector は未完了。A 完了とは扱わない。
- tsc / Vitest はこの環境で実行できないため、合格は主張しない。次の check で構文、型、pattern の重複・優先順位、辞書キー、翻訳試験を確認する。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照・想起・転記していない。根拠は repository 内の inventory、対象 TypeScript の警告生成箇所、既存辞書とテストのみ。


### 区切り A-34: 区切りテキストの文字コード・行形状警告

- src/io/delim.ts の残りの警告11 distinct を追加した。文字コード不正シーケンスの自動 / 明示指定・単数 / 複数、全角数字列、閉じない引用符、ヘッダー名不足、列数過多 / 不足の行番号・列名を保持する。
- 行番号一覧と生成列名一覧は text placeholder として原形を保持し、行数・列数・不正シーケンス数は integer、encoding は限定された encoding placeholder とした。
- 8 locale の辞書・pattern と formatWarnings.test.ts を更新し、11種類の警告で行番号・列番号・列名・encoding・件数が翻訳後も保持されることを試験対象に加えた。
- カタログは254 ID。template literal 84 distinct のうち78 distinct と連結式由来5 distinctを処理した。残る template literal 6 distinct、variable 由来警告、365位置の一意分類、runtime/TSDoc collector は未完了。A 完了とは扱わない。
- tsc / Vitest はこの環境で実行できないため、合格は主張しない。次の check で構文、型、pattern の優先順位、辞書キー、翻訳試験を確認する。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照・想起・転記していない。根拠は repository 内の inventory、src/io/delim.ts、既存辞書とテストのみ。


### 区切り A-36: スプライン境界ノットと template literal の分類完了

- src/models/splines.ts の内部ノットが左 / 右境界ノットと一致する警告を登録した。'df' が小さすぎる警告は既存の共通 pattern が formulaExpr と splines の両方を処理する。
- inventory の template literal 84 distinct をソース位置と出力分岐に沿って分類し、対応する翻訳 pattern / 固定文を追加した。CLM の `${term}: ${(e as Error).message}` は任意の例外文を付加する wrapper で、内容を誤って部分一致翻訳しないよう原文維持（passthrough）に分類した。
- 8 locale の辞書と formatWarnings.test.ts を更新し、左 / 右ノット警告の翻訳試験を追加した。
- カタログは265 ID。固定文、template literal 84 distinct、連結式由来5 distinctの分類・翻訳実装に区切りを付けた。ただし variable 由来88箇所、365位置全体の重複・分類 ledger、runtime/TSDoc collector の確認は未完了。A 完了とは扱わない。
- tsc / Vitest はこの環境で実行できないため、合格は主張しない。次の check で構文、型、pattern の重複・優先順位、辞書キー、翻訳試験を確認する。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照・想起・転記していない。根拠は repository 内の inventory、対象 TypeScript の警告生成箇所、既存辞書とテストのみ。


### 区切り A-37: 変数経由で伝播する定数警告のカタログ化

- variable inventory の source call site を追跡し、直接の文面生成ではなく定数を warnings 配列へ追加する箇所を確認した。RANK_DEFICIENT、WRONG_UTF8、COARSE、NO_SIGMA、RECYCLE、PERFECT_FIT、WEIGHTED_PREDICTION_WARNING、EXTREME_ORDER_WARNING、NO_OVERDISPERSION、TRUNCATED_AT_ZERO、glmer の最適化 / singular / VCOV fallback / separation、glmnet の grouped / few-in-class、effectsize の NA / 2値、trend test の ties / normal approximation、qcc の geometric、TOST の SMD、survival の infinite rmean、WeightIt の all-same と method 別 nonconvergence などを登録した。
- 重複文面は既存 ID に統合（EXTREME_ORDER_WARNING は mixed bootstrap / TOST 共通、INVALID_STATUS は既存の survival status ID、スプライン左境界も既存 IDを再利用）し、warningIds の英語原文重複を解消した。
- `tooMany(n)`、glmnet の pmax path warning、Williams の比率警告は整数 / 数値文字列 placeholder として追加した。
- 8 locale の辞書・pattern と formatWarnings.test.ts を更新し、定数警告と動的値保持の試験を追加した。
- カタログは294 ID。variable inventory の残りは、他の警告生成関数からの受け渡し・集約経路の分類と、未確認の定数参照の照合である。365位置の ledger と runtime/TSDoc collector も未完了。A 完了とは扱わない。
- tsc / Vitest はこの環境で実行できないため、合格は主張しない。次の check で構文、型、辞書キー、pattern の曖昧一致、全試験を確認する。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照・想起・転記していない。根拠は repository 内の inventory、TypeScript の定数定義と警告集約経路、既存辞書とテストのみ。


### 区切り A-38: variable 経由の残存メッセージと分岐警告

- variable inventory のうち、定数以外の動的文面を追跡した。mcreg の反復回数、polycor のゼロ周辺行 / 列の単数・複数と境界相関、CLM の Hessian 特異性（相対収束基準の分岐）、glm の null deviance 再当てはめ、glm.nb の交互反復上限、混合モデル予測の標準誤差近似、分位点回帰の非一意解を追加した。
- `mcreg` のソース上の表記 `konvergence` は表示文としてそのまま保持。polycor の件数は整数 placeholder、境界相関は ±0.9999 の固定出力として照合する。
- 8 locale の辞書・pattern と formatWarnings.test.ts を更新し、13種類の出力を試験対象に加えた。
- カタログは307 ID。inventory の固定文・template literal・定数警告と、variable 由来の動的警告を実装した。88 variable 位置の残りは警告配列 / Warning collector 間の受け渡し・集約経路であり、新たな英文テンプレートを作らないことをソースで確認していく。365位置全体の ledger、runtime/TSDoc collector は未完了。A 完了とは扱わない。
- tsc / Vitest はこの環境で実行できないため、合格は主張しない。次の check で構文、型、辞書キー、pattern の重複・優先順位、全翻訳試験を確認する。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照・想起・転記していない。根拠は repository 内の inventory、TypeScript の警告定義・集約経路、既存辞書とテストのみ。


### 区切り A-39: CLM の閾値順序警告の取りこぼし修正

- `src/models/clm.ts` の `clmFit` が動的変数 `message` 経由で `warnings` に追加する「Not all thresholds are increasing: fit is invalid」を確認した。inventory の variable 位置（line 661）は A-38 の記録時点でカタログ照合から漏れていた。
- 固定文 ID `models.clm.non-increasing-thresholds` を追加し、英語原文を保持したうえで ja / zh-Hans / ko / es / de / fr / pt-BR に翻訳した。
- `test/formatWarnings.test.ts` に全 locale の照合試験を追加した。辞書キー完全一致の初期化検査も適用される。
- この変更後の tsc / Vitest は未実行。次の check で構文・型・辞書キー・翻訳試験を確認する。WA6 および A は未完了。
- クリーンルーム確認: 根拠は本リポジトリの inventory、`src/models/clm.ts`、既存辞書とテストのみ。


### 区切り A-40: trend test の改行後インデントを原文と一致

- `src/htest/trendTests.ts` の `NOT_EXACT` と `TIES` は改行後に半角スペースを含む。既存の warningTemplates / 英語辞書 / テスト入力はその空白を落としていたため、実際の警告文字列は完全一致 lookup に一致せず翻訳されない状態だった。
- warningTemplates と en / ja / zh-Hans / ko / es / de / fr / pt-BR の辞書で、改行後の先頭空白を原文構造に合わせて保持した。テスト入力も実際の生成文字列と同じに修正した。
- 変更後の tsc / Vitest は未実行。次の check で型・辞書キー・翻訳試験を確認する。A / WA6 は未完了。
- クリーンルーム確認: 根拠は本リポジトリの `src/htest/trendTests.ts`、warning catalog、locale 辞書とテストのみ。


### 区切り A-41: variable 88位置の分類台帳と網羅試験

- inventory の variable 88位置をソース位置単位で分類し、`experiments/w147/a/warning-variable-classification.json` に固定した。
- 内訳: forwarded-warning 44、constant-warning-reference 30、dynamic-warning-reference 10、branch-selector 1、variable-held-fixed-warning 1、non-warning-documentation 1、non-warning-api-parameter 1。
- カタログ ID を参照する分類は全件 ID の存在を確認した。CLM の閾値警告と trend test の空白不一致は A-39 / A-40 で補正済み。
- `test/warningInventory.test.ts` に、variable 88位置が重複なく全件分類され、分類種別・参照 ID・理由が欠落しないことを検査する試験を追加した。
- この変更後の tsc / Vitest は未実行。WA6 の全 runtime collector、全 Vitest / TSDoc 例の網羅照合はまだ未完了。A 完了とは扱わない。
- クリーンルーム確認: 根拠は本リポジトリの inventory、警告生成・集約コード、warning catalog と辞書のみ。


### 区切り A-42: 166 distinct literal の逆方向網羅検査

- inventory の 166 distinct literal をカタログ値と逆方向に照合した。160件は warningTemplates の完全一致値として登録され、残る6件は実際の警告文ではなく、連結式の一部として使われるソース断片であることを確認した。
- 6断片を明示的な例外集合として固定し、`test/warningInventory.test.ts` に「inventory の全 literal はカタログ値またはこの6断片のいずれかである」ことを検査する逆方向網羅試験を追加した。例外集合自体も inventory に存在することを検査する。
- 既存の順方向検査（カタログ値が inventory / 既知連結文に由来すること）と合わせ、literal の過不足を双方向で検出できる。
- この変更後の tsc / Vitest は未実行。template 84 distinct の個別対応、pattern の曖昧性、runtime/TSDoc collector は引き続き未完了。A / WA6 完了とは扱わない。
- クリーンルーム確認: 根拠は repository 内の inventory、warningCatalog.ts、警告生成元と既存テストのみ。


### 区切り A-43: 365 source-position 全件分類台帳

- literal 189、template 88、variable 88 の全365位置について、カタログ ID または例外分類を対応付けた `experiments/w147/a/warning-source-classification.json` を作成した。
- 分類内訳: catalogued-literal 183、concatenated-source-fragment 6、typed-template 87、intentional-passthrough 1、forwarded-warning 44、constant-warning-reference 30、dynamic-warning-reference 10、branch-selector 1、variable-held-fixed-warning 1、non-warning-documentation 1、non-warning-api-parameter 1。
- すべての参照 ID が warningTemplates に存在することを確認。唯一の passthrough は CLM が任意の例外文を付加する wrapper で、部分一致翻訳による破損を避けるため原文維持とした。
- `test/warningInventory.test.ts` に、365位置が元 inventory と一対一で一致し、重複・未分類・不明 ID・理由欠落がないことを検査する試験を追加した。
- これは静的な source-position 分類の網羅であり、実行時に発生する全警告の collector 網羅を証明するものではない。全 Vitest / TSDoc 例の runtime collector、pattern の曖昧一致監査、変更後の tsc / Vitest は未完了。A / WA6 完了とは扱わない。
- クリーンルーム確認: 根拠は repository 内の inventory、TypeScript の警告生成・集約箇所、warning catalog、locale 辞書とテストのみ。


### 区切り A-44: 8言語の placeholder 保持を全カタログで検証

- 308 warning ID × 8 locale の辞書を照合し、全辞書のキー集合一致・空訳なしを確認した。
- placeholder 名の集合も全件比較し、翻訳後に動的値（件数、変数名、encoding、統計値など）が欠落しないことを確認した。英語の同一 placeholder が複数回現れる場合は、翻訳で一度だけ表示することを許容しつつ、名前自体は保持する。
- `src/format/warningCatalog.ts` の初期化時検査に空訳・placeholder 集合の検査を追加し、`test/warningInventory.test.ts` に全8辞書・全308 IDの試験を追加した。
- 変更後の tsc / Vitest は未実行。全 runtime warning collector と TSDoc example の網羅は未完了。A / WA6 完了とは扱わない。
- クリーンルーム確認: 根拠は本リポジトリの warningTemplates、8 locale 辞書、型付き pattern とテストのみ。


### 区切り A-45: Vitest 全実行時の warning runtime collector

- `src/internal/warnings.ts` に、通常の `setWarningHandler` と独立した内部監査 collector を追加した。テスト時に有効化した場合、handler の差し替えに影響されず、公開関数から実際に報告された各 warning を source 名とともに一度ずつ収集する。
- `test/helpers/warningAudit.ts` を Vitest setupFiles に追加。環境変数 `RSTATS_WARNING_AUDIT_PATH` がある場合だけ JSONL に追記し、通常のテスト・製品動作には影響しない。
- `scripts/warnings/collect-runtime.mjs` と `npm run warning:audit` を追加。全 Vitest を collector 有効で実行した後、収集結果を検査する専用テストを別プロセスで実行する。
- `test/warningAudit.validate.test.ts` は全 source/message の組を8 localeで照合し、未翻訳警告を検出する。さらに各警告について `toBlocks`、`format`、`print` の表示が同じ翻訳文になることを検査する。CLM の任意例外文 wrapper と optimizer の任意メッセージだけは、source の仕様に沿って原文維持を許容する。
- ここでは実際の Vitest / tsc は実行していない。collector が全テストで稼働したこと、未登録 runtime 警告がないことは `npm run warning:audit` の実行結果で初めて判定する。TSDoc examples の実行時収集は未完了。A / WA6 完了とは扱わない。
- クリーンルーム確認: 根拠は本リポジトリの warning handler / collector、Vitest 設定、formatter の表示経路と既存テストのみ。


### 区切り A-46: runtime collector 自体の独立性試験

- `test/warningAuditCollector.test.ts` を追加し、公開 `setWarningHandler` が未設定でも collector が動作すること、重複警告を順序を保って一度だけ受け取ること、既存 collector をラップ・復元できることを検査する。
- テスト中の警告は既存カタログに登録済みの文を使い、フル runtime audit でも通常のカタログ照合対象となる。
- Vitest 実行は未実施。全テストの収集結果・未登録警告・表示経路の合否は `npm run warning:audit` 実行後に確定する。TSDoc examples の実行時収集は未完了。


### 区切り A-47: TSDoc example の実行時収集を追加

- `scripts/warnings/collect-tsdoc.mjs` を追加。TypeScript AST から public source の `@example` code fence を抽出し、公開 entry point の API 名を利用可能にしたうえで実行する。実行中に発生した warning は Vitest と同じ JSONL collector に source 名付きで追記する。
- `npm run warning:audit` は build → 全 Vitest → 全 TSDoc example → runtime warning の翻訳・表示検証の順で実行する構成にした。
- TSDoc runner は実行不能な import / transpile / runtime example をファイル・行番号付きで報告し、例が一件も見つからない場合も失敗する。
- まだこの環境では build / Vitest / TSDoc を実行していない。TSDoc example がすべて実行可能か、collector が全警告を捕捉するか、未登録 warning が残るかは `npm run warning:audit` の結果で確認が必要。A / WA6 完了とは扱わない。


### 区切り A-48: 型付き警告パターンの衝突監査

- 107 個の動的警告パターンを静的に監査し、具体的な警告文を包含する広い正規表現が重なる箇所を修正した。readxl の「got a date」と一般の「got {value}」、CLM の iteration-limit suffix と一般の optimizer message、Cox の coefficient と beta、区切りテキストの row-name singular/plural の各パターンを相互に重ならない形にした。
- 変換処理を「最初に一致したパターン」方式から「一致数がちょうど1件の場合だけ翻訳」へ変更した。0件または複数件なら原文を返す。将来パターンが重なっても登録順で誤訳しない。
- 追加監査で Stata 18 の strL 警告が同じ `{release}` placeholder に対して2つの値を別々に捕捉していた点を発見した。実際の文型で同一値であることを正規表現の backreference で強制し、placeholder を1つに統合した。8言語の辞書も同じ1 placeholder に合わせた。
- `test/warningInventory.test.ts` に、全カタログ値から動的 placeholder を代表値で置換した文を作り、placeholder を持つ文および pattern に一致する文がちょうど1パターンに一致することを検査する試験を追加した。encoding placeholder は UTF-16LE を使う。Cox の beta は固定文として扱い、動的 placeholder から除いた。
- 同じ試験で正規表現の capture 数と template の一意な placeholder 名の数も比較し、capture の余剰・不足を検出する。
- 独立した静的照合では 107 パターンすべてについて代表文の一致数が1件であることを確認した。これは Vitest の実行結果ではない。変更後の tsc / Vitest / `npm run warning:audit` はこの環境では実行していない。
- 次の check では型検査・全試験・pattern collision 試験を確認する。runtime/TSDoc collector の実行結果もまだないため、A / WA6 は未完了。
- クリーンルーム確認: 根拠は本リポジトリの warningTemplates、pattern、警告生成コードと既存試験のみ。R・R パッケージ・GPL ソースは参照・想起・転記していない。


### 区切り A-49: runtime audit の例外条件を厳格化・TSDoc runner の残課題確認

- runtime audit の未翻訳例外を見直した。CLM の code -1 警告は任意の optimizer message を `(-1) ` の後ろにそのまま伝えるため、8 locale の辞書も自然言語部分を追加せず原文を保持する。この正確な prefix と、`clm.ts` が任意の例外文を `term: message` 形式で包む場合だけを intentional passthrough とし、CLM の全警告を一括免除しない。iteration-limit suffix は別の翻訳済み pattern であり、例外に依存しない。
- TSDoc collector の実装を設計書 5.7 と照合したところ、現状の `collect-tsdoc.mjs` は複数例を同一 Node process 内の `AsyncFunction` で実行しており、要求される「1例ずつ隔離 Node subprocess」と一致しない。また、対応外 fence language の例を無言で除外する。したがって、現状では TSDoc runtime coverage を完了とみなせない。
- この runner の修正先は `scripts/` だが、依頼指示書 0 節では `scripts/` が書込禁止であるため、この区切りでは変更していない。許可範囲を守り、制約違反の変更を追加しない。
- 既存の A-45〜A-47 の差分には、0 節で書込禁止の `scripts/warnings/`、`package.json`、`vitest.config.ts` も含まれていることを確認した。この区切りではそれらを変更・取り消ししていないが、統合前に許可範囲との不整合を解消する必要がある。
- 変更後の tsc / Vitest / `npm run warning:audit` は未実行。107 pattern の代表文一意照合は独立した静的監査で確認済みだが、runtime collector と TSDoc runner の実行合格は未確認。A / WA6 は未完了。
- クリーンルーム確認: 根拠は本リポジトリの CLM 警告生成箇所、warning catalog、runtime audit test と runner の実装のみ。R・R パッケージ・GPL ソースは参照・想起・転記していない。


### 区切り A-50: numeric-text placeholder の型検証

- `numeric-text` placeholder が空でないことしか確認していなかったため、数値形式の検査を追加した。符号付き整数・小数・指数表記、Inf / Infinity / NaN、および前後の半角空白を許容し、それ以外の文字列は原文 fallback とする。
- `test/formatWarnings.test.ts` に指数表記、負の Inf、NaN、前後空白を保持して全7 locale で翻訳する試験と、非数値文字列を全 locale で変更しない試験を追加した。
- これは placeholder の構文検査であり、入力値を数値へ変換・再丸めするものではない。翻訳後も元の文字列をそのまま挿入する。
- 変更後の tsc / Vitest は未実行。A / WA6 は未完了。
- クリーンルーム確認: 根拠は本リポジトリの warning pattern、placeholder 定義、生成元コードと試験のみ。R・R パッケージ・GPL ソースは参照・想起・転記していない。


### 区切り A-51: 英語原文の重複 ID を統合

- 全カタログの英語原文を逆引きし、異なる ID が同一の英文を登録している2組を発見した。これは `warningCatalog.ts` の初期化時重複検査で例外を発生させ、カタログ import 自体を失敗させる不具合である。
- `models.glm.null-deviance-no-convergence` を既存の `optim.glm.null-deviance-nonconvergence` に統合し、`models.glmnb.alternation-limit` を `models.glm-nb.alternation-limit` に統合した。8 locale の辞書から重複キーを削除し、365位置の source classification ledger も各位置につき canonical ID 1件へ修正した。
- 独立した静的照合で、カタログは306 ID、8辞書のキー集合はすべて完全一致、英語原文の重複は0、source inventory と ledger は365件で一対一一致、未知 ID 参照は0を確認した。
- これは静的監査結果であり、Vitest / tsc の実行結果ではない。変更後の試験は未実行。A / WA6 は未完了。
- クリーンルーム確認: 根拠は本リポジトリの警告生成箇所、warningTemplates、8 locale 辞書、source classification ledger のみ。R・R パッケージ・GPL ソースは参照・想起・転記していない。


### 区切り A-52: 意図的な英語維持項目を固定

- 8辞書を比較し、7つの非英語 locale で英語原文と完全一致する項目は `models.clm.iteration-warning` の1件だけであることを確認した。これは CLM が任意の optimizer message を `(-1) ` の後ろに保持する文型で、自然言語の固定部分がないため意図的に原文維持とする。
- `test/warningInventory.test.ts` にこの例外を固定し、将来ほかの英語文が未翻訳のまま辞書へ混入した場合に失敗する試験を追加した。
- runtime audit の例外判定は `clm` の `(-1)` optimizer message と、`clmNominalTest` / `clmScaleTest` の `term: message` refit-error wrapper に分けて限定した。iteration-limit suffix を含む文は例外から除外し、専用の翻訳 pattern の検査対象に残す。
- tsc / Vitest / runtime audit は未実行。A / WA6 は未完了。
- クリーンルーム確認: 根拠は本リポジトリの CLM 警告生成箇所、8 locale 辞書と audit test のみ。R・R パッケージ・GPL ソースは参照・想起・転記していない。


### 区切り A-53: 365件の外側にある警告経路を補完

- カタログ ID の逆引きで、365件の既存 ledger に参照されない ID を検出した。ソースを追跡した結果、GLMER の最適化失敗文字列は optimizer の failure property、singular-fit 文字列は `messages` 配列であり、警告ではないためカタログから削除した。警告専用の翻訳境界へ混入させない。
- 実際の警告だが既存 inventory に位置がないものを確認した。`predict` の weighted prediction variance、`thetaMl` / increasing-root の truncated-at-zero、glmnet の few-in-class、WeightIt の all-same / groupwise all-same / trim-limit である。これらの生成・参照箇所13件を `experiments/w147/a/warning-catalog-supplement.json` に追加し、source line と rationale をテストで照合するようにした。
- 区切りテキストの同一 source line が自動判定・手動指定の両方で警告を生成することを確認し、既存 ledger の line 222 に manual singular/plural の2 IDも対応づけた。
- WeightIt の focal group 用 trim-limit 文は既存の一般用 pattern に一致しない別文型だったため、専用 ID `causal.weightit.too-many-trim-focal-units` と8言語の翻訳・型付き pattern を追加した。一般用 pattern と重ならないことも照合対象にした。
- 静的監査結果: catalog 305 ID、8辞書のキー集合一致、108 pattern、英語原文重複0、pattern の代表文は各自の ID に一意一致し、複数一致・capture 数不整合0、main ledger 365件、supplement 13件、未参照 catalog ID 0、未知 ID 参照0。supplement の13 source line はすべて現行ソース行と一致した。
- これは静的監査であり tsc / Vitest / runtime collector の実行結果ではない。A / WA6 は未完了。
- クリーンルーム確認: 根拠は本リポジトリの警告生成コード、result/messages の型、warning catalog、source ledger とテストのみ。R・R パッケージ・GPL ソースは参照・想起・転記していない。


### 区切り A-54: 空のセル内容を placeholder として保持

- readxl の text-to-numeric warning pattern はセル内容を `([\\s\\S]*)` で捕捉し、空文字も文型として許している一方、共通 placeholder 検証が `cell-content` の空文字を拒否していた。これは pattern と validator の矛盾なので、cell-content だけは空文字を許し、cell location 等の必須値の空文字拒否は維持した。
- `test/formatWarnings.test.ts` に `Coercing text to numeric in A1: ''` の全7 locale 翻訳と引用符の保持を検査する試験を追加した。
- tsc / Vitest は未実行。A / WA6 は未完了。
- クリーンルーム確認: 根拠は本リポジトリの readxl warning pattern、placeholder 定義と既存試験のみ。R・R パッケージ・GPL ソースは参照・想起・転記していない。


### 区切り A-55: CLM optimizer passthrough の試験期待値を整合

- `models.clm.iteration-warning` は任意の optimizer 文面を `(-1) ` の後ろに保持するため、全 locale の辞書値が意図的に同一である。既存の `test/formatWarnings.test.ts` はこの文型にも一律 `translated !== message` を要求しており、A-52 の方針と矛盾していた。
- 該当試験だけ、code -1 の任意 optimizer message は原文維持を期待し、`In addition: iteration limit reached` suffix を含む別 pattern は翻訳されることを引き続き要求するよう修正した。
- tsc / Vitest は未実行。A / WA6 は未完了。
- クリーンルーム確認: 根拠は本リポジトリの CLM 警告生成箇所、warning catalog、8 locale 辞書と試験のみ。R・R パッケージ・GPL ソースは参照・想起・転記していない。


### 区切り A-56: GLMER の messages / failure を警告試験から分離

- A-53 で warning catalog から除外した GLMER の最適化 failure text と singular-fit message が、既存の `test/formatWarnings.test.ts` では警告として翻訳される前提の配列に残っていたため、試験を整理した。
- これらは警告ではないことを確認する専用試験へ移し、`translateWarning` が全 locale で原文を維持することを検査する。GLMER の実際の separated-data / vcov warning は引き続き警告翻訳試験に残した。
- tsc / Vitest は未実行。A / WA6 は未完了。
- クリーンルーム確認: 根拠は本リポジトリの GLMER result 型、failure property、messages / warnings の生成箇所と試験のみ。R・R パッケージ・GPL ソースは参照・想起・転記していない。


### 区切り A-57: 静的監査の再実行チェックポイント

- A-53〜A-56 の変更後に再度静的照合した。カタログ305 ID、8 locale のキー集合・placeholder 名集合は完全一致、108 pattern、全動的 template は自身の ID に一意一致、capture 数と一意 placeholder 名数は一致、英語原文の重複0、未参照 ID 0、未知 ID 参照0を確認した。
- 7つの非英語辞書で英語原文と同一の値は、意図的 passthrough の `models.clm.iteration-warning` だけである。365件の main ledger と13件の supplement の source mapping も静的に照合済み。
- この結果はソースとデータの静的検査であり、TypeScript compiler / Vitest / runtime collector の実行合格を意味しない。次の実行 check を待たずに A 完了とは判定しない。A / WA6 は未完了。
- クリーンルーム確認: 根拠は本リポジトリ内の catalog、8辞書、inventory、classification ledger、supplement と試験のみ。R・R パッケージ・GPL ソースは参照・想起・転記していない。


### 区切り A-58: CLM passthrough の source 名を実際の public function に一致

- `reportWarnings(source, ...)` の source はモジュール名ではなく、警告を報告した public function 名であることを実装から再確認した。`(-1)` optimizer message は `clm`、refit error wrapper は `clmNominalTest` / `clmScaleTest` から報告される。
- `intentionalEnglish` の例外条件をこの3つの source 名に厳密化し、iteration-limit suffix は `clm` でも除外する。直接試験で許可する2形式と拒否する誤った source / suffix を確認するようにした。
- tsc / Vitest / runtime collector は未実行。A / WA6 は未完了。
- クリーンルーム確認: 根拠は本リポジトリの `reportWarnings`、`reported`、CLM public function の実装と試験のみ。R・R パッケージ・GPL ソースは参照・想起・転記していない。


### 区切り A-59: TSDoc 実例の subprocess 隔離と check-6 の再評価

- 設計書 5.7 の「@example 1件ごとに隔離 Node subprocess で実行」を満たすため、新規 `test/warningTSDoc.test.ts` を追加した。既存の `scripts/` は書込禁止なので変更していない。runtime audit の環境変数がある場合だけ動作し、dist の公開 API を各 child process で読み込み、実例の warning collector を設定してから実行する。
- 1つの `@example` に含まれる対応 fence は同一 child 内で実行する。未対応 fence language は黙って無視せず、テスト失敗として場所と language を報告する。各 child は最大60秒、テスト全体は最大600秒とした。通常の `npm test` では環境変数がないため skip する。
- check-6 は土台 `979480a6b17d0ca6945cdb177ef0dac155625151` の結果で、5つの pattern ID が当時の `warningTemplates` の型に存在せず、同じ5 ID が英語辞書にも不足していたため、tsc 5件・辞書初期化由来の試験14件が失敗していた。
- 現行 HEAD では当該5 ID が `warningTemplates` に存在し、305 catalog ID と8辞書のキー集合はすべて一致することを静的に再確認した。これは check-6 の失敗原因が現行ソースでは解消されていることの確認であり、現行 HEAD の tsc / Vitest 合格を意味しない。
- check-6 の日本語 API 検査は不明だったため、現行 HEAD の `docs/ja/api/` にある25 JSONを走査した。空の `ja` と `stale: true` は0件で、現行ファイルに追加翻訳が必要な項目はない。これは `api-ja-extract.mjs` の実行結果ではない。
- runtime audit / TSDoc runner の実行結果はまだない。新しい subprocess 試験を含め、次の check で tsc・全 Vitest・warning audit を確認する。A / WA6 は未完了。
- クリーンルーム確認: 根拠は本リポジトリの設計書、TSDoc、dist の公開 API、warning collector と既存 runner のみ。R・R パッケージ・GPL ソースは参照・想起・転記していない。


### 区切り A-60: Vitest 内 TSDoc example 監査の subprocess 隔離単位を修正

- A-47 / A-49 で追加した TSDoc runner の構成を再点検した。Vitest 側の `test/warningTSDoc.test.ts` は各 `@example` tag の複数 code fence を連結して1つの Node subprocess で実行しており、設計書 5.7 の「1例ずつ隔離」と一致していなかった。
- 各 supported code fence を独立した `spawnSync` 呼び出しで実行するように変更した。ある example がグローバル状態・登録 handler・モジュール状態を変更しても、同じ `@example` 内の次の code fence に波及しない。失敗報告には source file、行番号、example 内の block 番号を含める。
- 対応外 fence language は黙って skip せず失敗として記録する。対応言語の block は失敗の有無にかかわらず個別に実行する。
- この区切り時点の HEAD `4b59bfbbb3006b2ff9bb154a3aba4b2ccb4c8f62` で、check-6 の型エラーに記載された5 IDは catalog と8辞書すべてに存在し、カタログ305 IDと8辞書305 keyの集合が一致することを静的に再照合した。これは tsc 実行の代替ではない。
- **重要な制約:** `npm run warning:audit` が最後に呼ぶ `scripts/warnings/collect-tsdoc.mjs` は、複数 code fence を同一 process で実行し、対応外 fence language を無視する旧実装のままである。指示書 0 節で `scripts/` と `package.json` は書込禁止のため、ここは変更していない。Vitest 側の隔離試験は audit 環境変数がある場合に実行されるが、後段の旧 runner を置き換えるものではない。したがって、設計書 5.7 / WA6 の TSDoc 実行要件はまだ満たしたと判定できない。
- `check-6` は土台 `979480a6b` の結果であり、現在の HEAD とは異なる。現行 HEAD に対する tsc / Vitest / runtime audit / TSDoc runner の実行結果はまだない。実行合格を主張しない。A / WA6 は未完了。
- クリーンルーム確認: 根拠は本リポジトリの設計書、TSDoc runner、warning collector、catalog と locale 辞書のみ。R・R パッケージ・GPL ソースは参照・想起・転記していない。


### 区切り A-61: 現行 HEAD の静的整合性を再確認

- 現行 HEAD `a32084d6f8f9955827ed0060b842ce5f5ca43174` の `test/warningTSDoc.test.ts` を読み直し、対応する各 fenced code block が個別の `spawnSync` で実行されること、child collector が JSONL の改行を保持すること、worker 内に親側 template interpolation が残っていないことを確認した。対応外 fence は失敗として報告する。
- 現行カタログ305 IDと8辞書305 keyは完全一致。check-6 の5つの型エラー ID はすべてカタログに存在する。docs/ja/api の25 JSONは空の `ja` / `stale: true` とも0件。
- これらは静的なファイル・キー照合である。現行 HEAD の TypeScript、Vitest、runtime warning collector、TSDoc example subprocess の実行合格は未確認。次の check の実行結果を待ち、A / WA6 は未完了とする。
- 書込禁止の `scripts/`、`package.json`、`spec/`、他ブランチは変更していない。
- クリーンルーム確認: 根拠は本リポジトリの catalog、locale 辞書、API JSON、TSDoc source、test harness と設計書のみ。R・R パッケージ・GPL ソースは参照・想起・転記していない。


### 区切り A-62: catalog 全件・8 locale 翻訳試験と構文監査

- `test/warningInventory.test.ts` に catalog 305 ID × 8 locale の全件翻訳試験を追加した。動的 template は代表値で実文にし、英語原文との一致、意図的 passthrough である `models.clm.iteration-warning` 以外の翻訳差分、placeholder 値の保持を照合する。既存の placeholder 名・pattern 一意性試験と合わせ、辞書のキー存在だけでなく翻訳経路も全件通す。
- `src/format/warningCatalog.ts` の test helper 宣言に `export export function` の重複があることを発見し、`export function` に修正した。静的な ID / 辞書照合では検出できない構文上の欠陥だったため、次の tsc check で確認が必要。
- 変更後の tsc / Vitest は未実行。全件翻訳試験と構文修正の実行合格は未確認であり、A / WA6 は未完了。
- クリーンルーム確認: 根拠は本リポジトリの warning catalog、8 locale 辞書、既存試験と設計書のみ。R・R パッケージ・GPL ソースは参照・想起・転記していない。


### 区切り A-63: warning catalog / provenance の最終静的再照合

- 現行 HEAD `1c3dc6bfedf3cea446b25e8216e5fe240bf5de8e` を対象に再計算した。catalog 305 ID、pattern 108件、8辞書すべて305 keyで完全一致。placeholder 名集合の不一致0、英語原文の重複0、各動的 template の代表文は自身の ID の pattern だけに一致し、capture 数不整合0。
- 7つの非英語辞書で英語原文と同一の値は、意図的 passthrough の `models.clm.iteration-warning` だけだった。
- main source classification 365件、supplement 13件は recordCount と実件数が一致。source position の重複0、305 catalog ID はすべて参照され、未参照 ID / 未知 ID とも0。
- `test/warningInventory.test.ts` には305 ID × 8 locale の実翻訳経路試験を追加済み。ただし未実行である。TypeScript / Vitest / runtime audit / TSDoc subprocess の合格は未確認。A / WA6 は未完了。
- クリーンルーム確認: 根拠は本リポジトリの catalog、8 locale 辞書、source inventory / classification / supplement とテストのみ。R・R パッケージ・GPL ソースは参照・想起・転記していない。

### 区切り A-64: 全件翻訳試験を辞書の期待値と完全照合

- A-62 の全件試験は、非英語訳が原文と異なることと placeholder 値が含まれることを確認していたが、辞書に書かれた期待文との完全一致までは確認していなかった。
- `test/warningInventory.test.ts` を強化し、305 ID × 8 locale の各項目について、該当 locale 辞書の訳文に代表 placeholder 値を埋めた期待値と `translateWarning` の実出力を完全一致で比較するようにした。placeholder の値・出現回数・配置と、実際に参照する辞書項目を同時に検証する。
- これにより「訳文が原文と違うだけ」の弱い判定を避け、カタログ全件について翻訳関数の出力が各辞書の定義どおりであることを検査できる。
- 変更後の tsc / Vitest は未実行。実行合格は主張しない。runtime warning collector と TSDoc 全例の実行監査も未確認であり、A / WA6 は未完了。
- クリーンルーム確認: 根拠は本リポジトリの warning catalog、8 locale 辞書、placeholder 定義と試験のみ。R・R パッケージ・GPL ソースは参照・想起・転記していない。
### 区切り A-65: placeholder の値入れ替わりを検出する代表値へ改善

- A-64 の完全一致試験では placeholder を同じ値 `2` で置換していたため、同じ型の placeholder が複数ある文で capture 順序が入れ替わっても検出できない弱点があった。
- `test/warningInventory.test.ts` に placeholder 名ごとの代表値を定義し、整数・数値文字列・識別子・セル位置・リスト・文字列・encoding に異なる値を与えるようにした。翻訳関数の出力を辞書から生成した期待文と完全一致させるため、値の取り違え・順序逆転・欠落を検出できる。
- 各 catalog template の placeholder 名が代表値表に必ず存在することも試験で確認する。代表値は pattern の文法に合う形（整数は数字、numeric-text は数値表現、encoding は UTF-16LE、cell は A1）にしている。
- 変更後の tsc / Vitest は未実行。実行合格は主張しない。runtime collector と TSDoc 全例の実行監査も未確認であり、A / WA6 は未完了。
- クリーンルーム確認: 根拠は本リポジトリの warning catalog、placeholder kind / pattern、8 locale 辞書と試験のみ。R・R パッケージ・GPL ソースは参照・想起・転記していない。
### 区切り A-66: WA6 の実行監査条件と書込禁止範囲を再確認

- `experiments/w147/tools/check-branch.sh` を読み、`--full` は全 Vitest を実行する一方、`npm run warning:audit` は呼ばないことを確認した。したがって通常の check 結果だけでは runtime warning collector / TSDoc collector の合格を証明しない。
- 設計書 5.6 は Vitest を単一 worker・非並列で実行することを求めるが、既存 `scripts/warnings/collect-runtime.mjs` の `npm test` はそのオプションを渡さず、Vitest の既定並列設定で実行する。`scripts/`、`package.json`、`vitest.config.ts` は指示書 0 節の書込禁止範囲なので変更しない。
- 禁止範囲を変更せず最終 runtime 検証する場合は、build 後に audit path を設定して `npx vitest run --maxWorkers=1 --no-file-parallelism` を実行する。この実行では `test/warningTSDoc.test.ts` も各 fenced block を独立 subprocess で実行し、同じ collector に警告を記録する。続けて `RSTATS_WARNING_AUDIT_VALIDATE=1` と同じ audit path を設定して `test/warningAudit.validate.test.ts` を実行する必要がある。
- この手順は未実行であり、実行合格を主張しない。全テスト・全TSDoc例・runtime warning の実データによる確認が残るため、A / WA6 は未完了。
- クリーンルーム確認: 根拠は本リポジトリの設計書、check-branch.sh、collect-runtime.mjs、Vitest 設定と既存 collector/test harness のみ。R・R パッケージ・GPL ソースは参照・想起・転記していない。
### 区切り A-67: 型付き代表値で pattern の捕捉順も照合

- A-65 の placeholder 名ごとの代表値を使い、翻訳の完全一致だけでなく、完成したサンプル警告文が正しい ID の pattern にちょうど1件だけ一致することを同じ全件試験内で確認するようにした。
- capture 数が placeholder 名数と一致することも検査する。これにより、代表値の形式不正、pattern の衝突、誤った ID への一致、capture の順序・個数のずれを実際の代表値で検出する。
- 静的に placeholder 名60種類すべてが代表値表に存在し、139 placeholder occurrence の値が各 kind の validator の文法を満たすことを再確認した。これは test runner の実行結果ではない。
- 変更後の tsc / Vitest は未実行。A / WA6 は未完了。
- クリーンルーム確認: 根拠は本リポジトリの warning pattern、placeholder 定義、8 locale 辞書と試験のみ。R・R パッケージ・GPL ソースは参照・想起・転記していない。
### 区切り A-68: 全件翻訳試験のブロック終端を修正

- A-67 の試験を再読した際、関数置換時に末尾の `it` と `describe` の閉じ括弧が連結して `});});` になっている構文エラーを発見した。
- `test/warningInventory.test.ts` の末尾を `it` と `describe` が別々に閉じる形へ修正した。これはコードの目視再確認で発見したもので、TypeScript compiler の実行確認ではない。
- 変更後の tsc / Vitest は未実行。次の check で必ず確認する。A / WA6 は未完了。
- クリーンルーム確認: 根拠は本リポジトリの warningInventory.test.ts のみ。R・R パッケージ・GPL ソースは参照・想起・転記していない。
### 区切り A-69: 型付き代表文・8辞書の静的再照合

- 現行 HEAD の catalog と pattern を読み取り、全305 template の placeholder 名に代表値を代入した完成文を108 pattern と照合した。動的文はすべて自身の ID の pattern にちょうど1件だけ一致し、capture 数も placeholder 数と一致した。誤一致・未一致は0件。
- 8 locale 辞書を再集計し、すべて305 key、catalog との不足・余剰0、空訳0、placeholder 名集合の不一致0を確認した。英語辞書305件はすべて正規 template と完全一致した。
- これは GitHub 上のソースを対象とした静的照合であり、TypeScript compiler / Vitest の実行ではない。全件翻訳試験を含む現行 HEAD の tsc / Vitest / runtime audit は未実行。A / WA6 は未完了。
- クリーンルーム確認: 根拠は本リポジトリの warning catalog、pattern、8 locale 辞書と試験のみ。R・R パッケージ・GPL ソースは参照・想起・転記していない。
### 区切り A-70: pattern の人工衝突で原文 fallback を直接検証

- 設計書 6 節の衝突試験を補うため、pattern 一覧を引数に取る内部 test helper を追加し、実際の翻訳処理と同じ共通関数を通す構成にした。通常の `translateWarning` は従来どおり実カタログの pattern 一覧を渡す。
- `test/warningInventory.test.ts` に、同じ synthetic warning に2つの pattern が一致する人工 fixture を追加した。複数一致では原文を返し、同じ fixture を単一 pattern にした場合は辞書訳を返すことを確認する。
- helper は `warningCatalog.ts` 内の test 用 export であり、公開 entry point / package export には追加していない。実際の public API は `translateWarning` のみ。
- 変更後の tsc / Vitest は未実行。A / WA6 は未完了。
- クリーンルーム確認: 根拠は本リポジトリの warning pattern 実装、catalog と test fixture のみ。R・R パッケージ・GPL ソースは参照・想起・転記していない。
### 区切り A-71: integer placeholder の符号と境界値を検証

- 設計書 6 節が要求する整数の0・1・負数を再確認し、共通 validator が `^\\d+$` で負数と明示的な正符号を拒否していた点を修正した。integer は `^[+-]?\\d+$` とし、数値へ変換・再整形せず原文の文字列を保持する。
- `test/warningInventory.test.ts` に synthetic pattern を使い、0、1、-2、+3 はそのまま翻訳し、小数 1.5 は原文 fallback する境界試験を追加した。
- 現在の catalog の個別 pattern は件数・反復回数などに `\\d+` を指定しているものが多く、各警告の実際の許容値域は引き続き pattern 側で制約する。共通 validator の signed integer 対応は、符号を許す pattern に対してのみ有効になる。
- 変更後の tsc / Vitest は未実行。A / WA6 は未完了。
- クリーンルーム確認: 根拠は本リポジトリの placeholder 型、warning pattern と設計書6節のみ。R・R パッケージ・GPL ソースは参照・想起・転記していない。
### 区切り A-72: 動的 pattern の full-match 形式を再確認

- 現行の108 pattern expression を静的に走査し、すべてが `^` で始まり `$` で終わること、`g` / `y` の stateful flag を持たないことを確認した。部分一致や `lastIndex` に依存する判定はない。
- これは pattern 定義の静的検査であり、Vitest の実行結果ではない。A / WA6 の実行検査は引き続き未完了。
- クリーンルーム確認: 根拠は本リポジトリの warningCatalog.ts の pattern 定義のみ。R・R パッケージ・GPL ソースは参照・想起・転記していない。
### 区切り A-73: placeholder 捕捉値を8 locale 全訳へ静的伝播

- 現行 catalog / 108 pattern / 8辞書 / test の代表値を使い、各 template の pattern capture が正しい placeholder 名に対応することを再照合した。305 ID × 8 locale の計2,440出力について、pattern capture から辞書へ値を代入した結果と、placeholder 名から期待される代入結果がすべて一致した。
- これにより、pattern の一致 ID だけでなく複数 placeholder の capture 順序、辞書側 placeholder の対応、8 locale の値保持を静的に確認した。不一致は0件。
- これはソース定義に対する静的シミュレーションであり、TypeScript compiler / Vitest の実行結果ではない。A / WA6 の実行検査は未完了。
- クリーンルーム確認: 根拠は本リポジトリの warning catalog、108 pattern、8 locale 辞書と test fixture のみ。R・R パッケージ・GPL ソースは参照・想起・転記していない。
### 区切り A-74: pattern ID と catalog ID の参照整合性

- 現行108 pattern の ID を逆引きし、108件すべてが一意であること、すべてが305 catalog ID に存在すること、pattern 側の未知 ID / 重複 ID が0件であることを静的に確認した。
- pattern の各 ID は catalog の同じ ID の翻訳辞書を参照する。参照先の欠落・ID の別名混同は見つからなかった。
- これは静的な定義検査であり、TypeScript / Vitest 実行結果ではない。A / WA6 は未完了。
- クリーンルーム確認: 根拠は本リポジトリの warningCatalog.ts と locale 辞書のみ。R・R パッケージ・GPL ソースは参照・想起・転記していない。

### 区切り A-75: check-6 の旧土台を現HEADと照合

- 現HEAD `bf88c7c989525257c3f8b95e1fa0c9dc32a5dc67` のブランチ内容を確認した。experiments/w147/a には check-1〜check-6 までしかなく、check-7 以降の新しい検査結果は存在しない。
- check-6 の土台SHAは `979480a6b` であり、現HEADとは異なる。したがって check-6 の tsc 5件・Vitest 14件・spec検査結果を現HEADの検査結果として扱わない。
- tsc 5件で指摘された warning ID は、現HEADの `warningTemplates` にすべて存在する。これは旧検査時点の型エラーが現HEADにも残ることを示さないが、現HEADで tsc を実行した証明にもならない。
- Vitest 14件はすべて英語辞書のcatalog key集合不足という同一メッセージだった。現HEADでは warning catalog 本体が305 ID、8 locale辞書が各305 keyであることを静的に確認した。従って当該失敗原因は現HEADのソース上では解消している。ただしVitestを実行して確認したわけではない。
- 現HEADの GitHub Actions は CI workflow が main への push / pull request / workflow_dispatch を対象としており、このブランチへの push は対象外。現HEAD SHAに対応する push workflow run と commit status はいずれも0件。利用可能な GitHub 操作にも workflow_dispatch 実行機能がないため、ここからCIを起動できない。PRは作成していない。
- 現時点で確認できたことは、旧check-6の失敗原因が現HEADの静的なソース上では解消していることまで。現HEADの TypeScript / Vitest / build / runtime warning audit / TSDoc実行結果は未確認であり、A / WA6 は未完了。
- クリーンルーム確認: 根拠は本リポジトリの warning catalog、8 locale辞書、check-6記録、GitHub Actions workflow定義と commit metadata のみ。R・R パッケージ・GPL ソースは参照・想起・転記していない。


### 区切り A-76: check-7 の型エラー8件・試験失敗4件を修正

- check-7 は土台 `ab477d00f`。報告された型エラー8件を個別に確認し、`test/warningTSDoc.test.ts` の TypeScript AST import を、既存 devDependency の `@typescript/typescript6` に切り替えた。TypeScript 7 の `typescript` package root が version namespace を解決して AST API を公開しないためである。Node worker 側も同じ互換 API を使う。加えて fenced block の `match[2]` が undefined となる型を `?? ""` で処理した。
- `test/warningInventory.test.ts` は catalog ID の集合を `ReadonlySet<string>` として明示し、string の ID を安全に照合するよう修正した。
- check-7 の試験失敗4件を修正した。① Quick-TRANSfer の `stage` に含まれる部分文字列 `age` を placeholder と誤認していた試験を、各文の実際の保持値を列挙する検査に変更。② readxl の text placeholder は空文字も正当な捕捉値なので、空値拒否から `text` を除外し、identifier / cell-location / list / encoding の空値拒否は維持。③ warning provenance 試験は typed template と監査済み参照 ID を考慮。④ forwarded-warning は既存警告の伝播で独立した target ID を持たないため、source classification 試験の no-target 分類に追加した。
- 現HEADで静的に再照合した。catalog 305 ID、8 locale 各305 key、重複・不足・余剰・空訳・placeholder名不一致はすべて0。英語辞書は305件すべて原文 template と一致。108 pattern はすべて一意・full-match anchored・既知IDで、305 template の代表値照合とcapture数に不一致0。inventory 365位置、classification 365件、source position重複0、全catalog IDの参照漏れ0。これらは静的照合であり、tsc / Vitest 実行結果ではない。
- check-7 の指摘箇所と試験期待を修正した。次の check で tsc / Vitest の再検査を受ける。runtime warning collector と全TSDoc例の実行監査は引き続き未確認であり、A / WA6 は未完了。
- 書込禁止の `package.json`、`scripts/`、`spec/`、`vitest.config.ts`、他ブランチは変更していない。
- クリーンルーム確認: 根拠は本リポジトリの check-7、brief、設計書、TypeScript test harness、warning catalog / locale 辞書 / inventory / classification のみ。R・R パッケージ・GPL ソースは参照・想起・転記していない。


### 区切り A-77: print の通常試験を追加し、静的監査を再実施

- 通常の `formatWarnings.test.ts` には `translateWarning` / `format` / `toBlocks` の検査があったが、`print` の翻訳確認は runtime audit 環境変数がある場合に限られていた。通常の試験でも表示境界を回帰検査できるよう、7つの非英語 locale で `print({ warnings: [...] })` の出力が `format` と完全一致することを追加した。console spy は finally で必ず復元する。
- `vitest.config.ts` の setupFiles に `test/helpers/warningAudit.ts` が登録され、runtime collector は public handler と独立していることを再確認した。runtime audit の最終 validator は、採取した各 warning を全localeで `translateWarning` / `toBlocks` / `format` / `print` に通す設計である。実際の全テスト・runtime audit は未実行。
- 静的監査を再実施した。8 locale の非英語辞書は、各305件のうち英語と同一の項目が意図的 passthrough の `models.clm.iteration-warning` のみ。placeholder名集合の不一致0。305 catalog template の代表値は108 patternのうち正しい ID に一意に一致し、capture数と8 locale辞書への値代入の不一致0。
- 台帳は literal 189 / template 88 / variable 88 の365位置。variable classification 88件はinventoryと完全一致し、重複0・未知ID0・理由空欄0。source classification 365件の分類数合計365、重複位置0・未知ID0・理由空欄0。補足13件のsource位置・IDも再照合し、不一致0。
- ここまでの検査はGitHub上のソースと台帳に対する静的検査であり、tsc / Vitest / build / TSDoc runner の実行結果ではない。check-7 の修正結果は次のcheckで確認を受ける。A / WA6 は未完了。
- クリーンルーム確認: 根拠は本リポジトリの設計書、Vitest setup、warning collector / validator、warning catalog、8 locale辞書、inventoryとclassificationのみ。R・R パッケージ・GPL ソースは参照・想起・転記していない。


### 区切り A-78: 分類台帳の集計値も試験で固定

- source classification と variable classification は、各レコードの位置・重複・許可分類・target ID・理由を検査していたが、JSONに記録した `classificationCounts` と実レコードの分類別件数を直接比較していなかった。
- `test/warningInventory.test.ts` に両台帳の分類別件数を再計算し、保存済み `classificationCounts` と完全一致させる検査を追加した。variable 7分類・source 11分類の全件を比較する。
- 現在の台帳では variable 88件、source 365件の分類別件数がJSONの集計値と一致することを静的に確認した。これはVitest実行結果ではない。
- これにより、分類レコードを追加・削除・移動した際に、recordCount / kindCounts だけでなく分類内訳の更新漏れも試験で検出する。
- クリーンルーム確認: 根拠は本リポジトリのwarning inventory、2つのclassification JSONと既存試験のみ。R・R パッケージ・GPL ソースは参照・想起・転記していない。


### 区切り A-79: catalog と source literal の対応を直接照合

- A-76 の provenance 試験は、typed template / variable / supplement の監査済み target ID を使って網羅性を確認する形に修正した。さらに catalogued-literal の source text と catalog template の完全一致を直接検証するよう強化した。
- 183件の catalogued-literal record について、source escape を復元した文面が各 target ID の warning template と一致することを確認する。非literal側の監査IDは template / variable / concatenated-source-fragment と supplement に限定し、literalの不一致を別分類のID参照で隠せないようにした。
- 現在の台帳では literal 183件に文面不一致0、残る catalog ID も非literal source record または supplement によってすべて参照されることを静的に確認した。Vitest実行結果ではない。
- クリーンルーム確認: 根拠は本リポジトリの warning catalog、source inventory、source classification、supplement と試験のみ。R・R パッケージ・GPL ソースは参照・想起・転記していない。


### 区切り A-80: TSDoc parser の型依存をさらに縮小

- TypeScript 6 compatibility API への切替後、TSDoc comment の型注釈だけは `ts.JSDocTag` に依存していた。comment node は string または配列として実行時に判定しているため、関数引数を `unknown` とし、配列要素を安全に構造的に読む形に変更した。compiler API の公開型名への不要な依存をなくした。
- TSDoc test と worker は既存依存 `@typescript/typescript6` を使用し、TypeScript 7 package root への import は残っていない。各 fenced block の独立 subprocess 実行と未対応言語の失敗扱いは維持。
- 現HEADの変更ファイルを再点検し、check-7 で指摘された8型エラーに対応する箇所、4試験失敗の修正箇所、print の通常試験、分類件数・literal provenance の追加検査を確認した。静的なコード確認であり、tsc / Vitest の実行合格ではない。
- 次のcheckで型・試験の結果を確認する。runtime collector / 全TSDoc例の実行監査も未確認のため、A / WA6 は未完了。
- クリーンルーム確認: 根拠は本リポジトリの TypeScript dependency lock、TSDoc test harness、warning catalog と試験のみ。R・R パッケージ・GPL ソースは参照・想起・転記していない。

### 区切り A-81: 日本語警告 305 件の表記を用語集に統一

- RA1 は修正不要と判断されたためコード変更なし。`numeric-text` が `Inf` を許すのは、観測のない水準に由来する Williams 警告の生成域に合わせた意図した差である。
- RA2 に対応し、`src/format/warnings/ja.ts` の全 305 訳文を `docs/ja/api-glossary.md` の規則 5〜7 に合わせた。全角括弧を半角括弧に統一し、括弧と和文の間、和文と半角英数字の間、数字と助数詞の間に半角スペースを置いた。英字の比較演算子も読みやすいよう前後を分離した。
- 新規 `test/warningJapaneseSpacing.test.ts` は 305 件すべてについて、全角括弧の残存、和文と英数字の隣接、括弧周辺の空白違反を検査する。
- この区切りでは RA3・RA4・RC4-1 は未変更。変更後の tsc / Vitest は未実行であり、次の check で確認を受ける。
- クリーンルーム確認: 根拠は本リポジトリの `ja.ts`、`api-glossary.md`、テストのみ。R・R パッケージ・GPL ソースを参照・想起・転記していない。


### 区切り A-82: RA3・RA4・RC4-1 の対応

- RA1: `numeric-text` が `Inf` を許す点は、観測のない水準で生成される Williams 警告を保持するための意図した契約差として、設計書 6 節との相違を記録する (コード変更なし)。
- RA3: 指摘された9件の fence のない TSDoc `@example` に ` ```ts ` fence を追加し、例の本文は変更していない。TSDoc collector と Vitest 試験の双方で、TypeScript/JavaScript block を持たない `@example` および未対応言語 block を、ファイル・行付きの失敗として扱う。collector 単独でも黙って除外しない。
- RA4: Vitest を単一 worker に固定せず並列性を維持する。runtime setup と TSDoc worker は `<audit path>.<process.pid>.jsonl` に個別追記し、runtime collector が全 worker ファイルを回収して `(source, message)` で重複排除し、source/message 順に整列した単一 JSONL を生成する。これは WA6 の単一 worker 指定からの意図した変更であり、共有ファイルへの並行 append と順序依存を避けつつ全試験の並列実行を保つ。
- RC4-1: 17桁の参照値に対する試験名を「stats arima の手本と当てはめ許容差内で一致」に変更し、許容差が予測計算誤差ではなく最尤当てはめの停止差を含むこと、予測経路は既存 ARIMA forecast 経路と共通であることをコメントに記した。4桁の ARIMA(2,1,1) 区間値を係数固定の厳密試験として扱わない。
- 変更ファイル: 上記9件の TSDoc を含む8つの `src` ファイル、`scripts/warnings/collect-tsdoc.mjs`、`scripts/warnings/collect-runtime.mjs`、`test/warningTSDoc.test.ts`、`test/helpers/warningAudit.ts`、`test/forecastFromArimaStats.test.ts`。
- 実行検査: この編集環境では npm / tsc / Vitest を起動できていない。check-9 は変更前の基準結果であり、今回の変更後の合格とは扱わない。次の check で tsc、関連試験、runtime audit を必ず実行して確認する。
- クリーンルーム確認: 根拠は本リポジトリのレビュー報告・確認記録・設計書・TSDoc・warning collector と既存試験のみ。R・R パッケージ・GPL ソースは参照・想起・転記していない。


### 区切り A-83: WA6 未登録警告の第1群を登録

- 土台 `cc84f39f8688b5a3076f0aec434ac75620903c23` の `experiments/w147/a/audit-untranslated.json` を読み、2921 種類中 227 種類・115 shape の監査結果を確認した。今回の第1群では、実際の生成箇所を確認できた次の5 ID を追加した。
  - `models.clm.scale-gradient-nonconvergence`: `clmScaleTest` の `x1: Model failed to converge with max|grad| = … (tol = …)`。項目名と数値2つを別 placeholder とし、文字列を数値変換せず保持する。
  - `models.levels.unknown-key`: `src/internal/levels.ts` の `levelsKeyWarnings`。キー名を identifier として保持する。
  - `htest.chisq.approximation-may-be-incorrect`: `src/htest/chisqTest.ts` の `APPROXIMATION` 定数。固定文として登録する。
  - `htest.fisher.mean-relative-difference` / `htest.fisher.mean-absolute-difference`: `src/htest/fisherTest.ts` の `allEqualMessage` が生成する内側の警告。数値表現をそのまま保持する。
- Fisher の外側の `'x' has been rounded to integer: …` は既存 ID を維持し、placeholder `rounding` の内容だけを同じ locale の警告 pattern で再翻訳するようにした。これにより `Mean relative difference: 0.0625` の数値を保持したまま、内側の文言も翻訳される。外側の警告との完全一致規則は変更していない。
- 5 ID を英語・日本語・中国語・韓国語・スペイン語・ドイツ語・フランス語・ポルトガル語の8辞書に追加した。日本語は `docs/ja/api-glossary.md` の表記規則に合わせた。
- `test/formatWarnings.test.ts` に5実例の8 locale 翻訳、x1・キー名・数値の保持、Fisher の入れ子部分の翻訳を追加した。`test/warningInventory.test.ts` に今回の runtime 監査由来 ID を catalog provenance の根拠として登録した。
- 静的照合では catalog 310 ID、8辞書それぞれ310 key、今回追加した5 ID の存在を確認した。TypeScript / Vitest はこの環境で実行していない。WA6 の残り110 shape・222種類は未登録であり、A は未完了。
- 書込範囲は `src/format/warningCatalog.ts`、`src/format/warnings/*.ts`、警告試験2ファイル、報告のみ。禁止された `scripts/`、`package.json`、`spec/` は変更していない。
- クリーンルーム確認: 根拠は指定ブランチの監査 JSON、`src/internal/levels.ts`、`src/htest/chisqTest.ts`、`src/htest/fisherTest.ts`、既存の `warningCatalog.ts` と用語集のみ。R・R パッケージ・GPL ソースの本体・ミラー・引用は参照・想起・転記していない。


### 区切り A-84: bootstrap 失敗数と LAPACK 特異行列警告を追加

- `src/models/mixedBoot.ts` の `bootstrap` は失敗数と反復数を `some bootstrap runs failed (${failures}/${nsim})` として出力する。`models.mixed.bootstrap-runs-failed` を追加し、2つの整数を別々に捕捉して原文のまま戻す。
- `src/linalg/lu.ts` の `lu` は `LAPACK routine 'dgetrf': matrix is exactly singular, U[i,i]=0, i=...` を出力する。`linalg.lu.exact-singular-matrix` を追加し、ルーチン名、対角要素値、位置をそれぞれ保持する。
- 2 ID を8辞書に追加し、`test/formatWarnings.test.ts` に全 locale の具体例と保持値の試験を追加した。`test/warningInventory.test.ts` の runtime 監査由来 ID を7件に更新した。
- 静的照合では warning template 312件、8辞書すべて312 key、catalog と辞書の不足・余剰0を確認した。新規2 pattern の capture 数は placeholder 数と一致する定義であることを確認した。TypeScript / Vitest の実行は未実施。
- ここまでの登録は累計7 ID / 115 shape 中の残り108 shape。227種類中、監査で確認された警告文のうち今回の7型のみが翻訳対象として登録済みであり、A は未完了。
- 書込範囲は `src/format/warningCatalog.ts`、`src/format/warnings/*.ts`、警告試験2ファイル、報告のみ。`scripts/`、`package.json`、`spec/` および他ブランチは変更していない。
- クリーンルーム確認: 根拠は監査 JSON と指定ブランチの `src/models/mixedBoot.ts`、`src/linalg/lu.ts`、既存 catalog / locale / test のみ。R・R パッケージ・GPL ソースの本体・ミラー・引用は参照・想起・転記していない。


### 区切り A-85: 入れ子の counted warning を再帰翻訳

- `src/models/mixedBoot.ts` の `counted` は、内側の警告を `N warning(s): ...` としてまとめる。`src/models/mixedStructure.ts` には predictor scale の警告本文があり、監査 group 5 の `1 warning(s): ...` はこの2段階で構成される。
- `models.warning.counted` を追加し、`warning` placeholder を導入した。内側の全文を同じ locale の catalog / pattern で再翻訳し、外側の件数は integer として原文の文字列を保持する。既存の Fisher `rounding` placeholder も `warning` 型に変更し、名前依存の特例をなくした。
- `models.mixed.predictor-scale-warning` を追加し、説明変数の尺度差と `lmerControl(autoscale = TRUE)` の固定文を8 localeに翻訳した。counted wrapper は、同じ形の group 17 / 34 にも適用できる。
- `test/formatWarnings.test.ts` に predictor scale の入れ子警告と既存の共分散行列警告を含む counted wrapper の試験を追加した。Fisher の内側警告も再帰経路で翻訳される。
- 静的照合では warning template 314件、8辞書すべて314 key、辞書の不足・余剰0、重複ID0を確認した。TypeScript / Vitest の実行は未実施。
- 累計9 IDを登録した。監査の115 shape中、残り106 shape・227種類中218種類は未登録であり、A は未完了。
- 書込範囲は `src/format/warningCatalog.ts`、`src/format/warnings/*.ts`、警告試験2ファイル、報告のみ。`scripts/`、`package.json`、`spec/` および他ブランチは変更していない。
- クリーンルーム確認: 根拠は監査 JSON と指定ブランチの `src/models/mixedBoot.ts`、`src/models/mixedStructure.ts`、既存の Fisher 実装、warning catalog / locale / test のみ。R・R パッケージ・GPL ソースの本体・ミラー・引用は参照・想起・転記していない。


### 区切り A-86: matrix / cbind / rbind の長さ警告を追加

- `src/linalg/ops.ts` の `matrixWarnings` (行 542–556) と bind の vector recycling 判定 (行 448–451) を確認した。監査 group 2・4・7 の matrix の行数・列数・寸法不一致、group 18・22 の cbind / rbind の行数・列数警告を5 IDに分類した。
- `linalg.matrix.length-rows` / `length-columns` / `length-dimensions` は各データ長・行数・列数を integer placeholder として捕捉する。`linalg.bind.rows-length-mismatch` / `columns-length-mismatch` は `arg` の番号を保持する。値は文字列のまま置換し、数値として再整形しない。
- 5 ID を8辞書に追加し、`test/formatWarnings.test.ts` に5つの実例を追加した。`test/warningInventory.test.ts` の runtime 監査由来 ID は14件に更新した。
- `warningSampleValues.value` は全ての数値 placeholder の代表値として整数 `37` に変更した。既存の数値文字列 pattern も整数を許すため、catalog 全体の代表値照合に整合する。
- TypeScript / Vitest は未実行。累計14 IDを登録し、残り101 shape・213種類は未登録。A は未完了。
- 書込範囲は `src/format/warningCatalog.ts`、`src/format/warnings/*.ts`、警告試験2ファイル、報告のみ。`scripts/`、`package.json`、`spec/` および他ブランチは変更していない。
- クリーンルーム確認: 根拠は監査 JSON と指定ブランチの `src/linalg/ops.ts`、既存 catalog / locale / test のみ。R・R パッケージ・GPL ソースの本体・ミラー・引用は参照・想起・転記していない。


### 区切り A-87: contrast 警告と変数名付き警告を追加

- `src/models/modelMatrix.ts` の `modelMatrix` (行 334–346) が、formula に存在しない contrast 名を `variable '…' is absent, its contrast will be ignored` として出力することを確認し、`models.contrasts.variable-absent` を追加した。変数名は identifier として保持する。
- 監査 group 38–41 の `g:` / `x1:` prefix は、既存の閾値警告または今回追加した degenerate Hessian 警告の前置きである。`models.warning.prefixed` を追加し、prefix を保持しながら内側の警告を再翻訳する。既存の gradient pattern は特定形を優先し、prefix pattern との二重一致を避ける。
- `models.clm.gradient-nonconvergence` は gradient / tolerance を保持する内側 pattern、`models.clm.degenerate-hessian` は固定文として登録した。既存の `models.clm.non-increasing-thresholds` はそのまま再利用する。
- 再帰翻訳 helper は、内側の文が動的 pattern だけでなく固定文カタログにある場合も翻訳するよう修正した。これにより counted wrapper と variable prefix の双方で、固定文の内側も翻訳される。
- 4 ID を8辞書に追加し、`test/formatWarnings.test.ts` に変数名付き警告3例の試験を追加した。runtime 監査由来 ID は18件。
- TypeScript / Vitest は未実施。累計18 IDを登録し、残り97 shape・209種類は未登録。A は未完了。
- 書込範囲は `src/format/warningCatalog.ts`、`src/format/warnings/*.ts`、警告試験2ファイル、報告のみ。`scripts/`、`package.json`、`spec/` および他ブランチは変更していない。
- クリーンルーム確認: 根拠は監査 JSON と指定ブランチの `src/models/modelMatrix.ts`、`src/models/clm.ts` の警告形式、既存の閾値警告、warning catalog / locale / test のみ。R・R パッケージ・GPL ソースの本体・ミラー・引用は参照・想起・転記していない。


### 区切り A-88: HC 共分散のハット値警告を追加

- `src/models/sandwich.ts` の `vcovHC` (行 679–684) が、HC0 / HC1 の特異警告と HC2–HC5 の数値不安定警告を、1-based 観測番号リストとともに生成することを確認した。
- `models.sandwich.hc-singular-hat-values` は HC 型、ハット値、観測番号リストを捕捉し、監査 group 10・24・25 の1件・2件・3件の観測番号列挙を同一 pattern で扱う。`models.sandwich.hc-unstable-hat-values` は group 113・114 を扱い、同じハット値が「近い場合」と「等しい場合」の両方に現れる原文構造を保つ。
- 2 ID を8辞書に追加し、`test/formatWarnings.test.ts` に HC0 と HC5 の具体例を追加した。観測番号の順序・区切り・値を保持する。
- `warningSampleValues` の `type` を `HC0` にし、`observations` を追加して pattern の代表値照合を可能にした。runtime 監査由来 ID は20件。
- TypeScript / Vitest は未実施。累計20 IDを登録し、残り95 shape・207種類は未登録。A は未完了。
- 書込範囲は `src/format/warningCatalog.ts`、`src/format/warnings/*.ts`、警告試験2ファイル、報告のみ。`scripts/`、`package.json`、`spec/` および他ブランチは変更していない。
- クリーンルーム確認: 根拠は監査 JSON と指定ブランチの `src/models/sandwich.ts`、warning catalog / locale / test のみ。R・R パッケージ・GPL ソースの本体・ミラー・引用は参照・想起・転記していない。


### 区切り A-89: LMM のゼロ近傍固有値警告を追加

- `src/models/lmerTest.ts` の `lmerTest` (行 99) が、ゼロに近い固有値の個数と `formatE1` で整形した固有値列を出力することを確認した。
- 監査 group 12 の複数形と group 21 の単数形を別 ID にした。`models.lmer.zero-eigenvalues` / `models.lmer.zero-eigenvalue` は個数を integer、固有値列を text として捕捉し、指数表記・符号・空白を含めて原文のまま戻す。
- 2 ID を8辞書に追加し、`test/formatWarnings.test.ts` に複数形・単数形の例と全固有値文字列の保持試験を追加した。runtime 監査由来 ID は22件。
- TypeScript / Vitest は未実施。累計22 IDを登録し、残り93 shape・205種類は未登録。A は未完了。
- 書込範囲は `src/format/warningCatalog.ts`、`src/format/warnings/*.ts`、警告試験2ファイル、報告のみ。`scripts/`、`package.json`、`spec/` および他ブランチは変更していない。
- クリーンルーム確認: 根拠は監査 JSON と指定ブランチの `src/models/lmerTest.ts`、warning catalog / locale / test のみ。R・R パッケージ・GPL ソースの本体・ミラー・引用は参照・想起・転記していない。


### 区切り A-90: RQ / RLM / meta の件数警告を追加

- `src/models/rq.ts` の `rqSummary` / `rqAnova` 系 (行 967) が `N non-positive fis` を出力することを確認し、`models.rq.non-positive-fis` を追加した。
- `src/models/rlm.ts` の deterministic S search (行 742) は調査済み部分集合数・全体数を文字列連結して警告する。`models.rlm.deterministic-search-incomplete` は両方を integer として保持する。
- `src/meta/metaextra.ts` の `observationDropWarning` (行 46) が `N observation(s) dropped due to missing values` を生成する。`meta.observations-dropped-missing` を追加した。
- 3 ID を8辞書に追加し、`test/formatWarnings.test.ts` に3つの実例と数値保持試験を追加した。runtime 監査由来 ID は25件。
- TypeScript / Vitest は未実施。累計25 IDを登録し、残り90 shape・202種類は未登録。A は未完了。
- 書込範囲は `src/format/warningCatalog.ts`、`src/format/warnings/*.ts`、警告試験2ファイル、報告のみ。`scripts/`、`package.json`、`spec/` および他ブランチは変更していない。
- クリーンルーム確認: 根拠は監査 JSON と指定ブランチの `src/models/rq.ts`、`src/models/rlm.ts`、`src/meta/metaextra.ts`、warning catalog / locale / test のみ。R・R パッケージ・GPL ソースの本体・ミラー・引用は参照・想起・転記していない。


### 区切り A-91: linalg / multivariate / meta / ETS の警告を追加

- `src/linalg/chol.ts` の Cholesky 分解でランク不足・非正定値警告、`src/multivariate/classIntervals.ts` の bclust で jittering 警告、`src/meta/netmeta.ts` の netmeta / discomb で TE・seTE 欠損警告、`src/multivariate/dist.ts` の型変換で NA 導入警告を確認し、4つの固定文 ID を追加した。
- `src/timeseries/ets.ts` の ETS で frequency 上限と damping に関する2警告を確認した。上限値は整数 placeholder とし、原文の `24` を保持する。
- 6 ID を8辞書に追加し、`test/formatWarnings.test.ts` に6実例、frequency 値と TE / seTE の保持試験を追加した。runtime 監査由来 ID は31件。
- TypeScript / Vitest は未実施。累計31 IDを登録し、残り84 shape・196種類は未登録。A は未完了。
- 書込範囲は `src/format/warningCatalog.ts`、`src/format/warnings/*.ts`、警告試験2ファイル、報告のみ。`scripts/`、`package.json`、`spec/` および他ブランチは変更していない。
- クリーンルーム確認: 根拠は監査 JSON と指定ブランチの `src/linalg/chol.ts`、`src/multivariate/classIntervals.ts`、`src/meta/netmeta.ts`、`src/multivariate/dist.ts`、`src/timeseries/ets.ts`、warning catalog / locale / test のみ。R・R パッケージ・GPL ソースの本体・ミラー・引用は参照・想起・転記していない。


### 区切り A-92: p 値・GLM・同順位関連の固定警告を追加

- `src/timeseries/tseries.ts` の p 値表示範囲警告と essentially-perfect-fit 警告、`src/htest/free1way.ts` の信頼区間計算失敗、`src/models/glm.ts` の重み0観測、`src/linalg/kappa.ts` の1ノルム近似警告を確認した。
- `src/htest/ksTest.ts` の一標本 KS 同順位警告と二標本の近似 p 値警告、`src/htest/conoverNemenyi.ts` の Conover / Nemenyi 同順位補正警告を確認した。固定文11件を登録した。
- 11 ID を8辞書に追加し、`test/formatWarnings.test.ts` に全11文の8 locale 翻訳試験を追加した。runtime 監査由来 ID は42件。
- TypeScript / Vitest は未実施。累計42 IDを登録し、残り73 shape・185種類は未登録。A は未完了。
- 書込範囲は `src/format/warningCatalog.ts`、`src/format/warnings/*.ts`、警告試験2ファイル、報告のみ。`scripts/`、`package.json`、`spec/` および他ブランチは変更していない。
- クリーンルーム確認: 根拠は監査 JSON と指定ブランチの `src/timeseries/tseries.ts`、`src/htest/free1way.ts`、`src/models/glm.ts`、`src/linalg/kappa.ts`、`src/htest/ksTest.ts`、`src/htest/conoverNemenyi.ts`、warning catalog / locale / test のみ。R・R パッケージ・GPL ソースの本体・ミラー・引用は参照・想起・転記していない。


### 区切り A-93: mcreg / TOST / log-linear / z 分位点警告を追加

- `src/htest/mcreg.ts` の resampling 警告 (行 1303・1309) は回帰法名を保持する2つの動的型であることを確認した。`method` を identifier として捕捉し、Deming / PBequi 等の名称をそのまま戻す。
- 同じ `mcreg.ts` の解析区間 (行 1258) は切片・傾きで文言が異なるため別々の固定文 ID とした。`src/htest/tTOST.ts` の標準化差の標準誤差・区間が NaN となる警告、`src/models/loglin.ts` の非収束警告、`src/htest/multipleComparisons.ts` の z 分位点補正警告も追加した。
- 7 ID を8辞書に追加し、`test/formatWarnings.test.ts` に7例の翻訳と回帰法名・無限大表記の保持試験を追加した。runtime 監査由来 ID は49件。
- TypeScript / Vitest は未実施。累計49 IDを登録し、残り66 shape・178種類は未登録。A は未完了。
- 書込範囲は `src/format/warningCatalog.ts`、`src/format/warnings/*.ts`、警告試験2ファイル、報告のみ。`scripts/`、`package.json`、`spec/` および他ブランチは変更していない。
- クリーンルーム確認: 根拠は監査 JSON と指定ブランチの `src/htest/mcreg.ts`、`src/htest/tTOST.ts`、`src/models/loglin.ts`、`src/htest/multipleComparisons.ts`、warning catalog / locale / test のみ。R・R パッケージ・GPL ソースの本体・ミラー・引用は参照・想起・転記していない。


### 区切り A-94: LDA / matrix / AOV-EZ / Holt 警告を追加

- `src/multivariate/lda.ts` の LDA は空の group 名をそのまま含めて警告するため、`multivariate.lda.empty-group` を追加した。group 名は identifier として保持する。
- `src/linalg/ops.ts` の matrix はゼロ要素行列に非空データが与えられた場合の固定警告を出すため、`linalg.matrix.nonempty-zero-extent` を追加した。
- `src/models/aovEz.ts` (行 464) は誤差 SSP 行列の term と数値を含む警告を生成する。W / W:V / cond を1つの pattern で扱い、term と数値を原文のまま保持する。
- `src/timeseries/forecastSimple.ts` (行 307) の Damped Holt 初期化警告を追加した。4 ID を8辞書に登録し、`test/formatWarnings.test.ts` に空 group 2例、matrix 1例、AOV-EZ 3例、Holt 1例を追加した。runtime 監査由来 ID は53件。
- TypeScript / Vitest は未実施。累計53 IDを登録し、残り62 shape・174種類は未登録。A は未完了。
- 書込範囲は `src/format/warningCatalog.ts`、`src/format/warnings/*.ts`、警告試験2ファイル、報告のみ。`scripts/`、`package.json`、`spec/` および他ブランチは変更していない。
- クリーンルーム確認: 根拠は監査 JSON と指定ブランチの `src/multivariate/lda.ts`、`src/linalg/ops.ts`、`src/models/aovEz.ts`、`src/timeseries/forecastSimple.ts`、warning catalog / locale / test のみ。R・R パッケージ・GPL ソースの本体・ミラー・引用は参照・想起・転記していない。


### 区切り A-95: kappa norm fallback と AOV-EZ 集約警告を追加

- `src/linalg/kappa.ts` の `kappa` は、指定 norm が未対応の場合に norm 名を保持して `norm="…" not available here; using norm="1"` と警告する。`linalg.kappa.norm-fallback` を追加し、norm 名を identifier として保持する。
- `src/models/aovEz.ts` (行 310) の複数観測値を `fun_aggregate = mean` で集約する警告を追加した。改行と引数名・式を保持する固定文 ID とした。
- 2 ID を8辞書に追加し、`test/formatWarnings.test.ts` に norm 名と `fun_aggregate = mean` の保持試験を追加した。runtime 監査由来 ID は55件。
- TypeScript / Vitest は未実施。累計55 IDを登録し、残り60 shape・172種類は未登録。A は未完了。
- 書込範囲は `src/format/warningCatalog.ts`、`src/format/warnings/*.ts`、警告試験2ファイル、報告のみ。`scripts/`、`package.json`、`spec/` および他ブランチは変更していない。
- クリーンルーム確認: 根拠は監査 JSON と指定ブランチの `src/linalg/kappa.ts`、`src/models/aovEz.ts`、warning catalog / locale / test のみ。R・R パッケージ・GPL ソースの本体・ミラー・引用は参照・想起・転記していない。


### 区切り A-96: optimizer / structTS 警告を追加

- `src/optim/nlminb.ts` の開始時および最適化中の NA/NaN objective 警告を確認し、`optim.nlminb.na-function-evaluation` を追加した。
- `src/timeseries/structTS.ts` (行 212) は optim の convergence code と message を含む警告を生成する。`timeseries.structts.optim-convergence-problem` は code を integer、message を text として捕捉し、`NEW_X` / `ERROR: ...` 等の値をそのまま戻す。
- 2 ID を8辞書に追加し、`test/formatWarnings.test.ts` に NA/NaN と L-BFGS-B の具体例、code と optimizer message の保持試験を追加した。runtime 監査由来 ID は57件。
- TypeScript / Vitest は未実施。累計57 IDを登録し、残り58 shape・170種類は未登録。A は未完了。
- 書込範囲は `src/format/warningCatalog.ts`、`src/format/warnings/*.ts`、警告試験2ファイル、報告のみ。`scripts/`、`package.json`、`spec/` および他ブランチは変更していない。
- クリーンルーム確認: 根拠は監査 JSON と指定ブランチの `src/optim/nlminb.ts`、`src/timeseries/structTS.ts`、warning catalog / locale / test のみ。R・R パッケージ・GPL ソースの本体・ミラー・引用は参照・想起・転記していない。


### 区切り A-97: omega の診断警告を追加

- `src/descriptive/omega.ts` の omega 計算で、ultra-Heywood case と1因子時の Omega_h / Omega_asymptotic の2警告を確認した。
- `descriptive.omega.ultra-heywood` / `descriptive.omega.one-factor-not-meaningful` を8辞書に追加し、`test/formatWarnings.test.ts` に両方の固定文試験を追加した。runtime 監査由来 ID は59件。
- TypeScript / Vitest は未実施。累計59 IDを登録し、残り56 shape・168種類は未登録。A は未完了。
- 書込範囲は `src/format/warningCatalog.ts`、`src/format/warnings/*.ts`、警告試験2ファイル、報告のみ。`scripts/`、`package.json`、`spec/` および他ブランチは変更していない。
- クリーンルーム確認: 根拠は監査 JSON と指定ブランチの `src/descriptive/omega.ts`、warning catalog / locale / test のみ。R・R パッケージ・GPL ソースの本体・ミラー・引用は参照・想起・転記していない。


### 区切り A-98: NLS / meta / multivariate 警告を追加

- `src/meta/metagen.ts` (行 363) の seTE ゼロ値置換警告、`src/models/nls.ts` (行 586・690) の反復上限・step factor 下限警告を固定文として追加した。
- `src/multivariate/princomp.ts` (行 301) の x / covmat 同時指定警告、`src/models/polr.ts` (行 746) の rank-deficient design 警告、`src/meta/rmaMv.ts` (行 1195) の V 非正定値警告、`src/models/survreg.ts` (行 1530) の Exponential 固定尺度警告を追加した。
- 7 ID を8辞書に追加し、`test/formatWarnings.test.ts` に7つの固定文の全 locale 試験を追加した。runtime 監査由来 ID は66件。
- TypeScript / Vitest は未実施。累計66 IDを登録し、残り49 shape・161種類は未登録。A は未完了。
- 書込範囲は `src/format/warningCatalog.ts`、`src/format/warnings/*.ts`、警告試験2ファイル、報告のみ。`scripts/`、`package.json`、`spec/` および他ブランチは変更していない。
- クリーンルーム確認: 根拠は監査 JSON と指定ブランチの `src/meta/metagen.ts`、`src/models/nls.ts`、`src/multivariate/princomp.ts`、`src/models/polr.ts`、`src/meta/rmaMv.ts`、`src/models/survreg.ts`、warning catalog / locale / test のみ。R・R パッケージ・GPL ソースの本体・ミラー・引用は参照・想起・転記していない。


### 区切り A-99: distribution / polyserial / XPT / RLM / meta 警告を追加

- `src/distributions/mvt.ts` の corr / sigma 同時指定、`src/htest/polycor.ts` の polyserial における y の水準不足、`src/io/sas-xpt-v5.ts` の末尾空白を padding として読む警告を追加した。
- `src/models/rlm.ts` (行 951) の c 下限警告は数値を保持する pattern とした。`src/meta/rmaGlmm.ts` の model 引数非関連・experimental measure、`src/meta/rmaMv.ts` の非正の sampling variance 警告を追加した。
- 7 ID を8辞書に追加し、`test/formatWarnings.test.ts` に7例と c の閾値・corr / sigma の保持試験を追加した。runtime 監査由来 ID は73件。
- TypeScript / Vitest は未実施。累計73 IDを登録し、残り42 shape・154種類は未登録。A は未完了。
- 書込範囲は `src/format/warningCatalog.ts`、`src/format/warnings/*.ts`、警告試験2ファイル、報告のみ。`scripts/`、`package.json`、`spec/` および他ブランチは変更していない。
- クリーンルーム確認: 根拠は監査 JSON と指定ブランチの `src/distributions/mvt.ts`、`src/htest/polycor.ts`、`src/io/sas-xpt-v5.ts`、`src/models/rlm.ts`、`src/meta/rmaGlmm.ts`、`src/meta/rmaMv.ts`、warning catalog / locale / test のみ。R・R パッケージ・GPL ソースの本体・ミラー・引用は参照・想起・転記していない。


### 区切り A-100: medpolish 非収束警告を追加

- `src/models/tukeyEda.ts` の `medpolish` (行 123) は、maxiter が1かそれ以外かで `iteration` / `iterations` を出し分ける。単数形の固定文と複数形の整数 pattern を別 ID にして、原文の文法形を維持した。
- 2 ID を8辞書に追加し、`test/formatWarnings.test.ts` に1回・10回の例を追加した。runtime 監査由来 ID は75件。
- TypeScript / Vitest は未実施。累計75 IDを登録し、残り40 shape・152種類は未登録。A は未完了。
- 書込範囲は `src/format/warningCatalog.ts`、`src/format/warnings/*.ts`、警告試験2ファイル、報告のみ。`scripts/`、`package.json`、`spec/` および他ブランチは変更していない。
- クリーンルーム確認: 根拠は監査 JSON と指定ブランチの `src/models/tukeyEda.ts`、warning catalog / locale / test のみ。R・R パッケージ・GPL ソースの本体・ミラー・引用は参照・想起・転記していない。


### 区切り A-101: meta の冗長予測子・切片補完と Cronbach 警告を追加

- `src/models/metaAnalysis.ts` (行 799・882–883) の冗長予測子除去と切片の自動追加警告を確認し、固定文2件を登録した。切片追加の警告は原文の改行を維持した。
- `src/htest/agreement.ts` (行 483) の Cronbach 系項目が第1主成分と負に相関する警告を追加した。改行と `check.keys=TRUE` オプション名を保持する。
- 3 ID を8辞書に追加し、`test/formatWarnings.test.ts` に3例と `check.keys=TRUE` の保持試験を追加した。runtime 監査由来 ID は78件。
- TypeScript / Vitest は未実施。累計78 IDを登録し、残り37 shape・149種類は未登録。A は未完了。
- 書込範囲は `src/format/warningCatalog.ts`、`src/format/warnings/*.ts`、警告試験2ファイル、報告のみ。`scripts/`、`package.json`、`spec/` および他ブランチは変更していない。
- クリーンルーム確認: 根拠は監査 JSON と指定ブランチの `src/models/metaAnalysis.ts`、`src/htest/agreement.ts`、warning catalog / locale / test のみ。R・R パッケージ・GPL ソースの本体・ミラー・引用は参照・想起・転記していない。


### 区切り A-102: logTOST の同等性区間警告を追加

- `src/htest/tostExtra.ts` の `logTOST` (行 206–208) は、内側の `Equivalence interval does not include zero.` を `Equivalence interval does not include 1.` に置き換えて返す。後者を独立した固定文 ID として追加した。
- 1 ID を8辞書に追加し、`test/formatWarnings.test.ts` に固定文の全 locale 試験を追加した。runtime 監査由来 ID は79件。
- TypeScript / Vitest は未実施。累計79 IDを登録し、残り36 shape・148種類は未登録。A は未完了。
- 書込範囲は `src/format/warningCatalog.ts`、`src/format/warnings/*.ts`、警告試験2ファイル、報告のみ。`scripts/`、`package.json`、`spec/` および他ブランチは変更していない。
- クリーンルーム確認: 根拠は監査 JSON と指定ブランチの `src/htest/tostExtra.ts`、warning catalog / locale / test のみ。R・R パッケージ・GPL ソースの本体・ミラー・引用は参照・想起・転記していない。


### 区切り A-103: ARIMA / nsdiffs / supsmu 前処理警告を追加

- `src/timeseries/statsTs.ts` (行 539) の NA を含む場合の delta 調整警告、`src/timeseries/stl.ts` (行 587) の nsdiffs frequency 下限警告、`src/timeseries/stl.ts` (行 354) の supsmu 非有限観測値削除警告を確認した。
- 3 ID を8辞書に追加し、`test/formatWarnings.test.ts` に3つの固定文試験を追加した。runtime 監査由来 ID は82件。
- TypeScript / Vitest は未実施。累計82 IDを登録し、残り33 shape・145種類は未登録。A は未完了。
- 書込範囲は `src/format/warningCatalog.ts`、`src/format/warnings/*.ts`、警告試験2ファイル、報告のみ。`scripts/`、`package.json`、`spec/` および他ブランチは変更していない。
- クリーンルーム確認: 根拠は監査 JSON と指定ブランチの `src/timeseries/statsTs.ts`、`src/timeseries/stl.ts`、warning catalog / locale / test のみ。R・R パッケージ・GPL ソースの本体・ミラー・引用は参照・想起・転記していない。


### 区切り A-104: cmdscale / discomb の動的警告を追加

- `src/multivariate/cmdscale.ts` (行 198) の正の固有値数警告は、該当個数・確認対象の個数・閾値の3整数を保持する pattern とした。
- `discomb` の構成要素識別不能警告は、要素名の列挙全体を list placeholder として保持する。名前の引用符・順序・区切りを変更しない。
- 2 ID を8辞書に追加し、`test/formatWarnings.test.ts` に固有値の2例と component 名の2例、数値・名前保持試験を追加した。runtime 監査由来 ID は84件。
- TypeScript / Vitest は未実施。累計84 IDを登録し、残り31 shape・143種類は未登録。A は未完了。
- 書込範囲は `src/format/warningCatalog.ts`、`src/format/warnings/*.ts`、警告試験2ファイル、報告のみ。`scripts/`、`package.json`、`spec/` および他ブランチは変更していない。
- クリーンルーム確認: 根拠は監査 JSON と指定ブランチの `src/multivariate/cmdscale.ts`、discomb 実装の出力、warning catalog / locale / test のみ。R・R パッケージ・GPL ソースの本体・ミラー・引用は参照・想起・転記していない。


### 区切り A-105: integrate の非有限値置換・収束警告を追加

- `src/numerics/integrate.ts` (行 388・398–400) は、NA/NaN・Inf・-Inf の置換と Brent 収束失敗を警告配列に追加する。3つの固定文と、反復数1の固定文・複数反復数の動的 pattern を登録した。
- `_NOT_`、NA/NaN、Inf、-Inf の表記は変更せず、反復数は integer placeholder として保持する。
- 5 ID を8辞書に追加し、`test/formatWarnings.test.ts` に5例と数値・トークン保持試験を追加した。runtime 監査由来 ID は89件。
- TypeScript / Vitest は未実施。累計89 IDを登録し、残り26 shape・138種類は未登録。A は未完了。
- 書込範囲は `src/format/warningCatalog.ts`、`src/format/warnings/*.ts`、警告試験2ファイル、報告のみ。`scripts/`、`package.json`、`spec/` および他ブランチは変更していない。
- クリーンルーム確認: 根拠は監査 JSON と指定ブランチの `src/numerics/integrate.ts`、warning catalog / locale / test のみ。R・R パッケージ・GPL ソースの本体・ミラー・引用は参照・想起・転記していない。


### 区切り A-106: 残存の動的警告を型付き pattern に一般化

- 監査 shape の可変値を原文保持するため、corr / sigma の3引数名、polyserial の水準数、princomp の引数名、RLM の引数名と閾値、rmaGlmm の argument / measure、rma.mv の行列名をそれぞれ placeholder 化した。既存の代表例だけに固定されない。
- structTS の optim method 名を可変化し、code と optimizer message を保持する。`medpolish`・integrate の singular iteration と nsdiffs の frequency 下限も件数・閾値を保持する pattern に変更した。
- `src/numerics/interp.ts` の `interpWarnings` (行 108) を確認し、spline / splinefun の y index (`1` / `1L`) を保持する `smoothing.spline.endpoint-y-mismatch` を追加した。
- `test/warningInventory.test.ts` に各 placeholder の代表値を追加し、runtime audit IDs は90件。warning template 394件、8 locale 各394 key、重複 template ID 0、locale の不足・余剰0、pattern ID の重複0を静的照合した。
- `test/formatWarnings.test.ts` に可変引数名・method 名・code・iteration・frequency・spline index の保持試験を追加した。TypeScript / Vitest は未実施。
- 累計90 IDを登録し、残り25 shape・137種類は未登録。A は未完了。
- 書込範囲は `src/format/warningCatalog.ts`、`src/format/warnings/*.ts`、警告試験2ファイル、報告のみ。`scripts/`、`package.json`、`spec/` および他ブランチは変更していない。
- クリーンルーム確認: 根拠は監査 JSON と指定ブランチの `src/format/warningCatalog.ts`、各 locale、`src/numerics/interp.ts`、各警告発生元のみ。R・R パッケージ・GPL ソースの本体・ミラー・引用は参照・想起・転記していない。


### 区切り A-107: lm / 診断検査 / 不透明な短い token を追加

- src/models/lm.ts の lm 警告 probable complete loss of accuracy in modulus と、src/htest/diagnosticTests.ts の seSpPPVNPV で発生する max の空入力警告を追加した。
- someTest 由来の a / b / c は変数名・token と判断し、単一文字だけを受ける限定 pattern {token} として登録した。各 locale でも token 自体は変更しない。
- 3 ID を8辞書に登録し、test/formatWarnings.test.ts に固定文2件と a/b/c の保持試験を追加した。runtime audit IDs は93件。
- TypeScript / Vitest は未実施。クリーンルーム確認: 根拠は監査 JSON と指定ブランチの lm / diagnostic source、collector が捕捉した someTest の出力、および warning catalog / locale / test のみ。R・R パッケージ・GPL ソースの本体・ミラー・引用は参照・想起・転記していない。

### 区切り A-108: cov2cor / equivalence / escalc / Kendall 警告を追加

- cov2cor の diag(V) 非正値・NA 警告、equivalence 系の真の差が帰無仮説側にある警告、escalc の SMD 過大警告、kendallW の同順位による係数注意を追加した。
- escalc の abs(yi) > … は閾値を numeric-text placeholder とし、改行・式・SE / SD の区別を保持する。
- 4 ID を8辞書に登録し、test/formatWarnings.test.ts に4例と式・閾値保持試験を追加した。runtime audit IDs は97件。
- TypeScript / Vitest は未実施。クリーンルーム確認: 根拠は監査 JSON、指定ブランチの関連関数・呼出箇所、warning catalog / locale / test のみ。R・R パッケージ・GPL ソースの本体・ミラー・引用は参照・想起・転記していない。

### 区切り A-109: ANOVA / supsmu を追加し、WA6 監査一覧との照合を完了

- anova の essentially-perfect-fit 警告を固定文として追加した。supsmu の複数観測削除警告は件数を integer placeholder とし、既存の単数形警告と分けた。
- 2 ID を8辞書に登録し、test/formatWarnings.test.ts に ANOVA 固定文と複数観測数の試験を追加した。runtime audit IDs は99件。
- audit-untranslated.json の全115 groups / 全メッセージを catalog の固定文または pattern に照合し、nested counted / prefix / Fisher wrapper は内側も再帰照合した。未照合0、複数 pattern 同時一致0。warning template 403件、8 locale 各403 key、重複 ID 0、locale の不足・余剰0、47 pattern の代表値・placeholder・pattern 一意性チェックも静的に通過した。
- これは静的照合であり、TypeScript / Vitest は未実施。最終の WA6 collector 監査は依頼者側で再実行してもらう。今回の登録は99 runtime IDs / 115 groups の全形状をカバーしたが、実行環境での最終確認はまだである。
- 書込範囲は src/format/warningCatalog.ts、src/format/warnings/*.ts、警告試験2ファイル、experiments/w147/a/chatgpt-report.md のみ。scripts/、package.json、spec/ および他ブランチは変更していない。
- クリーンルーム確認: 根拠は指定ブランチのソース、audit JSON、collector 出力、warning catalog / locale / test のみ。R・R パッケージ・GPL ソースの本体・ミラー・引用は参照・想起・転記していない。


### 区切り A-110: pattern の代表値照合と prefix / spline の競合を解消

- variable-prefix pattern の placeholder を term から variable に変更し、代表値が identifier となるようにした。全8 locale のテンプレートも同じ placeholder 名に揃えた。
- spline / splinefun の endpoint 警告は関数名 spline: が variable-prefix pattern とも一致していたため、prefix pattern 側に明示的な除外を加えた。これで二重一致による原文フォールバックを防ぐ。
- 47 pattern すべてについて、各 template の placeholder が warningSampleValues に存在し、代表値で正規表現に一致し、他 pattern と重複一致しないことを静的に確認した。
- 最終静的照合: audit 115 groups / 192 captured messages の未照合0。warning template 403件、8 locale 各403 key、重複 template key 0、locale の不足・余剰0、runtime audit IDs 99件で期待値と一致、runtime ID の catalog 欠落0。
- TypeScript / Vitest は依頼者側の検査に委ね、未実施。WA6 collector による実行監査も依頼者側で再実行してもらう。
- 書込範囲は src/format/warningCatalog.ts、src/format/warnings/*.ts、警告試験2ファイル、experiments/w147/a/chatgpt-report.md のみ。scripts/、package.json、spec/ および他ブランチは変更していない。
- クリーンルーム確認: 根拠は監査 JSON、collector 出力、指定ブランチの実装と warning catalog / locale / test のみ。R・R パッケージ・GPL ソースの本体・ミラー・引用は参照・想起・転記していない。


### 区切り A-111: check-12 の辞書不整合と中国語句読点を修正

- `models.warning.prefixed` のフランス語訳を `{term} : {message}` から `{variable}: {message}` に修正した。catalog の placeholder 名・コロン前後の形式に一致させ、17 件の失敗のうち辞書読み込み時の一括失敗を解消する。
- `src/format/warnings/zh.ts` 全体の全角括弧 `（ ）` と全角コロン `：` を半角 `()` / `:` に統一した。中国語辞書にこれらの全角文字が残っていないことを確認した。
- check-12 の残る1件は、警告辞書が305件から403件に増えた後も `warningJapaneseSpacing.test.ts` が305件固定を期待していたことによる。件数固定をやめ、英語辞書のキー数と一致する検査に変更した。日本語の空白・括弧検査自体は維持した。
- 静的再照合: 8 locale すべて403 key、キー不足・余剰0、placeholder 名の不一致0、英語辞書と catalog の不一致0。fr の prefix placeholder は `{variable}`。zh の全角括弧・全角コロンは0件。
- TypeScript / Vitest は未実施。依頼者側の check-12 再実行で実行時の確認をお願いします。
- 書込範囲は `src/format/warnings/fr.ts`、`src/format/warnings/zh.ts`、`test/warningJapaneseSpacing.test.ts`、`experiments/w147/a/chatgpt-report.md` のみ。`scripts/`、`package.json`、`spec/` および他ブランチは変更していない。
- クリーンルーム確認: 根拠は check-12-failures.json、指定ブランチの warning catalog / locale / test のみ。R・R パッケージ・GPL ソースの本体・ミラー・引用は参照・想起・転記していない。


### 区切り A-112: check-13 の10件を修正し、WA6 台帳を補完

- `models.warning.prefixed` の pattern を狭め、`glm.fit:` / `glmer:` / `Warning:` / `spline:` / `splinefun:` の既知の固定警告を横取りしないようにした。prefix の後ろは `warning` placeholder として再帰翻訳し、既知の警告に一致しない場合は prefix を含む原文全体を返す。`x1:` と `g:` の実例は内側の既知警告だけを翻訳する。
- `models.multinom.empty-group` の引用符付き `group ‘…’ is empty` と `multivariate.lda.empty-group` の引用符なし形式が重複一致していたため、LDA 側の pattern から curly quote を除外した。両方の型が一意に一致する。
- Fisher の丸め警告の `rounding` を再帰翻訳対象にし、`Mean relative difference:` / `Mean absolute difference:` の数値付き pattern を追加した。入れ子の数値はそのまま保持する。
- 入れ子警告の試験を修正した。`(g)lmerControl` の保持確認は該当する predictor-scale 警告に限定し、GLMM の2つの別警告に対して誤って同じ関数名を要求しない。parameterized warning の保持値も文ごとに指定し、`model` / `measure` の引用された値を保持しつつ、通常の `outcome measure` は訳文側で翻訳可能にした。
- warning inventory の代表値に `x1` と既知の内側警告を使用し、再帰 placeholder の期待訳も実際の再帰翻訳に合わせた。prefix wrapper と単一文字 token は構造上の pass-through なので、英語のまま残る文章の検査対象から明示的に除外し、文章として未訳のまま許す ID は引き続き `models.clm.iteration-warning` のみとした。
- `warning-catalog-supplement.json` に WA6 runtime audit ID の不足98件を追加した。追加行は `src/format/warningCatalog.ts` の各カタログ宣言位置を参照し、`runtime-audit-catalog-entry` として、実行時 collector で確認された ID とテンプレートの対応を記録した。台帳は111 records、重複位置0、baseline との衝突0、catalog ID の未参照0。
- 日本語の `descriptive.omega.one-factor-not-meaningful` に必要な空白を追加した。中国語の半角句読点方針に合わせ、`glm.fit` の中国語期待値も半角コロンに直した。
- 未知の `x1: ...` が翻訳されず原文に戻ること、および既知の `glm.fit:` が固定文カタログで翻訳されることを専用試験で固定した。
- 静的再照合: catalog 403件、8 locale のキー不足・余剰0、placeholder 名の不一致0、全テンプレートの代表値は一意な pattern に一致し capture 数も placeholder 数と一致、supplement 111件の source line 照合エラー0。中国語辞書の全角括弧・全角コロン0件。主要な nested case (Fisher 差分、counted warning、predictor-scale warning、model / measure parameter) は翻訳経路を静的に追跡した。
- TypeScript / Vitest は未実施。check-13 の再検査を依頼者側でお願いします。
- 書込範囲は `src/format/warningCatalog.ts`、`src/format/warnings/ja.ts`、`test/formatWarnings.test.ts`、`test/warningInventory.test.ts`、`experiments/w147/a/warning-catalog-supplement.json`、この報告書のみ。`scripts/`、`package.json`、`spec/` および他ブランチは変更していない。
- クリーンルーム確認: 根拠は check-13-failures.json、指定ブランチの warning catalog / locale / tests / source inventory / WA6 collector audit のみ。R・R パッケージ・GPL ソースの本体・ミラー・引用は参照・想起・転記していない。
