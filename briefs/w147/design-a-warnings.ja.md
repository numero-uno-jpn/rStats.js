# 1.47.0 A: 警告の多言語化 設計書

## 1. 目的と決定の要約

警告を生成する計算コードと警告の意味・発生条件は変更せず、結果に格納される warnings と setWarningHandler に渡す文は従来どおり英語に保つ。表示境界でのみ警告文をカタログ照合し、locale に応じて翻訳する。未知・曖昧・不正な文は必ず原文のまま返す。初版は既存8 localeすべてを埋め、未翻訳のまま空欄を配布しない。

## 2. 今の状態

### 2.1 在庫の数え方

experiments/w147/warnings-inventory.json を読み、kind ごとのレコード数と text の完全一致 distinct 数を数えた。

| kind | 発生箇所レコード | distinct text |
|---|---:|---:|
| literal | 189 | 166 |
| template | 88 | 84 |
| variable | 88 | 37 identifiers |
| 合計 | 365 | — |

「約250種類」は literal 166 + template 84 = 250 distinct text の意味であり、翻訳エントリ250個と同義ではない。template は動的値を持つ型であり、variable は完成文ではなく識別子を記録する。

variable 88件は、37識別子に分かれる。ソースの該当箇所を確認すると、w/m/wm による既存警告の伝播・集約が44件、warn(message) の汎用引数・handler の source 説明・真偽条件が3件で、これら47件は新しい警告文型を定義しない。残る41件は、定数・動的 builder・生成文のいずれかで、実際の完成文をカタログへ対応づける必要がある。message は warnings.ts の汎用引数と clm.ts の生成文の両方に現れるため、識別子だけで一括分類してはならない。

### 2.2 現行の仕組みと表示経路

- src/internal/warnings.ts の Warnings は同一文を重複排除し、初出順を保つ。reported は結果の warnings を保持する。
- setWarningHandler は (message, source) を受け取る。関数を呼んだ時点で、その関数が追加した警告を一度ずつ通知する。fit の警告は fit 作成時に通知され、summary などは新たに追加した警告だけを通知する。handler の例外は呼び出し元へ伝播する。
- handler と結果の warnings は英語のままにする。source は関数名であり、warnings 配列には付かないため、翻訳キーの根拠にしない。
- src/format/families.ts の warningBlocks は warnings を list block に載せる。src/format/walk.ts の objectTable 経路も LIST_KEYS に含まれる warnings/messages を list block として拾う。
- src/format/index.ts の toBlocks は locale を受け取って検証するが、現在は walk に locale を渡さず、警告項目も英語のまま返す。format は locale renderer を使い、print は format と toBlocks を呼ぶ。警告の翻訳はこの境界に追加するのが最小変更である。
- locale は en (locale.ts), ja, zh-Hans (zh.ts), ko, es, de, fr, pt-BR (pt.ts) の8つ。

### 2.3 variable の追跡結果

88件すべての位置・関数・識別子を付録に列挙した。実際のメッセージを持つ32識別子は、定数、文字列 builder、動的生成文に分けて追跡する。たとえば、polycor の removedWarning / inadmissibleWarning、Williams 検定の ratioWarning、glmnet の pastPmax、mcreg の noConvergence は、名前だけでは訳せず、builder の完成文と引数型を確認する。clm の message は最終的に warnings.push(message) へ入る生成文であり、warnings.ts の message 引数とは別物である。

## 3. 形 (API・型・欄)

### 3.1 カタログの配置とエントリ

新規ファイルを追加する。

- src/format/warningCatalog.ts: ID、英語のテンプレート、placeholder 定義、inventory provenance、照合用のコンパイル済みパターン。
- src/format/warnings/en.ts, ja.ts, zh.ts, ko.ts, es.ts, de.ts, fr.ts, pt.ts: locale ごとの翻訳辞書。英語は照合元の正規テンプレートを保持する。
- 各言語の辞書は同じ ID 集合を持ち、欠落 ID をテストで失敗にする。翻訳文字列に英語を暗黙 fallback として混ぜず、初版で8言語をすべて埋める。

エントリは次の情報を持つ。

- 安定 ID (例: io.encoding.invalid-utf8)
- 原文テンプレート。完成文ではなく固定文字列と名前付き placeholder の列。
- placeholder の名前・型 (integer, finite-number, enum, identifier, quoted-text など)・許される値域。
- 8 locale の訳文。数値・ファイル名・変数名・引用された入力値など、保持すべき値を明示。
- 発生元の file/function/line と inventory record。これは開発監査用であり、実行時にソース行番号を判定材料にしない。

