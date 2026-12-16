# 1.46.0 (c)・(d) 仕様側の作業報告

## 区切り A — 仕組み (2026-12-16)

- 回答した check: なし (初回 push)。
- 語彙: `data-role` と `data-scale` を共通 semantic type に追加。欄の `dataRole` / `acceptedScales`、formula overload の `columnRoles`、data 由来 map key の `role`、condition の `preflight` / `preflightUnsupported` を schema に追加。
- 仕組み: `apply-overlays.mjs` は role / preflight overlays を契約へ写し、condition は `index` と完全一致する `when` の両方で照合。schema / cross-reference の bootstrap 検査を追加。build-ui-metadata は semantic role / scales / columnRoles / preflight conditions を伝播。
- DSL: `lib/preflight-expr.mjs` に限定構文の parser / evaluator、`verify-preflight.mjs` に trigger・base-call 照合のレポート枠を追加。A の時点では式の verified 化は行わない。
- 代表 overlay: tTest / coxph / glm の formula 列 role と levels map key role。欄への付与数 0 (columnRoles 7、mapKey role 5)、未判定欄は全件レビュー前のため未集計。判定式 0、unsupported 0。
- Choice: Q1 — 初版の selector は formula-side / formula-term-column / 許可 call の位置引数に限定。複合式・変換式は未分類とする (推奨)。汎用 formula parser は誤った列割当てを生むため採用しない。
- クリーンルーム確認: R / R パッケージ / GPL ソースは参照せず、契約・TSDoc の記述だけを根拠にした。関数本体・ソース抜粋は参照していない。

## 区切り A — check-1 対応 (2026-12-16)

- 回答した check: **check-1**。指摘 4 点を反映。
- UI metadata schema: `$defs.columnRole.provenance` に `llm` / `human` / `verified` を追加し、出所を保持できるようにした。
- scaffold 順序: `apply-overlays.mjs` は overload の既存 `provenance` を最後に再配置し、写した直後の `scaffold --check` と鍵順を一致させる。
- 空 overlay: `verify-preflight.mjs` は preflight overlay directory がない場合を 0 件として扱う。
- 直接入力 role: coxph の配列 overload `sig-01` に `time` / `status` / `x` の dataRole・acceptedScales を根拠付きで追加。
- 判定例: coxph の重み非有限・confLevel 範囲外に pending 式を追加。start/stop の行単位比較は初版 DSL で表せないため `requires-computation` として明示。
- 自己試験: `test-preflight-expr.mjs` に許可式、拒否式、欠測による undecided の直接実行試験を追加。
- 件数 (今回の代表例): 直接 role 3 欄、columnRoles 既存 7、mapKey role 既存 5。preflight 式 2、unsupported 1。未判定の全体数は区切り A の対象外。
- 検査: JSON 形式と変更内容の組み立てを確認。Node 実行、`spec:validate`、`spec:ui-metadata`、`scaffold --check` はこの環境から実行していないため、check-1 の再検査結果は未確認。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照せず、入口指示書、設計書、当該 repo の契約・TSDoc・入力一覧のみを根拠にした。関数本体・ソース抜粋は参照していない。

## 区切り A — check-2 対応 (2026-12-16)

- 回答した check: **check-2**。残る 2 点と追加要望 1 点を反映。
- scaffold の鍵順: `apply-overlays.mjs` の semantic 欄は、値を維持したまま scaffold と同様に provenance を最後へ移し、内部鍵も整列する。
- Choice Q2: **採用** — 未指定の optional 入力は既定値があれば適用し、既定値もない入力が `requires` にあれば条件を false とする。入力が明示されているのに adapter 等で値を読めない場合だけ unknown とする。他案は未指定も unknown とする方式だが、未指定 option に由来する誤警告を生むため採らない。
- 評価器と verifier: `evaluatePreflightExpression` に `requires` の存在判定を追加。verifier は contract の option default を補い、明示的な undefined と未指定を区別する。coxph の confLevel は 0.95、weights 未指定は条件 false となる。
- baseline の不足: overload に適合する base call が 0 件の場合は `noBaselineCalls` として独立集計し、failures JSON に `no-baseline-call-for-overload` を記録。評価値 null/unknown と混同しない。
- 自己試験: optional input 未指定、既定値、明示的に読めない値の 3 状態を追加。
- 件数: check-2 時点の代表条件は式 2、unsupported 1。check-2 で報告された 2 件は、trigger 真かつ baseline 偽になる設計。再実行結果は未取得のため verified 件数は未確定。baseline call 不足は新しい独立カウンタ。
- 検査: この実行環境では Node/npm を起動できず、`scaffold --check`・`spec:validate`・自己試験・verifier の再実行は未確認。check-2 の通過報告を受けて修正したが、再検査を通過したとは主張しない。
- クリーンルーム確認: R・R パッケージ・GPL ソースを参照せず、入口指示書、設計書、契約・TSDoc、check-2 の検査結果のみを根拠にした。関数本体・ソース抜粋は参照していない。

## 区切り A — check-3 対応 (2026-12-16)

- 回答した check: **check-3**。残っていた pending の鍵順を修正。
- `apply-overlays.mjs`: semantic 欄の整形時に `pending` を一度除外し、節固有の鍵 → 名前順の `provenance` → 重複除去・名前順の `pending` の順に再構築する。pending がない節には鍵を追加しない。
- 検査: check-3 で報告された scaffold 差分は coxph の選択肢 1 件のみ。修正後の実行結果は未取得であり、clean とは断定しない。
- 区切り A はユーザーの check-3 指示に基づき修正完了として扱い、区切り B に進む。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照せず、入口指示書、設計書、契約・TSDoc、入力一覧、check-3 の結果のみを根拠にした。関数本体・ソース抜粋は参照していない。

## 区切り B — causal-1 (2026-12-16)

- 対象: `inputs/causal-1.json`。13 関数・overload の引数と選択肢を確認し、根拠が明記された 8 関数に付与。
- 付与: **19 欄**。balTab (tr, covariates, options.weights)、johnsonNeyman (options.pred / modx)、mediate (options.treat / mediator / covariates)、moderatedMediation (options.moderator / treat / mediator)、simSlopes (options.pred / modx)、sobelTest (options.treat / mediator)、tableOneSmd (x / group)、trimWeights (両 overload の options.treat)。
- 未判定: 5 関数 (matchWeights、match、mediationMonteCarlo、weightSummary、weightit) と、根拠の記述が不十分な欄。型や関数名だけからは補完しない。
- 根拠: 各欄の契約・TSDoc の説明に基づく `evidence` を overlay に記録。data-frame 全体やモデル object は列そのものではないため role を付けていない。
- 検査: overlay の apply / schema validate / scaffold check はこの環境では実行していない。ユーザー側の検査結果を待つ。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照せず、入力一覧と当該 repo の契約・TSDoc の説明のみを根拠にした。関数本体・ソース抜粋は参照していない。

## 区切り B — descriptive-1 (2026-12-16)

- 対象: `inputs/descriptive-1.json` (72 関数)。根拠が明示された数値サンプル・応答・予測子・群・重み・度数入力に限定して付与。
- 付与: **42 欄**。numeric sample / observations は continuous response、lowess の x/y は predictor/response、density・weightedMean の重みは weight、medianChart の values/groups は response/group、paretoChart の category frequencies は count frequency、qccGroups の sample identifier は group とした。
- 未判定: その他の関数・欄。data frame 全体、変換・整形用の列指定、単なる数値設定、説明が空の欄は推測で分類していない。
- 検査: apply / schema validate / scaffold check は未実行。overlay の JSON 構造は取得後に parse し、重複関数エントリを統合した。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照せず、入力一覧と当該 repo の契約・TSDoc の説明のみを根拠にした。関数本体・ソース抜粋は参照していない。

## 区切り B — hypothesis-tests-1 (2026-12-16)

- 対象: `inputs/hypothesis-tests-1.json`。説明に明記されたサンプル、応答・予測子、時間、イベント、群、共変量、重み、度数・成功数・失敗数、subject / cluster を抽出。
- 付与: **66 欄 / 31 関数**。各欄の `evidence` に入力説明をそのまま根拠として保持。overload ごとの違いは分けて記録。
- 未判定: 入力説明がない欄、モデル object、式・data-frame 全体、統計量・設定値など。単語や関数名だけでの分類は行っていない。
- 検査: overlay は入力一覧の記述から生成。apply / schema validate / scaffold check は未実行のため、反映後の整合性は未確認。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照せず、入力一覧と当該 repo の契約・TSDoc の説明のみを根拠にした。関数本体・ソース抜粋は参照していない。

## 区切り B — hypothesis-tests-2 (2026-12-16)

- 対象: `inputs/hypothesis-tests-2.json`。記述に明示された観測サンプル、群、重み、共変量、度数・成功数・失敗数、時間・イベント等を overload ごとに分類。
- 付与: **38 欄 / 27 関数**。各欄に根拠説明を保持。
- 未判定: その他の入力欄。モデル・検定設定・統計量・効果量など、観測データそのものと確認できない項目は除外。
- 検査: apply / schema validate / scaffold check は未実行。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照せず、入力一覧と当該 repo の契約・TSDoc の説明のみを根拠にした。関数本体・ソース抜粋は参照していない。

## 区切り B — hypothesis-tests-3 (2026-12-16)

- 対象: `inputs/hypothesis-tests-3.json`。説明に明記された観測値・群・重み・共変量・時間・イベント・度数等のみを対象にした。
- 付与: **20 欄 / 14 関数**。overload 単位で根拠を記録。
- 未判定: その他の関数・欄。モデル object、推定結果、メタ解析の効果量・標準誤差、統計設定などはデータ列として扱っていない。
- 検査: apply / schema validate / scaffold check は未実行。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照せず、入力一覧と当該 repo の契約・TSDoc の説明のみを根拠にした。関数本体・ソース抜粋は参照していない。

## 区切り B — hypothesis-tests-4 (2026-12-16)

- 対象: `inputs/hypothesis-tests-4.json`。説明文に明示されたサンプル・群・重み・共変量・成功数・失敗数・度数・時間・イベント等を抽出。
- 付与: **30 欄 / 15 関数**。根拠説明を各 overlay 欄に保持。
- 未判定: その他の関数・欄。検出力・標本サイズ計算の設定値、モデル object、推定結果等は除外。
- 検査: apply / schema validate / scaffold check は未実行。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照せず、入力一覧と当該 repo の契約・TSDoc の説明のみを根拠にした。関数本体・ソース抜粋は参照していない。

## 区切り B — hypothesis-tests-5 (2026-12-16)

- 対象: `inputs/hypothesis-tests-5.json`。説明に明示された生存時間・イベント・群・重み・共変量・サンプル・度数等を対象にした。
- 付与: **41 欄 / 19 関数**。根拠説明を各 overlay 欄に保持。
- 未判定: その他の関数・欄。survival model / fitted model、予測・残差の出力、検定オプション等は入力データ列として扱っていない。
- 検査: apply / schema validate / scaffold check は未実行。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照せず、入力一覧と当該 repo の契約・TSDoc の説明のみを根拠にした。関数本体・ソース抜粋は参照していない。

## 区切り B — models-1 (2026-12-16)

- 対象: `inputs/models-1.json` (69 関数)。入力説明にデータの意味が明示された欄だけを抽出。
- 付与: **9 欄 / 6 関数**。数値応答・予測子、共変量、重み、群などの根拠を保存。
- 未判定: それ以外の 63 関数と残る欄。fit / model object、formula data-frame、係数・推定値・診断結果などは列役割を直接割り当てていない。
- 検査: apply / schema validate / scaffold check は未実行。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照せず、入力一覧と当該 repo の契約・TSDoc の説明のみを根拠にした。関数本体・ソース抜粋は参照していない。

## 区切り B — timeseries-1 (2026-12-16)

- 対象: `inputs/timeseries-1.json` (95 関数)。明示された時系列観測・数値系列・予測誤差・応答ベクトル・予測子行列を対象にした。
- 付与: **51 欄 / 47 関数**。系列の観測値は continuous response、回帰入力は predictor / response として根拠文を保持。
- 未判定: その他の関数・欄。モデル object、予測 horizon、季節周期、係数・フィルタ設定などは対象外。
- 検査: apply / schema validate / scaffold check は未実行。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照せず、入力一覧と当該 repo の契約・TSDoc の説明のみを根拠にした。関数本体・ソース抜粋は参照していない。

## 区切り B — timeseries-2 (2026-12-16)

- 対象: `inputs/timeseries-2.json` (7 関数)。時系列観測として明示された入力のみ付与。
- 付与: **5 欄 / 5 関数**。すべて continuous response。
- 未判定: 残りの関数・欄。fit object、filter coefficient、診断設定などは除外。
- 検査: apply / schema validate / scaffold check は未実行。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照せず、入力一覧と当該 repo の契約・TSDoc の説明のみを根拠にした。関数本体・ソース抜粋は参照していない。

## 区切り B — multivariate-1 / smoothing-1 (2026-12-16)

- 対象: `inputs/multivariate-1.json` (30 関数) と `inputs/smoothing-1.json` (25 関数)。
- 付与: multivariate **6 欄 / 3 関数** (値・予測子・クラス群)、smoothing **12 欄 / 8 関数** (predictor / response)。各欄に入力説明を根拠として保存。
- 未判定: その他の関数・欄。data frame / matrix の全体、fit object、式、距離・分割設定などは列役割を断定していない。
- 検査: apply / schema validate / scaffold check は未実行。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照せず、入力一覧と当該 repo の契約・TSDoc の説明のみを根拠にした。関数本体・ソース抜粋は参照していない。

## 区切り B — mixed-1 (2026-12-16)