同じ完成英文が複数箇所で使われる場合、意味・placeholder・翻訳が同じなら1 IDへ統合する。文面が同じでも意味が異なる場合は、message だけでは識別できないため初版では自動翻訳しない。source に依存した誤訳を避ける。

### 3.2 API と照合

公開 API:

- translateWarning(message: string, locale?: FormatLocale): string
- locale 省略時は英語。未知文・型不一致・複数候補・placeholder parse 失敗は message をそのまま返す。
- locale の部分辞書は既存 completeLocale と同じ fallback 規則を適用する。ただし警告カタログ自体は8 localeを完全実装する。

照合は「正規表現の部分一致」ではなく、literal を escape した anchored full match と型付き placeholder で行う。数値 placeholder は有限数の文法で検証し、integer は整数であることを確認する。identifier/quoted-text は次の固定区切りまでを捕捉する。区切りがない、隣接 placeholder で分割不能、引用符を含み再構成不能など、機械的に一意に解析できない型はカタログ登録時点で禁止する。複数候補に一致した場合は登録順・最長一致で選ばず、原文を返すとともにテストを失敗させる。

format / print / toBlocks は warnings list の項目だけを translateWarning に通す。toBlocks は locale 指定時に警告項目を翻訳して返し、locale 省略時は英語。通常の labels/messages/terms のブロック構造は現状どおり。warning list 以外の文字列を翻訳対象にしない。元の result.warnings は変更しない。

setWarningHandler は英語を維持する。source を含む handler 専用の翻訳 API は初版では作らない。handler の利用者は従来どおり原文を受け取り、必要なら明示的に translateWarning を呼べる。

## 4. 対象

- inventory 365レコードすべてを監査台帳へ一意に対応づける。
- literal 189件・template 88件は、完成文またはテンプレートとして catalog entry に対応させる。重複文は1 IDに統合する。
- variable 88件のうち47件の伝播・汎用引数・条件・説明行は「新規メッセージではない」として明示分類し、上流の実際の生成元または非警告理由を記録する。残る41件は32識別子の定義元・builder・分岐を追跡し、出力文を登録する。
- source の識別子を用いた翻訳、任意の英語部分文字列の翻訳、将来追加された未知警告の推測翻訳は対象外。
- 初版後に追加される警告は、未知文として原文表示し、coverage test が未登録として検出する。

## 5. 作り方の区切り

1. **台帳固定:** inventory の365レコードを commit SHA とともに固定し、各レコードに catalog ID / upstream ID / non-message のいずれかを付ける。未分類・二重分類を禁止。
2. **variable 追跡:** 付録の88位置をすべて確認。定数の定義、builder の実装、引数の型、全分岐、文字列に入る値の quoting/escaping を記録する。特に動的 builder は代表値だけでなく境界値を列挙する。
3. **文型の正規化:** 完成文の重複、同一テンプレート、文面は同じだが意味が違う候補を整理。すべての placeholder が一意に parse できるかを確認。
4. **翻訳:** 8 locale の用語を docs/ja/api-glossary.md と既存 format 辞書に揃える。変数名・関数名・パス・数値は原則保持し、自然言語の固定部分のみ訳す。改行・引用符・複数形・語順を言語別に調整する。
5. **表示境界:** warning list のみを toBlocks の locale で解決。format/print は同じ経路を通す。計算関数・Warnings・reported・handler の契約は変更しない。
6. **runtime coverage:** Vitest を単一 worker・非並列で実行する専用 audit harness を用意し、各テスト開始前に handler collector を登録する。テスト自身が handler を変更する箇所は collector と既存 handler を chain する test helper を使う。全 test の終了後に収集した (message, source) を保存する。
7. **TSDoc coverage:** TypeScript source の @example fenced block を抽出し、dist を import する隔離 Node subprocess で1例ずつ実行する。各例の前に collector を設定する。実行不能な例は黙って skip せず、理由を解消するか明示的な除外レビューを要求する。
8. **台帳との照合:** handler collector の結果と各 result.warnings の固定 fixture を突き合わせる。静的365件、全Vitest、全TSDoc例のいずれにも未登録文がないことを確認する。collector の message は原文そのままで照合し、source は監査記録にだけ使う。

## 6. 試験