- 対象: `inputs/mixed-1.json` (23 関数)。
- 付与: **6 項目 / 4 関数**。lmer の formula response / predictor、clmm・coxme・glmer の明示された case / prior weights、glmer の offset を根拠付きで記録。
- 未判定: その他の関数・欄。data frame 全体、fit object、random-effect grouping term など、selector で安全に列を特定できないものは付与していない。
- 参照整合性: descriptive-1 overlay の function file / overload ID を入力一覧と照合し、quantile の 2 overload を明示的に補った。
- 検査: apply / schema validate / scaffold check は未実行。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照せず、入力一覧と当該 repo の契約・TSDoc の説明のみを根拠にした。関数本体・ソース抜粋は参照していない。

## 区切り B — models-2 (2026-12-16)

- 対象: `inputs/models-2.json` (23 関数)。
- 付与: **17 項目 / 16 関数**。非線形モデルの predictor / time 入力、rlm・rq の明示された observation / prior weights、tobit formula の response / predictor selector を記録。
- 未判定: その他の関数・欄。data-frame 全体やモデル・係数・曲線パラメータは列役割として扱っていない。
- 検査: apply / schema validate / scaffold check は未実行。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照せず、入力一覧と当該 repo の契約・TSDoc の説明のみを根拠にした。関数本体・ソース抜粋は参照していない。

## 区切り B — distributions-1 (2026-12-16)

- 対象: `inputs/distributions-1.json` (95 関数)。
- 付与: **1 欄 / 1 関数**。入力説明に度数データであることが明記された欄を frequency / count とした。
- 未判定: その他の欄。確率・分位点・検定統計量・標本サイズなど、データ列とは異なる引数は対象外。
- 検査: apply / schema validate / scaffold check は未実行。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照せず、入力一覧と当該 repo の契約・TSDoc の説明のみを根拠にした。関数本体・ソース抜粋は参照していない。

## 区切り B — plot-1 / 対象外入力群の確認 (2026-12-16)

- `inputs/plot-1.json`: densityPlotData の観測重み **1 欄**を weight / continuous として追加。
- `distributions-2` は乱数生成数・生成分布のパラメータ、`emmeans-1` は推定周辺平均の method / contrast / adjustment、`format-1` と `locales-1` は表示・言語、`io-1` は読み込み・列構成、`numerics-1` は数値計算の制御、`special-1` は特殊関数の入力であり、確認した記述からデータ列の役割を一意に付けられる欄は見つからなかった。推測で role を付けず未判定扱いとする。
- `linalg-1` は汎用の行列・ベクトル演算入力で、応答・予測子等の分析上の役割が契約説明から特定できないため付与しない。
- 検査: apply / schema validate / scaffold check は未実行。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照せず、入力一覧と当該 repo の契約・TSDoc の説明のみを根拠にした。関数本体・ソース抜粋は参照していない。

## 区切り B — 現時点の参照監査 (2026-12-16)

- ここまで作成した roles overlays は 16 ファイル。入力一覧に対する function / file / overload / argument / option の参照照合を実施し、確認対象で不一致は解消した。
- B は全 923 関数の完了ではなく継続中。未処理の分野・shard、および説明不足で未判定にした欄が残る。各 overlay の適用・schema validate・scaffold check は未実行であり、検査済みとは主張しない。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照せず、入口指示書、設計書、入力一覧と当該 repo の契約・TSDoc の説明のみを根拠にした。関数本体・ソース抜粋は参照していない。

## 区切り B — check-4 対応・完了 (2026-12-16)

- 回答した check: **check-4**。overload の `pending` 順序、式 overload 44 件、roles overlay のない 8 入力 shard を処理。
- `apply-overlays.mjs`: overload の `columnRoles` を節固有の鍵の後、`provenance`・`pending` の前に再配置。`pending` は重複を除き名前順で最後に置く。check-4 の coxph の scaffold 差分に対応。
- 式 overload: 未設定だった **44 overload 全て**に selector を追加。単純な左辺・右辺、`Surv()` の時間・イベント引数、`strata()` など、契約説明で特定できる列に限定。式 overload は既存 5 件と合わせ **49/49 件**に columnRoles を持つ。
- 合計: 役割・尺度の欄 **728** (check-4 で適用検査済み)、columnRoles **97 selector** (既存 11 + 今回 86)、mapKey の `role` **38** (既存 5 + 今回 33)。今回の追加は 44 overload / 86 selector / 33 mapKey role。
- 未判定: **12 箇所**。式の列対応 8 件 — aggregate の左辺、manova / glmer の `cbind` 応答、survSplit / naiveBayes の `.`、clmm / coxme / glmer のランダム効果グループ。mapKey の役割が一意でない 4 件 — coxph / survreg の「factor or strata」、multinom の「response or factor」、naiveBayes の「class or categorical column」。`emmipData` の `by` は参照グリッド因子でデータ列ではないため `columnRoles` の対象外に修正。
- roles overlay のない 8 shard: distributions-2 (乱数生成数・分布パラメータ)、emmeans-1 (推定・対比等の設定)、format-1 (表示形式)、io-1 (入出力形式・列構成)、linalg-1 (汎用行列・ベクトル演算)、locales-1 (言語・地域設定)、numerics-1 (数値計算制御)、special-1 (特殊関数の引数)。いずれも分析データ列の役割を明示する入力欄がなく、空 overlay は作成していない。
- 検査: check-4 では roleFields 728、schema / metadata / verifier は通過し、scaffold は coxph の overload 1 件のみ差分。今回の追加分について Node/npm の再実行はできていないため、schema・apply・scaffold の再検査は次の check で確認する。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照せず、入口指示書、設計書、入力 JSON、契約・TSDoc の説明と check-4 の結果のみを根拠にした。関数本体・ソース抜粋は参照していない。

## 区切り C — causal-1 (2026-12-16)

- 対象: `conditions/causal-1.json` の 11 関数・**48 条件**。すべての条件に disposition を付与し、未処理を残していない。
- 式: **25 件**を限定 DSL の式として `status: "pending"` で記録。長さ不一致、有限性、正整数、範囲、選択肢値の比較など、呼び出し前に値から決まる条件に限定した。
- 未対応: **23 件**を `preflightUnsupported` に記録。理由別内訳は choice-validation 7、requires-fit 4、requires-computation 5、unsupported-structure 6、data-unavailable 1。条件により form validator が既に扱うもの、モデル適合・distinct 値計算・任意列の走査が必要なものを明示した。
- 検証: trigger は実行していない。式の status はすべて pending のままで、verified へ変更していない。apply / schema / verifier の実行結果は未取得であり、次の check で確認する。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照せず、設計書、条件入力 JSON、既存の DSL 実装・検証スクリプト、契約の公開記述のみを根拠にした。trigger を実行せず、関数本体・ソース抜粋も参照していない。

## 区切り C — descriptive-1 (2026-12-16)

- 対象: `conditions/descriptive-1.json` の 55 関数・**181 条件**。全条件に式または未対応理由を割り当てた。
- 式: **68 件**を限定 DSL の `status: "pending"` として記録。長さ、有限性、整数性、数値範囲、option の相互条件など、値だけで判定できる条件に限定。
- 未対応: **113 件**。理由別内訳は choice-validation 22、requires-fit 8、requires-computation 16、unsupported-structure 63、data-unavailable 4。列・行列の動的走査、distinct / sorted / complete-case 判定、fit / chart 内部状態などを必要とする条件は式にしていない。
- 参照監査: 全 181 件の `index` と `when` を条件入力に照合。全 expression の `requires` と overload ID も入力 shard に照合し、不一致・参照欠落なし。
- 検証: trigger は実行せず、式はすべて pending。apply / schema / verifier の実行結果は未取得。
- 区切り C 累計: **229 / 2597 条件**を処理 (式 93、未対応 136)。未対応理由の累計は choice-validation 29、requires-fit 12、requires-computation 21、unsupported-structure 69、data-unavailable 5。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照せず、設計書、条件・入力 JSON、既存 DSL 実装と公開契約の記述のみを根拠にした。trigger は実行せず、関数本体・ソース抜粋も参照していない。

## 区切り C — hypothesis-tests-1 (2026-12-16)

- 対象: `conditions/hypothesis-tests-1.json` の 63 関数・**296 条件**。既存の coxph 3 条件を保持し、重複を除いて全条件を一意に収録。
- 式: **88 件**を `status: "pending"` で追加・保持。長さ、有限性、整数性、確率・信頼水準の範囲、count の大小など、入力値のみで判定可能なものに限定。
- 未対応: **208 件**。内訳は choice-validation 46、requires-fit 17、requires-computation 36、unsupported-structure 108、data-unavailable 1。表・行列形状、モデル内部、完全ケース数、distinct 値、データ依存の選択などを必要とする条件を含む。
- 参照監査: 条件入力との index / when の一致と重複なしを確認。対応する入力 shard がない 8 関数 (epiSssupc, epsilonSquared, escalc, esH, esW1, esW2, etaSquared, extractAIC) は式を推測せず、すべて未対応として記録。入力 shard がある関数では overload ID と requires path の欠落なし。3 shard 合計 181 expression の DSL 構文解析エラーなし。
- 検証: trigger は実行せず、式はすべて pending。実際の trigger / baseline 対照を行う verifier、schema、apply は未実行。
- 区切り C 累計: **525 / 2597 条件**を処理 (式 181、未対応 344)。未対応理由の累計は choice-validation 75、requires-fit 29、requires-computation 57、unsupported-structure 177、data-unavailable 6。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照せず、条件・入力 JSON、設計書、既存 DSL 実装と公開契約の記述のみを根拠にした。trigger は実行せず、関数本体・ソース抜粋も参照していない。

## 区切り C — hypothesis-tests-2 (2026-12-16)

- 対象: `conditions/hypothesis-tests-2.json` の 73 関数・**284 条件**。全条件に式または未対応理由を割り当てた。
- 式: **29 件**を `status: "pending"` として記録。有限性、数値範囲、整数性、長さの比較など、契約入力と固定パスで確かめられる条件に限定。
- 未対応: **255 件**。内訳は choice-validation 55、requires-fit 10、requires-computation 42、unsupported-structure 146、data-unavailable 2。
- 参照監査: 全 284 件の `index` / `when` を条件入力に照合。29 expression の overload ID と requires path の欠落なし。trigger は実行していない。
- 検証: 式は pending のまま。実際の trigger / baseline 対照を行う verifier、schema、apply は未実行。
- 区切り C 累計: **809 / 2597 条件**を処理 (式 210、未対応 599)。未対応理由の累計は choice-validation 130、requires-fit 39、requires-computation 99、unsupported-structure 323、data-unavailable 8。
- クリーンルーム確認: R・R パッケージ・GPL ソースは参照せず、条件・入力 JSON、設計書、既存 DSL 実装と公開契約の記述のみを根拠にした。trigger は実行せず、関数本体・ソース抜粋も参照していない。

## 区切り C — check-5 対応・述語 Q3 (2026-12-16)

- 回答した check: **check-5**。spec:validate の formula overload 判定 2 件、verifier の外れ 30 件を確認。
- validate.mjs: 説明文に formula の語がなくても、同じ overload に id=formula と type=data-frame があれば式 overload と認める。emmipData の columnRoles は削除。式は参照グリッド因子を指定し、データ列を指定しないため対象外。
- 評価器: null の等値比較、optional の未指定値、scalar の length、nested numeric matrix の allFinite を扱う。自己試験を追加。
- Choice Q3: 純粋な述語を 5 個追加 — sameLength(a, b)、allLess(a, b)、countDistinct(x)、allMissing(x)、anyDuplicated(x)。任意コード実行・動的 property access は追加していない。
- check-5 の 30 件: no-baseline-call 4 件は指示どおり式を保持。baseline-undetermined 4 件は null 比較、未指定値、scalar length、matrix の再帰走査を修正。trigger/baseline mismatch 22 件は 8 件を式修正、14 件を unsupported に変更 (trigger のない条件、fit 依存、NaN と Infinity の区別不能、型検査等)。
- Q3 で式にできた既存条件: この段階で確認した既存 5 overlay では、5 述語を新たに適用できると根拠をもって確認できた条件はまだない (0 件)。次の shard で条件・trigger を照合しながら適用する。
- 検査: この接続から Node/npm を実行できないため、自己試験・spec:validate・verifier の再実行は未確認。ユーザー側の再検査を前提にする。
- クリーンルーム確認: R / R パッケージ / GPL ソースは参照せず、条件・入力 JSON、契約・TSDoc、設計書と check-5 の検査出力だけを根拠にした。関数本体・ソース抜粋は参照していない。

## 区切り C — format-1 (2026-12-16)

- 対象: conditions/format-1.json の全 18 条件。すべてに preflightUnsupported を付与し、未処理を残していない。
- disposition: 入力検証で扱える選択肢・型は choice-validation、モデル / reference grid 依存は requires-fit、ファイルや動的列の参照は data-unavailable、配列・行列形状は unsupported-structure、数値計算依存は requires-computation とした。
- 式: 今回は、入力と baseline の対応を固定パスで安全に特定できないため新規式を推測していない。
- 検証: 条件の index / when を保持。Node/npm の実行は未確認。
- クリーンルーム確認: R / R パッケージ / GPL ソースは参照せず、条件・入力 JSON と公開契約の記述のみを根拠にした。関数本体・ソース抜粋は参照していない。

## 区切り C — io-1 (2026-12-16)

- 対象: conditions/io-1.json の全 22 条件。すべてに preflightUnsupported を付与し、未処理を残していない。
- disposition: 入力検証で扱える選択肢・型は choice-validation、モデル / reference grid 依存は requires-fit、ファイルや動的列の参照は data-unavailable、配列・行列形状は unsupported-structure、数値計算依存は requires-computation とした。
- 式: 今回は、入力と baseline の対応を固定パスで安全に特定できないため新規式を推測していない。
- 検証: 条件の index / when を保持。Node/npm の実行は未確認。
- クリーンルーム確認: R / R パッケージ / GPL ソースは参照せず、条件・入力 JSON と公開契約の記述のみを根拠にした。関数本体・ソース抜粋は参照していない。

## 区切り C — emmeans-1 (2026-12-16)