- **静的網羅:** 365件すべてが catalog ID / upstream ID / non-message のちょうど1分類に属し、全 catalog ID が8辞書に存在すること。
- **placeholder:** integer の0/1/負数/桁境界、有限数の指数表記・負数、identifier の空白・引用符・区切り文字、enum の全値を fixture 化。parse した値が原文と同一に再構成できること。
- **衝突:** 全テンプレートを相互照合し、2つ以上に一致する入力がないこと。人工的に衝突するfixtureでは原文 fallback とテスト失敗を確認。
- **翻訳:** すべての catalog entry × 8 locale の完成文を golden test で固定。日本語の用語集との一致、zh-Hans/pt-BR の locale tag、改行・引用符・数値保持を確認。
- **未知文:** 未登録警告・不正 placeholder・null/空文字・非文字列の警告配列を入力し、既存のフィルタ動作を保ちつつ未知の文字列を改変しないこと。
- **境界回帰:** result.warnings と setWarningHandler の message が英語のまま、順序・重複排除・source が不変であること。format/print/toBlocks の locale が同じ翻訳を返し、toBlocks の locale 省略は英語であること。
- **runtime:** 全Vitest・全TSDoc例を collector 付きで実行。重い全件実行の軽い代替は、365件静的照合 + 全catalogの生成fixture + 各種類の実際の警告を起こす代表テスト。ただし runtime 経路の漏れを保証しないため、リリース判定には代用不可。

## 7. 影響

計算結果・数値・警告発生条件・result.warnings・setWarningHandler の契約は不変。format/print/toBlocks の警告表示だけが locale に応じて変わる。未知警告は英語のままなので、翻訳漏れが情報欠落や誤訳に化けない。翻訳は警告の同一性や重複排除より後で行う。

## 8. Choices