- 対象: 9 関数・27 条件。全条件に disposition を付与。
- 未対応: fit / reference grid 依存は requires-fit、finite option validation は choice-validation、formula・interaction・nested-factor の解析は unsupported-structure とした。
- 式: 固定パスで完結し、baseline との対照を安全に確認できる式は見当たらず、推測で追加していない。
- 検証: index / when を入力 shard と保持。Node/npm の再実行は未確認。
- クリーンルーム確認: R / R パッケージ / GPL ソースは参照せず、条件・入力 JSON と公開契約のみを根拠にした。関数本体・ソース抜粋は参照していない。

## Choice Q3 — 既存条件への述語適用 (2026-12-16)

- 追加述語を既存条件へ適用: countDistinct 3 件 (match / tableOneSmd / weightit)、allMissing 1 件 (ecdf)、anyDuplicated 2 件 (cut / aovEz)。計 **6 条件**を unsupported から pending expression に変更。
- sameLength / allLess は次の shard の長さ・行単位条件を確認して適用する。動的列名や行列内部の shape を固定パスと誤認しない。
- 述語の件数は実装可能と判断した条件数であり、verified 件数ではない。trigger / baseline の再検証後にのみ verified となる。

## 区切り C — distributions-1 (2026-12-16)

- 対象: 107 関数・183 条件。全条件に式または preflightUnsupported を付与。
- 式: 2 件を pending として追加。うち Choice Q3 の述語を含むものは 2 件中、sameLength / countDistinct / allMissing / anyDuplicated を適用した。
- 未対応: 181 件。未検証 trigger は data-unavailable、option validator で扱える条件は choice-validation、fit 依存は requires-fit、計算依存は requires-computation、その他の構造依存は unsupported-structure とした。
- 検証: index / when を入力 shard と照合して保持。Node/npm / baseline verifier の再実行は未確認。
- クリーンルーム確認: R / R パッケージ / GPL ソースは参照せず、条件・入力 JSON、公開契約・TSDoc の記述のみを根拠にした。関数本体・ソース抜粋は参照していない。

## 区切り C — hypothesis-tests-4 (2026-12-16)

- 対象: 53 関数・273 条件。全条件に式または preflightUnsupported を付与。
- 式: 5 件を pending として追加。うち Choice Q3 の述語を含むものは 5 件中、sameLength / countDistinct / allMissing / anyDuplicated を適用した。
- 未対応: 268 件。未検証 trigger は data-unavailable、option validator で扱える条件は choice-validation、fit 依存は requires-fit、計算依存は requires-computation、その他の構造依存は unsupported-structure とした。
- 検証: index / when を入力 shard と照合して保持。Node/npm / baseline verifier の再実行は未確認。
- クリーンルーム確認: R / R パッケージ / GPL ソースは参照せず、条件・入力 JSON、公開契約・TSDoc の記述のみを根拠にした。関数本体・ソース抜粋は参照していない。

## 区切り C — linalg-1 (2026-12-16)

- 対象: 33 関数・85 条件。全条件に式または preflightUnsupported を付与。
- 式: 0 件を pending として記録。sameLength / countDistinct などの Q3 述語は、固定された入力配列の関係を確認できる条件に限定した。
- 未対応: 85 件。fit 依存・数値計算・入力検証・データ列 / 構造依存を理由別に記録。
- 検証: index / when を保持。Node/npm / baseline verifier の再実行は未確認。
- クリーンルーム確認: R / R パッケージ / GPL ソースは参照せず、条件・入力 JSON と公開契約・TSDoc の記述のみを根拠にした。関数本体・ソース抜粋は参照していない。

## 区切り C — mixed-1 (2026-12-16)

- 対象: 21 関数・79 条件。全条件に式または preflightUnsupported を付与。
- 式: 0 件を pending として記録。sameLength / countDistinct などの Q3 述語は、固定された入力配列の関係を確認できる条件に限定した。
- 未対応: 79 件。fit 依存・数値計算・入力検証・データ列 / 構造依存を理由別に記録。
- 検証: index / when を保持。Node/npm / baseline verifier の再実行は未確認。
- クリーンルーム確認: R / R パッケージ / GPL ソースは参照せず、条件・入力 JSON と公開契約・TSDoc の記述のみを根拠にした。関数本体・ソース抜粋は参照していない。

## 区切り C — models-1 (2026-12-16)

- 対象: 66 関数・245 条件。全条件に式または preflightUnsupported を付与。
- 式: 3 件を pending として記録。sameLength などの Q3 述語は、固定された入力配列の関係を確認できる条件に限定した。
- 未対応: 242 件。fit 依存・数値計算・入力検証・データ列 / 構造依存を理由別に記録。
- 検証: index / when を保持。Node/npm / baseline verifier の再実行は未確認。
- クリーンルーム確認: R / R パッケージ / GPL ソースは参照せず、条件・入力 JSON と公開契約・TSDoc の記述のみを根拠にした。関数本体・ソース抜粋は参照していない。

## 区切り C — models-2 (2026-12-16)

- 対象: 1 関数・7 条件。全条件に式または preflightUnsupported を付与。
- 式: 0 件を pending として記録。sameLength などの Q3 述語は、固定された入力配列の関係を確認できる条件に限定した。
- 未対応: 7 件。fit 依存・数値計算・入力検証・データ列 / 構造依存を理由別に記録。
- 検証: index / when を保持。Node/npm / baseline verifier の再実行は未確認。
- クリーンルーム確認: R / R パッケージ / GPL ソースは参照せず、条件・入力 JSON と公開契約・TSDoc の記述のみを根拠にした。関数本体・ソース抜粋は参照していない。

## 区切り C — multivariate-1 (2026-12-16)

- 対象: 28 関数・125 条件。全条件に式または preflightUnsupported を付与。
- 式: 0 件を pending として記録。sameLength などの Q3 述語は、固定された入力配列の関係を確認できる条件に限定した。
- 未対応: 125 件。fit 依存・数値計算・入力検証・データ列 / 構造依存を理由別に記録。
- 検証: index / when を保持。Node/npm / baseline verifier の再実行は未確認。
- クリーンルーム確認: R / R パッケージ / GPL ソースは参照せず、条件・入力 JSON と公開契約・TSDoc の記述のみを根拠にした。関数本体・ソース抜粋は参照していない。

## 区切り C — numerics-1 (2026-12-16)

- 対象: 17 関数・73 条件。全条件に式または preflightUnsupported を付与。
- 式: 2 件を pending として記録。sameLength などの Q3 述語は、固定された入力配列の関係を確認できる条件に限定した。
- 未対応: 71 件。fit 依存・数値計算・入力検証・データ列 / 構造依存を理由別に記録。
- 検証: index / when を保持。Node/npm / baseline verifier の再実行は未確認。
- クリーンルーム確認: R / R パッケージ / GPL ソースは参照せず、条件・入力 JSON と公開契約・TSDoc の記述のみを根拠にした。関数本体・ソース抜粋は参照していない。

## 区切り C — plot-1 (2026-12-16)

- 対象: 18 関数・41 条件。全条件に式または preflightUnsupported を付与。
- 式: 0 件を pending として記録。Q3 述語は固定パスの配列条件に限って適用した。
- 未対応: 41 件。fit 依存・数値計算・入力検証・データ列 / 構造依存を理由別に記録。
- 検証: index / when を保持。Node/npm / baseline verifier の再実行は未確認。
- クリーンルーム確認: R / R パッケージ / GPL ソースは参照せず、条件・入力 JSON と公開契約・TSDoc の記述のみを根拠にした。関数本体・ソース抜粋は参照していない。

## 区切り C — smoothing-1 (2026-12-16)

- 対象: 20 関数・73 条件。全条件に式または preflightUnsupported を付与。
- 式: 5 件を pending として記録。Q3 述語は固定パスの配列条件に限って適用した。
- 未対応: 68 件。fit 依存・数値計算・入力検証・データ列 / 構造依存を理由別に記録。
- 検証: index / when を保持。Node/npm / baseline verifier の再実行は未確認。
- クリーンルーム確認: R / R パッケージ / GPL ソースは参照せず、条件・入力 JSON と公開契約・TSDoc の記述のみを根拠にした。関数本体・ソース抜粋は参照していない。

## 区切り C — special-1 (2026-12-16)

- 対象: 5 関数・6 条件。全条件に式または preflightUnsupported を付与。
- 式: 0 件を pending として記録。Q3 述語は固定パスで読み取れる配列・長さ条件に限定した。
- 未対応: 6 件。入力検証・fit / 数値計算・データ列 / 構造依存を理由別に記録。
- 検証: index / when を保持。Node/npm / baseline verifier の再実行は未確認。
- クリーンルーム確認: R / R パッケージ / GPL ソースは参照せず、条件・入力 JSON と公開契約・TSDoc の記述のみを根拠にした。関数本体・ソース抜粋は参照していない。

## 区切り C — timeseries-1 (2026-12-16)

- 対象: 83 関数・236 条件。全条件に式または preflightUnsupported を付与。
- 式: 6 件を pending として記録。Q3 述語は固定パスで読み取れる配列・長さ条件に限定した。
- 未対応: 230 件。入力検証・fit / 数値計算・データ列 / 構造依存を理由別に記録。
- 検証: index / when を保持。Node/npm / baseline verifier の再実行は未確認。
- クリーンルーム確認: R / R パッケージ / GPL ソースは参照せず、条件・入力 JSON と公開契約・TSDoc の記述のみを根拠にした。関数本体・ソース抜粋は参照していない。

## 区切り C — Q3 の適用集計・参照修正 (2026-12-16)

- 追加述語で式にできた条件は **29 件**: sameLength 18、countDistinct 5、allMissing 4、anyDuplicated 2。allLess は実際の条件が動的列名 / 内部モデル構造に依存し、固定パスで安全に適用できる対象は 0 件だった。
- timeseries-1 の convolve は type を options.type に修正。dmTest の time 参照と kalmanForecast の内部モデル参照は、入力契約から固定パスとして確認できないため式を撤回して未対応に戻した。
- 上記 29 件は pending の式であり、verified を意味しない。

## 区切り C — hypothesis-tests-3 の記録補完・全条件 coverage audit (2026-12-16)

- 記録補完: `conditions/hypothesis-tests-3.json` は **295 条件**。31 件を pending expression、264 件を preflightUnsupported として収録済み。未対応理由は unsupported-structure 165、requires-computation 43、choice-validation 39、requires-fit 14、data-unavailable 3。
- 全 shard の現行 overlay を再集計: **19 shard / 2,597 条件**。各 shard の条件数と disposition 数は一致し、未処理・未分類は 0 件。
- 現行 disposition: **式 256 件 (pending)、未対応 2,341 件**。未対応理由は unsupported-structure 1,463、data-unavailable 290、choice-validation 285、requires-computation 160、requires-fit 143。
- この集計は現行 overlay JSON の件数監査であり、Node/npm による `apply-overlays`・schema validation・scaffold check・verifier の再実行結果ではない。pending は verified を意味しない。特に check-5 の verifier 結果はユーザー側で再実行して確認する。
- check-5 の修正内容は上記「check-5 対応」節のとおり。validate の formula/data-frame overload 判定、emmipData の columnRoles 除外、評価器の 5 述語と自己試験を現行 branch 上で確認した。
- クリーンルーム確認: R / R パッケージ / GPL ソースは参照せず、指定された条件・入力 JSON、契約・TSDoc、設計書、既存検査出力だけを根拠にした。関数本体・ソース抜粋は参照していない。

## 評価器の追加監査・修正 (2026-12-16)

- `evaluatePreflightExpression` の `requires` 処理を修正。optional path が存在しない場合は条件非適用として false、path は存在するが値が明示的に undefined の場合は unknown (undefined) とする。既存自己試験の期待値と実装が矛盾していた問題を解消。
- `anyDuplicated` を二重走査から Set を使う線形走査へ変更。NaN の重複を検出し、Object.is に合わせて +0 と -0 は別値として扱う。
- 自己試験に重複なし、NaN、符号付きゼロの境界例を追加。
- GitHub 上のソースと試験を確認した修正であり、この接続環境では Node/npm を実行できないため試験通過は未確認。ユーザー側で `node scripts/rstats-cs/test-preflight-expr.mjs` を再実行する。
- coverage audit の shard 数は **20** (19 ではない)。合計 **2,597 / 2,597**、式 256 (pending)、未対応 2,341。未対応理由: unsupported-structure 1,463、data-unavailable 290、choice-validation 285、requires-computation 160、requires-fit 143。
- クリーンルーム確認: R / R パッケージ / GPL ソースは参照せず、指定された設計書、入力 JSON、既存評価器・自己試験と検査出力のみを根拠にした。

## verifier の overload 対応監査 (2026-12-16)

- baseline 呼び出しを引数個数だけで overload に割り当てていたため、同じ arity を持つ formula / matrix 等の overload 間で、別 overload の正しい呼び出しを誤って検査する可能性があった。
- common-types.json の kind / variants / acceptedValues に基づく保守的な引数形状照合を追加。trigger と baseline の双方を overload に照合し、複数 overload に一致する曖昧な baseline call は verified 判定に使わない。
- `lib/preflight-overload.mjs` と `test-preflight-overload.mjs` を追加。samples / formula overload の区別を含む自己試験を用意。
- 明示的な undefined は unknown とする仕様に合わせ、自己試験の期待値を統一。未指定 path は optional 条件非適用として false のまま。
- 静的なコード確認のみ。Node/npm の実行結果は未取得であり、自己試験・全 verifier の再実行は未確認。
- クリーンルーム確認: R / R パッケージ / GPL ソースは参照せず、common-types.json、契約、条件入力、設計書と既存 verifier のみを根拠にした。


## 区切り C — hypothesis-tests-4 の scalar guard 拡張 (2026-12-16)