- **WA1 配置:** 推奨: warningCatalog.ts + 言語別 warnings/*.ts。代案: 既存 locale の messages に混在。理由: 警告は独自の照合・coverage・provenance が必要。
- **WA2 照合:** 推奨: anchored full match + 型付き placeholder。代案: 部分一致や手書き regex。理由: 部分一致は誤訳、手書き regex はescape・曖昧性の検査が難しい。
- **WA3 衝突:** 推奨: 原文 fallback + test failure。代案: 最長一致/登録順。理由: 誤訳より未翻訳を選ぶ。
- **WA4 handler:** 推奨: 英語のまま。代案: handler に locale を追加。理由: 計算層の locale 依存を避ける。
- **WA5 翻訳:** 推奨: 初版で8 localeを全件作成。代案: en/ja先行。理由: 既存APIが8言語を提供している。
- **WA6 網羅性:** 推奨: 静的365件 + 全Vitest + 全TSDoc例。代案: inventoryのみ。理由: 変数の実出力・分岐・テストだけの経路を取りこぼさない。
- **WA7 toBlocks:** 推奨: locale 指定時に警告list項目を翻訳。代案: toBlocksは英語固定でtranslateWarningを各アプリに強制。理由: format/print/toBlocks の表示結果を一貫させ、アプリ側の二重実装を避ける。

## 付録 A1. variable 88件の全位置と一次分類

次表は inventory の variable 88レコードを省略せず列挙したもの。47件の伝播・汎用引数・条件・説明は独立した警告文ではない。残る41件はメッセージを保持または生成する位置であり、表の symbol を実際の定義元まで追跡する。

| # | file:line | function | symbol | disposition |
|---:|---|---|---|---|
| 1 | src/causal/mediate.ts:412 | mediate | w | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 2 | src/causal/mediate.ts:514 | aligned | RANK_DEFICIENT | 警告文字列・定数・動的 builder。完成文の型をカタログ化 |
| 3 | src/causal/weightit.ts:405 | weightit | NOT_CONVERGED | 警告文字列・定数・動的 builder。完成文の型をカタログ化 |
| 4 | src/multivariate/classIntervals.ts:444 | dpihWidth | COARSE | 警告文字列・定数・動的 builder。完成文の型をカタログ化 |
| 5 | src/multivariate/lda.ts:399 | lda | w | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 6 | src/io/haven.ts:483 | readSas | WRONG_UTF8 | 警告文字列・定数・動的 builder。完成文の型をカタログ化 |
| 7 | src/io/haven.ts:610 | readSav | WRONG_UTF8 | 警告文字列・定数・動的 builder。完成文の型をカタログ化 |
| 8 | src/io/haven.ts:733 | readDta | WRONG_UTF8 | 警告文字列・定数・動的 builder。完成文の型をカタログ化 |
| 9 | src/internal/warnings.ts:49 | currentHandler | source | handler の source 引数の説明例。警告文ではない |
| 10 | src/internal/warnings.ts:146 | warn | message | warn() の汎用引数。個別の警告文ではない |
| 11 | src/optim/constrOptim.ts:139 | constrOptim | w | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 12 | src/optim/optim.ts:747 | optim | w | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 13 | src/meta/metaextra.ts:172 | metaSubgroup | w | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 14 | src/meta/rmaGlmm.ts:237 | prepare | w | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 15 | src/meta/rmaGlmm.ts:242 | prepare | w | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 16 | src/meta/rmaGlmm.ts:445 | rmaGlmm | m | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 17 | src/meta/rmaGlmm.ts:477 | rmaGlmm | m | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 18 | src/meta/rmaGlmm.ts:509 | rmaGlmm | m | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 19 | src/meta/rmaMh.ts:235 | prepare | w | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 20 | src/meta/rmaMv.ts:1033 | rmaMv | w | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 21 | src/models/bradleyterry.ts:316 | btm | w | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 22 | src/models/bradleyterry.ts:349 | btm | w | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 23 | src/models/clm.ts:618 | clmFit | relativeNotMet | 真偽条件。両分岐の固定文を literal 側で照合 |
| 24 | src/models/clm.ts:661 | clmFit | message | clmFit が生成する警告文。値と分岐を追跡 |
| 25 | src/models/coxme.ts:808 | fitCoxme | wm | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 26 | src/models/emmeans.ts:1380 | biasOf | NO_SIGMA | 警告文字列・定数・動的 builder。完成文の型をカタログ化 |
| 27 | src/models/emmeans.ts:1385 | biasOf | RECYCLE | 警告文字列・定数・動的 builder。完成文の型をカタログ化 |
| 28 | src/models/formulaExpr.ts:262 | exprVariables | w | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 29 | src/models/gee.ts:839 | geeglmFit | w | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 30 | src/models/gee.ts:841 | geeglmFit | w | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 31 | src/models/glm.ts:951 | fitModel | m | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 32 | src/models/glm.ts:964 | fitModel | m | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 33 | src/models/glmAnova.ts:88 | rowOf | m | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 34 | src/models/glmAnova.ts:261 | glmAnovaScaled | m | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 35 | src/models/glmNb.ts:794 | glmNb | m | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 36 | src/models/glmNb.ts:796 | glmNb | NO_OVERDISPERSION | 警告文字列・定数・動的 builder。完成文の型をカタログ化 |
| 37 | src/models/glmer.ts:698 | fitGlmer | m | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 38 | src/models/glmer.ts:699 | fitGlmer | m | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 39 | src/models/glmer.ts:708 | fitGlmer | SEPARATION_WARNING | 警告文字列・定数・動的 builder。完成文の型をカタログ化 |
| 40 | src/models/glmer.ts:716 | fitGlmer | VCOV_FALLBACK | 警告文字列・定数・動的 builder。完成文の型をカタログ化 |
| 41 | src/models/glmerStructure.ts:162 | glmerStructure | w | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 42 | src/models/glmnet.ts:771 | glmnetScalar | pastPmax | 警告文字列・定数・動的 builder。完成文の型をカタログ化 |
| 43 | src/models/glmnet.ts:1157 | glmnetMultinomial | pastPmax | 警告文字列・定数・動的 builder。完成文の型をカタログ化 |
| 44 | src/models/glmnet.ts:1361 | cvGlmnetMultinomial | w | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 45 | src/models/glmnet.ts:1374 | cvGlmnetMultinomial | GROUPED_ENFORCED | 警告文字列・定数・動的 builder。完成文の型をカタログ化 |
| 46 | src/models/glmnet.ts:1500 | cvGlmnet | w | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 47 | src/models/glmnet.ts:1523 | cvGlmnet | GROUPED_ENFORCED | 警告文字列・定数・動的 builder。完成文の型をカタログ化 |
| 48 | src/models/lm.ts:214 | lmFormulaFit | PERFECT_FIT | 警告文字列・定数・動的 builder。完成文の型をカタログ化 |
| 49 | src/models/lmerAnova.ts:159 | anovaOfFit | w | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 50 | src/models/lmerTest.ts:566 | lmerContest | w | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 51 | src/models/mixedBoot.ts:338 | bootInterval | EXTREME_ORDER_WARNING | 警告文字列・定数・動的 builder。完成文の型をカタログ化 |
| 52 | src/models/mixedConfint.ts:635 | confintLmerImpl | w | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 53 | src/models/mixedConfint.ts:762 | confintGlmer | w | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 54 | src/models/mixedPredict.ts:466 | predictModel | SE_WARNING | 警告文字列・定数・動的 builder。完成文の型をカタログ化 |
| 55 | src/models/mle.ts:152 | mle | w | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 56 | src/models/modelMatrix.ts:420 | design | w | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 57 | src/models/modelMatrix.ts:421 | design | w | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 58 | src/models/rmst2.ts:467 | rmst2 | INVALID_STATUS | 警告文字列・定数・動的 builder。完成文の型をカタログ化 |
| 59 | src/models/rq.ts:761 | rqFit | NONUNIQUE | 警告文字列・定数・動的 builder。完成文の型をカタログ化 |
| 60 | src/models/step.ts:409 | addWarnings | m | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 61 | src/models/step.ts:478 | dropRows | m | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 62 | src/models/survival.ts:843 | survfitArrays | INFINITE_RMEAN | 警告文字列・定数・動的 builder。完成文の型をカタログ化 |
| 63 | src/models/survivalFormula.ts:136 | survValues | INVALID_STATUS | 警告文字列・定数・動的 builder。完成文の型をカタログ化 |
| 64 | src/htest/effectSize.ts:118 | standardizedDifference | TWO_VALUES_WARNING | 警告文字列・定数・動的 builder。完成文の型をカタログ化 |
| 65 | src/htest/effectSize.ts:119 | standardizedDifference | NA_WARNING | 警告文字列・定数・動的 builder。完成文の型をカタログ化 |
| 66 | src/htest/mcreg.ts:1152 | mcreg | noConvergence | 警告文字列・定数・動的 builder。完成文の型をカタログ化 |
| 67 | src/htest/mcreg.ts:1196 | mcreg | noConvergence | 警告文字列・定数・動的 builder。完成文の型をカタログ化 |
| 68 | src/htest/multiclassRoc.ts:142 | multiclassRoc | m | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 69 | src/htest/pairwise.ts:247 | pairwiseWilcoxTest | w | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 70 | src/htest/pairwise.ts:312 | pairwisePropTest | w | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 71 | src/htest/polycor.ts:517 | polychor | removedWarning | 警告文字列・定数・動的 builder。完成文の型をカタログ化 |
| 72 | src/htest/polycor.ts:523 | polychor | removedWarning | 警告文字列・定数・動的 builder。完成文の型をカタログ化 |
| 73 | src/htest/polycor.ts:560 | polychor | inadmissibleWarning | 警告文字列・定数・動的 builder。完成文の型をカタログ化 |
| 74 | src/htest/polycor.ts:685 | polyserial | inadmissibleWarning | 警告文字列・定数・動的 builder。完成文の型をカタログ化 |
| 75 | src/htest/rocTest.ts:505 | rocTest | m | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 76 | src/htest/rocVar.ts:673 | twoCurves | m | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 77 | src/htest/tTOST.ts:448 | tostCore | SMD_NOTE | 警告文字列・定数・動的 builder。完成文の型をカタログ化 |
| 78 | src/htest/tTOST.ts:449 | tostCore | ZERO_NOTE | 警告文字列・定数・動的 builder。完成文の型をカタログ化 |
| 79 | src/htest/tTOST.ts:471 | tostCore | MET_NOTE | 警告文字列・定数・動的 builder。完成文の型をカタログ化 |
| 80 | src/htest/testFormula.ts:53 | plainTerms | w | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 81 | src/htest/tostExtra.ts:210 | logTOST | metNote | 警告文字列・定数・動的 builder。完成文の型をカタログ化 |
| 82 | src/htest/tostExtra.ts:488 | wilcoxTOST | w | 伝播・集約変数。ここ自体は新しい警告文を定義しない |
| 83 | src/htest/tostExtra.ts:872 | bootTTOSTCore | MET_NOTE | 警告文字列・定数・動的 builder。完成文の型をカタログ化 |
| 84 | src/htest/tostExtra.ts:876 | bootTTOSTCore | EXTREME_NOTE | 警告文字列・定数・動的 builder。完成文の型をカタログ化 |
| 85 | src/htest/trendTests.ts:345 | jonckheereTest | TIES | 警告文字列・定数・動的 builder。完成文の型をカタログ化 |
| 86 | src/htest/trendTests.ts:347 | jonckheereTest | NOT_EXACT | 警告文字列・定数・動的 builder。完成文の型をカタログ化 |
| 87 | src/htest/williams.ts:245 | williamsTest | ratioWarning | 警告文字列・定数・動的 builder。完成文の型をカタログ化 |
| 88 | src/descriptive/qcc.ts:578 | fitQcc | GEOM_WARNING | 警告文字列・定数・動的 builder。完成文の型をカタログ化 |

## 付録 A2. メッセージを保持・生成する識別子

| symbol | occurrences | observed source sites |
|---|---:|---|
| COARSE | 1 | src/multivariate/classIntervals.ts:444 |
| EXTREME_NOTE | 1 | src/htest/tostExtra.ts:876 |
| EXTREME_ORDER_WARNING | 1 | src/models/mixedBoot.ts:338 |
| GEOM_WARNING | 1 | src/descriptive/qcc.ts:578 |
| GROUPED_ENFORCED | 2 | src/models/glmnet.ts:1374, src/models/glmnet.ts:1523 |
| inadmissibleWarning | 2 | src/htest/polycor.ts:560, src/htest/polycor.ts:685 |
| INFINITE_RMEAN | 1 | src/models/survival.ts:843 |
| INVALID_STATUS | 2 | src/models/rmst2.ts:467, src/models/survivalFormula.ts:136 |
| message | 1 | src/models/clm.ts:661 |
| MET_NOTE | 2 | src/htest/tTOST.ts:471, src/htest/tostExtra.ts:872 |
| metNote | 1 | src/htest/tostExtra.ts:210 |
| NA_WARNING | 1 | src/htest/effectSize.ts:119 |
| NO_OVERDISPERSION | 1 | src/models/glmNb.ts:796 |
| NO_SIGMA | 1 | src/models/emmeans.ts:1380 |
| noConvergence | 2 | src/htest/mcreg.ts:1152, src/htest/mcreg.ts:1196 |
| NONUNIQUE | 1 | src/models/rq.ts:761 |
| NOT_CONVERGED | 1 | src/causal/weightit.ts:405 |
| NOT_EXACT | 1 | src/htest/trendTests.ts:347 |
| pastPmax | 2 | src/models/glmnet.ts:771, src/models/glmnet.ts:1157 |
| PERFECT_FIT | 1 | src/models/lm.ts:214 |
| RANK_DEFICIENT | 1 | src/causal/mediate.ts:514 |
| ratioWarning | 1 | src/htest/williams.ts:245 |
| RECYCLE | 1 | src/models/emmeans.ts:1385 |
| removedWarning | 2 | src/htest/polycor.ts:517, src/htest/polycor.ts:523 |
| SE_WARNING | 1 | src/models/mixedPredict.ts:466 |
| SEPARATION_WARNING | 1 | src/models/glmer.ts:708 |
| SMD_NOTE | 1 | src/htest/tTOST.ts:448 |
| TIES | 1 | src/htest/trendTests.ts:345 |
| TWO_VALUES_WARNING | 1 | src/htest/effectSize.ts:118 |
| VCOV_FALLBACK | 1 | src/models/glmer.ts:716 |
| WRONG_UTF8 | 3 | src/io/haven.ts:483, src/io/haven.ts:610, src/io/haven.ts:733 |
| ZERO_NOTE | 1 | src/htest/tTOST.ts:449 |


## 付録 A3. 32識別子の定義元・出力形

付録A2の発生箇所に加え、定義または文字列生成箇所を確認した。行番号は土台コミットのソースに対するもの。

| symbol | 定義・生成元 | 出力形と監査上の注意 |
|---|---|---|
| COARSE | src/multivariate/classIntervals.ts:466 | 固定文 |
| EXTREME_NOTE | src/htest/tostExtra.ts:610 | 固定文。EXTREME_ORDER_WARNING と完全一致 |
| EXTREME_ORDER_WARNING | src/models/mixedBoot.ts:311 | 固定文。EXTREME_NOTE と同じカタログIDへ統合 |
| GEOM_WARNING | src/descriptive/qcc.ts:496 | 固定文 |
| GROUPED_ENFORCED | src/models/glmnet.ts:576 | 固定文 |
| inadmissibleWarning | src/htest/polycor.ts:416 | rho の符号に応じて 0.9999 / -0.9999 を出す builder。元 rho は文面に入らない |
| INFINITE_RMEAN | src/models/survival.ts:537 | 固定文 |
| INVALID_STATUS | src/internal/eventCode.ts:17 | 固定文。rmst2 / survivalFormula から共有 |
| message | src/models/clm.ts:566-661 | code -1 の勾配値・iteration limit suffix、code -3 の固定文。code 1 の警告は relativeNotMet による別の2つのliteralであり、この message 変数ではない。warnings.ts:146 の汎用引数とも別 |
| MET_NOTE | src/htest/tTOST.ts:179 | 固定文。tostExtra.ts:205 の metNote と完全一致 |
| metNote | src/htest/tostExtra.ts:205 | 固定文。MET_NOTE と同じカタログIDへ統合 |
| NA_WARNING | src/htest/effectSize.ts:82 | 固定文 |
| NO_OVERDISPERSION | src/models/glmNb.ts:104 | 固定文 |
| NO_SIGMA | src/models/emmeans.ts:1370 | 固定文。改行を保持 |
| noConvergence | src/htest/mcreg.ts:1144 | iterMax を埋める整数 placeholder |
| NONUNIQUE | src/models/rq.ts:922 | 固定文 |
| NOT_CONVERGED | src/causal/weightit.ts:285 | method別 object。glm/cbps/ipt/ebal の4文を別々に登録 |
| NOT_EXACT | src/htest/trendTests.ts:227 | 固定文。改行・先頭空白を保持 |
| pastPmax | src/models/glmnet.ts:716/1122 で保持、732/1129 で代入。builder は pmaxWarning:587 | error code・pmax・lambda indexを含む完成文。code と index の整合も検査し、翻訳層では算出し直さない |
| PERFECT_FIT | src/models/lm.ts:188 | 固定文 |
| RANK_DEFICIENT | src/causal/mediate.ts:502 | 固定文 |
| ratioWarning | src/htest/williams.ts:198 | formatR 済み ratio と dose index を埋める。2つの改行を保持 |
| RECYCLE | src/models/emmeans.ts:1384 | 固定文 |
| removedWarning | src/htest/polycor.ts:130 | count k と row/column を受けるbuilder。k=1の単数形とk>1の複数形を検証 |
| SE_WARNING | src/models/mixedPredict.ts:118 | 固定文 |
| SEPARATION_WARNING | src/models/glmer.ts:859 | 固定文 |
| SMD_NOTE | src/htest/tTOST.ts:178 | 固定文 |
| TIES | src/htest/trendTests.ts:228 | 固定文。NOT_EXACT と似るが末尾句読点等が異なるため別ID |
| TWO_VALUES_WARNING | src/htest/effectSize.ts:84 | 固定文。改行と2文字の先頭空白を保持 |
| VCOV_FALLBACK | src/models/glmer.ts:221 | 固定文。改行を保持 |
| WRONG_UTF8 | src/io/haven.ts:446 | 固定文。readSas/readSav/readDta の3箇所で共有 |
| ZERO_NOTE | src/htest/tTOST.ts:177 | 固定文 |

動的 builder の placeholder は、翻訳時に数値を再計算せず、完成英文から元の文字列値を捕捉する。特に pastPmax の error code は lambda index から算出済みの値をそのまま保持し、翻訳層で算出し直さない。NOT_CONVERGED は4 method の文を同一テンプレートに無理に押し込まない。上記の重複2組は同じ原文なので1 IDにまとめ、TIES/NOT_EXACT は別IDとする。


## 付録 A4. 伝播・集約44件の上流

以下の44件は、その行で新しい警告文を作るのではなく、既存の結果/ヘルパーから受け取った warnings を統合する。カタログcoverageでは、その行に別IDを割り当てず、上流のメッセージ生成元へ結びつける。src/models/formulaExpr.ts の warnOnce(ctx, w) は汎用sink引数であり、発生源ではない。

| file:line | 受け取り元 | 追跡先・扱い |
|---|---|---|
| src/causal/mediate.ts:412 | vcovHC(...).warnings | HC3共分散推定のwarning。vcovHC側の生成文へ対応 |
| src/multivariate/lda.ts:399 | levelsKeyWarnings(...) | levels/data key検査helperの返却文へ対応 |
| src/optim/constrOptim.ts:139 | optim(...).warnings | 内側optimの警告を外側へ伝播 |
| src/optim/optim.ts:747 | optimizeWarned(...).warnings | Brent/optimize helperの警告をoptim結果へ伝播 |
| src/meta/metaextra.ts:172 | overall.warnings と subgroup fits.warnings | 各MetaResultの警告を順序保持で集約 |
| src/meta/rmaGlmm.ts:237 | esc.warnings | escalc helperの警告 |
| src/meta/rmaGlmm.ts:242 | info.warnings | buildDesign helperの警告 |
| src/meta/rmaGlmm.ts:445 | glmer fit.warnings | 内側glmerの警告 |
| src/meta/rmaGlmm.ts:477 | glmer fit.warnings | 内側glmerの警告 |
| src/meta/rmaGlmm.ts:509 | glmer fit.warnings | 内側glmerの警告 |
| src/meta/rmaMh.ts:235 | esc.warnings | escalc helperの警告 |
| src/meta/rmaMv.ts:1033 | built.warnings | buildDesign helperの警告 |
| src/models/bradleyterry.ts:316 | g.warnings | 内側glm fitの警告 |
| src/models/bradleyterry.ts:349 | g.warnings | sigma=0でglm fitへ戻る経路の警告 |
| src/models/coxme.ts:808 | f.warnings | 先行fitの警告を Coxme の Warnings に移送 |
| src/models/formulaExpr.ts:262 | warnOnce(ctx, w) の引数 | 汎用sink。呼び出し側で作られた文を追加するだけ |
| src/models/gee.ts:839 | startFit.warnings | 初期glm fitの警告 |
| src/models/gee.ts:841 | levelsKeyWarnings(...) | levels/data key検査helperの返却文 |
| src/models/glm.ts:951 | fitModel の earlier 引数 | formula/上位fitから渡された既存警告 |
| src/models/glm.ts:964 | nullWarnings.list | null deviance用IRLS fitの警告 |
| src/models/glmAnova.ts:88 | refit の own.list | 各部分モデルのrefit警告 |
| src/models/glmAnova.ts:261 | summaryWarnings.list | glmDispersion の要約時警告 |
| src/models/glmNb.ts:794 | base.warnings | base glm fitの警告。FIRST_FIT_WARNINGを除いて継承 |
| src/models/glmer.ts:698 | s.warnings | glmerStructure/response preparation側の警告 |
| src/models/glmer.ts:699 | r.warnings | 内側fit/optimizer側の警告 |
| src/models/glmerStructure.ts:162 | s.warnings | family/response preparation側の警告 |
| src/models/glmnet.ts:1361 | sub.warnings | multinomial fold fitの警告 |
| src/models/glmnet.ts:1500 | sub.warnings | scalar fold fitの警告 |
| src/models/lmerAnova.ts:159 | lmerSatterthwaite(...).warnings | Satterthwaite計算helperの警告 |
| src/models/lmerTest.ts:566 | lmerSatterthwaite(...).warnings | Satterthwaite計算helperの警告 |
| src/models/mixedConfint.ts:635 | bootMerLmer(...).warnings | bootstrap失敗warningのうち所定prefixを伝播 |
| src/models/mixedConfint.ts:762 | bootMerGlmer(...).warnings | bootstrap失敗warningのうち所定prefixを伝播 |
| src/models/mle.ts:152 | optim(...).warnings | 内側optimの警告 |
| src/models/modelMatrix.ts:420 | evaluated.warnings | formula expression evaluatorの警告 |
| src/models/modelMatrix.ts:421 | keyWarnings | levels/contrast key検査helperの警告 |
| src/models/step.ts:409 | fit.warnings | model selection中のfit警告。lmのsummary専用warningは仕様に従い除外 |
| src/models/step.ts:478 | refit の w.list | 変数除外後のglm refit警告 |
| src/htest/multiclassRoc.ts:142 | roc(...).warnings | 各pairwise ROC fitの警告 |
| src/htest/pairwise.ts:247 | wilcoxTest(...).warnings | 各pairのWilcoxon test警告 |
| src/htest/pairwise.ts:312 | propTest(...).warnings | 各pairのproportion test警告 |
| src/htest/rocTest.ts:505 | r1.warnings | 比較対象ROC fitの警告 |
| src/htest/rocVar.ts:673 | varRoc/covRoc(...).warnings | ROC分散・共分散helperの警告 |
| src/htest/testFormula.ts:53 | evaluateCalls(...).warnings | formula expression evaluatorの警告 |
| src/htest/tostExtra.ts:488 | nhst.warnings | 内側Wilcoxon testの警告 |

上流helperのwarningを集約するだけの行はカタログに二重登録しない。helper自身のliteral/template/constant/factoryがinventory内にある場合は、その生成元IDを付ける。外部の固定fixtureや内部helperの返却文でinventoryに生成元が見つからない場合は、runtime collectorで実文を採取して未登録として扱い、生成元の追加監査を行う。