- 条件入力と overload の引数定義を照合し、固定パスで直接判定できる 5 条件を unsupported から pending expression に変更: ssizeEpiInt#1 (NaN power)、ssizeEpiInt#3 (psi の確率範囲)、ssizeEpi#2 (p の数値型)、ssizeEpi#4 (pilot form の power 範囲、sig-02)、ssizePaired2x2#0 (power の開区間)。
- isFinite は Number.isFinite と同様、数値以外を含め常に boolean を返すよう変更。これにより文字列などの非数値入力も DSL の not isFinite(path) で検出できる。非数値・NaN・Infinity・有限数の自己試験を追加。
- 今回の 5 式はすべて pending。trigger / baseline verifier の実行結果は未取得で、verified とは扱わない。Node/npm を実行できないため自己試験も未実行。
- クリーンルーム確認: 指定された条件・入力 JSON、契約の引数定義、既存 DSL と自己試験のみを参照。R / R パッケージ / GPL ソース、関数本体・ソース抜粋は参照していない。


## 区切り C — hypothesis-tests-4 の scalar guard 追加 (続き, 2026-12-16)

- 条件と overload の入力定義を再照合し、さらに 4 条件を pending expression に変更: smoothRoc#3 (bw の正・有限性)、smoothRoc#4 (adjust の有限性)、smoothRoc#6 (method の null)、ssizeCT#6 (power の数値・有限性)。
- いずれも固定パスで判定できる条件に限定し、optional option は requires に指定して未指定時に誤警告しないようにした。smoothRoc の method の選択肢検査や、計算・データ形状依存条件は変更していない。
- 4 式は pending。trigger / baseline の再検証と Node/npm 自己試験は未実行。
- クリーンルーム確認: 条件・入力 JSON、公開契約・TSDoc、DSL のみを参照。R / R パッケージ / GPL ソース、関数本体・ソース抜粋は参照していない。


## 区切り C — timeseries-1 の scalar guard 拡張 (2026-12-16)

- 条件入力と単一 overload の引数定義を照合し、固定パスで表せる **22 条件**を unsupported から pending expression に変更: arima0 (frequency 2)、boxTest (lag)、cpgram (frequency)、forecastFromArima (h)、fourier (K と frequency)、kalmanForecast (nAhead / mod.h)、kpssStatistic (lag 3)、ma (order 2)、nsdiffs (frequency 2)、predictAr (nAhead 2)、predictArima (nAhead)、predictHoltWinters (nAhead)、seasonaldummy (frequency)、specTaper (p)、supsmu (span)。
- NaN / 非数値の判定は更新済みの isFinite を使用。各 optional path は requires に列挙し、未指定時は条件非適用となるようにした。配列・モデル状態・系列長・オプション名の検査は、固定パスで表せないものを残した。
- 今回の 22 式は pending。trigger / baseline verifier と Node/npm 自己試験は未実行であり、verified とは扱わない。
- クリーンルーム確認: 条件・入力 JSON、公開契約・TSDoc、DSL のみを参照。R / R パッケージ / GPL ソース、関数本体・ソース抜粋は参照していない。


## 区切り C — distributions-1 の scalar / vector guard 拡張 (2026-12-16)

- 入力定義と overload を照合し、固定パスで表現できる **10 条件**を pending expression に変更: mvrnorm#4 (Sigma の有限性)、mvrnorm#6 (tol の有限性・null)、pbvnorm#1 (rho の有限性)、pmvt#0 (df の非負・有限性)、psmirnov#1 (sizes の整数・非負有限性)、qbirthday#0 (prob の範囲・有限性)、qmvt#0 (df の有限性)、qsmirnov#1/#2 (sizes の正値・整数性)、rWishart#2 (n の非負性)。
- 既存の allFinite / allInteger / allNonNegativeFinite / countNonZero / length / isFinite と単純比較だけを使用。行列の固有値、次元整合、分布計算、選択肢検査は対象外として維持。
- 今回の 10 式は pending。trigger / baseline verifier と Node/npm 自己試験は未実行であり、verified とは扱わない。
- クリーンルーム確認: 条件・入力 JSON、公開契約・TSDoc、DSL のみを参照。R / R パッケージ / GPL ソース、関数本体・ソース抜粋は参照していない。


## 区切り C — 全 20 shard の最新 coverage audit (2026-12-16)

- 全 20 shard の overlay を再集計。**2,597 / 2,597 条件**に disposition があり、未処理・未分類は 0 件。
- 最新 disposition: **pending expression 587 件、preflightUnsupported 2,010 件**。未対応理由: choice-validation 498、unsupported-structure 1,040、data-unavailable 172、requires-computation 158、requires-fit 142。
- 直前の audit (expression 256 / unsupported 2,341) 以降、thetaMd / thetaMl 等の追加 guard と今回の hypothesis-tests-4・timeseries-1・distributions-1 の scalar guard 拡張を反映した集計。pending は verified ではない。
- overlay の JSON は GitHub 上で各 20 ファイルを parse して集計した。Node/npm による apply-overlays・schema validation・scaffold check・preflight verifier はこの接続環境では実行していないため、ユーザー側で最終検査が必要。
- クリーンルーム確認: 指定された条件・入力 JSON、契約・TSDoc、設計書、既存 DSL のみを参照。R / R パッケージ / GPL ソース、関数本体・ソース抜粋は参照していない。

## check-7 対応・全候補再監査 (2026-12-17)

- check-6 の `recheck-candidates.json` **892 件**を現行 overlay と照合。式 **444 件**、未対応 **448 件**。全件の overlay / function / index / when が一致し、未照合 0 件。
- check-7 の `recheck-2.json` **907 件**を現行 overlay と照合。式 **245 件**、未対応 **662 件**。全件が一致し、未照合 0 件。
- 追加で **74 条件**を pending expression に変更。固定パスで読める数値範囲、整数性、配列長、重複、有限性、欠測、行列要素の検査に限定した。fit / formula / 動的列 / 数値計算に依存する条件は式を推測せず未対応を維持。
- 全 20 shard の coverage: **2,597 / 2,597 条件**。pending expression **855 件**、preflightUnsupported **1,742 件**。未対応理由は choice-validation **586**、unsupported-structure **744**、data-unavailable **115**、requires-computation **168**、requires-fit **129**。
- check-7 の理由重複条件: choice-validation を除き、同一の理由文を 6 件以上に使うものは **0 件**。choice-validation に残る定型理由は通常の form/schema validator に委ねる分類として扱う。特に alternative が null の 11 条件は、関数名・条件番号を含む個別理由に修正した。
- Q3 の述語は計 6 種に整理。式中の出現回数は sameLength **34**、countDistinct **17**、allMissing **6**、anyDuplicated **4**、anyMissing **27**、anyInfinite **10**。allLess は使用 0 件のため除去した。anyMissing / anyInfinite はスカラー・ベクトル・入れ子配列を扱い、値の型から判定できない場合は unknown とする。
- Q4: DSL に二項の + / - / * / / と単項 - を実装済み。有限数どうしだけを演算し、ゼロ除算、非数値、非有限の演算結果は unknown。任意コード実行はなく、演算子の優先順位と境界例の自己試験を追加した。
- Q5: verifier は式の parse error を `reason: "parse-error"` として記録し、`parseErrors` に加算したうえで次の条件へ続行する実装を確認した。
- 指摘された 3 件: acf2Ar#2 は添字アクセスを DSL 外として個別理由付き unsupported を維持。fourier#4 は `options.K > options.frequency / 2` として四則演算で表現。tsoutliers#0 は overload に存在する `options.frequency` を参照する式へ修正。
- すべての新規式は `status: "pending"`。この接続では Node/npm を実行できないため、自己試験、`spec:validate`、`apply-overlays`、scaffold、verifier の実行通過は主張しない。静的な JSON / path / index / when 照合のみを実施した。
- クリーンルーム確認: R / R パッケージ / GPL ソース、関数本体・ソース抜粋は参照せず、指定された条件・入力 JSON、公開契約・TSDoc、DSL 実装と検査資料のみを根拠にした。


## 理由・分類の厳格再監査 (2026-12-17、最終集計)

この節の数値は上記の過去集計をすべて supersede する。現行の全 20 shard の overlay を再読込して集計した。

- Coverage: **2,597 / 2,597 条件**に disposition がある。pending expression **950 件**、preflightUnsupported **1,647 件**、missing **0 件**。950 件はすべて `status: "pending"` であり、verified とは扱わない。
- 未対応理由の内訳: `unsupported-structure` **631**、`choice-validation` **610**、`data-unavailable` **110**、`requires-computation` **168**、`requires-fit` **128**。
- 定型理由監査: check-7 の基準どおり、`choice-validation` を除き、同一の理由文を 6 件以上に使った条件は **0 件**。旧定型文 "condition-specific relationship or structure described here" の残存も **0 件**。構造・計算・fit 依存の未対応理由は、対象の値・必要な検査・固定パス DSL で扱えない理由を条件ごとに記述した。
- 分類監査: 有限の method / type / flag 選択肢、必須引数、オブジェクト形状の検査は `choice-validation` に整理。行列寸法、式・列の動的解決、配列要素間の対応、fit 内部状態、反復計算・固有値・多項式根などは、入力検証と混同せず `unsupported-structure` / `requires-fit` / `requires-computation` に残した。未指定呼び出し例の有無だけを理由に `data-unavailable` とする扱いはしていない。
- Q3: 追加述語は **6 種**に限定。式中の出現回数は `sameLength` **40**、`countDistinct` **19**、`allMissing` **6**、`anyDuplicated` **4**、`anyMissing` **61**、`countNonZero` **20**。`allLess` と `anyInfinite` は DSL と overlay の双方から除去し、語彙上限を守った。Infinity のみを検出する安全な scalar guard は `not isFinite(x) and not anyMissing(x)` を使用。NaN と Infinity が同じベクトル / 行列に混在したときに区別できない条件は、誤警告を避けて個別理由付き unsupported とした。
- Q2: 未指定の `undefined` は「与えていない」として扱う。null との比較では nullish として解釈し、`requires` の必須 path が未指定なら条件非適用 (false)、adapter が明示する `PREFLIGHT_UNKNOWN` は unknown のままにする自己試験を追加した。
- Q4: `+ - * /` と単項 `-` のみ。数値・有限値だけを演算し、ゼロ除算、非数値、非有限の演算結果は unknown とする。
- Q5: verifier の parse error はその条件の `reason: "parse-error"` として記録し、後続条件の検査を継続する実装を確認した。
- 候補リスト照合: `recheck-candidates.json` **892 件**は式 **503** / 未対応 **389**。`recheck-2.json` **907 件**は式 **340** / 未対応 **567**。両リストの overlay / function / index / when は全件一致し、未照合 **0 件**。recheck-2 に記録された旧 code と現行 code の差 **127 件**は、有限選択肢などの分類を改めた結果であり、現行 overlay の code を正とする。
- 追加の個別監査では、optional option の既定値、nested path、overload 制限、配列長と行数の違いを確認。例として、tsFilter の省略 method は既定の convolution として扱い、tmerge の first-call 条件は呼出し履歴を固定 path で確認できないため式を撤回した。
- 実行検証の制限: この接続環境では Node/npm を実行できないため、`node scripts/rstats-cs/test-preflight-expr.mjs`、`npm run spec:validate`、`apply-overlays`、scaffold check、`verify-preflight.mjs` の再実行・通過は主張しない。今回の件数・理由・index / when / overload / path の確認は GitHub 上の JSON とコードを用いた静的監査である。最終実行検査が済むまでは全式を pending のままとする。
- クリーンルーム確認: R / R パッケージ / GPL ソース、関数本体・ソース抜粋は参照せず、指定条件 JSON、入力定義、公開契約・TSDoc、DSL と検査資料のみを根拠にした。

## check-8 最終対応・評価器確定 (2026-12-17)

- check-8 の `recheck-3.json` **475 件**を全件 index / when で照合し、**16 件を式、459 件を個別の unsupported 理由**に分類した。未処理・未照合 **0 件**。同じ unsupported 理由文の重複は 0 件。式はすべて `pending` とし、trigger / baseline の実行検証前に verified へ変更していない。
- 新規式は固定パスで確かめられる条件だけに限定した。Q3 の最終述語は `countFinite` **2 件**、`anyGreater` **1 件**、`isGiven` **2 件**で使用。countFinite は有限数を再帰的に数え、anyGreater は同じ長さの数値配列を位置ごとに比較し、isGiven は固定パスの値が undefined 以外として与えられたかを判定する。null は「与えられた値」と扱う。
- `preflight-verification-failures.json` の外れ **59 件**を処理: `trigger-or-baseline-mismatch` **41 件**、`baseline-undetermined` **18 件**は式を撤回し、それぞれの trigger / baseline の失敗理由を記した unsupported に変更した。`no-baseline-call-for-overload` **151 件**はユーザー決定どおり維持し、verified とせず警告扱いのままにした。
- `geeglm` 条件 5 は `scale.fix` と `scale.value` がドットを含む literal key であり、`options.scale.value` は存在しない nested path であるため、誤った式を撤回して unsupported に変更した。
- 全 20 shard の最終 coverage: **2,597 / 2,597**、expression **906**、`preflightUnsupported` **1,691**、missing **0**。unsupported の理由別内訳: `choice-validation` **610**、`unsupported-structure` **661**、`requires-computation` **174**、`requires-fit` **136**、`data-unavailable` **110**。
- 評価器の語彙をここで固定した。追加述語の自己試験には、有限値数・入れ子配列・NaN / Infinity / null / 非数値、配列の要素比較・長さ不一致、given / null / undefined の境界を追加した。以後、述語の追加は行わない。
- 実行検証の制限: この接続では Node/npm を実行できないため、`node scripts/rstats-cs/test-preflight-expr.mjs`、`npm run spec:validate`、`apply-overlays`、scaffold check、`verify-preflight.mjs` の実行通過は主張しない。全 shard の JSON parse、coverage、理由 code、対象 475 件の index / when と disposition、59 件の失敗式の撤回を GitHub 上で静的監査した。最終実行結果はユーザー側の再検査で確認する。
- クリーンルーム確認: R / R パッケージ / GPL ソースおよび関数本体・ソース抜粋は参照せず、指定条件 JSON、入力定義、公開契約・TSDoc、DSL 実装・自己試験と検査資料のみを根拠にした。
