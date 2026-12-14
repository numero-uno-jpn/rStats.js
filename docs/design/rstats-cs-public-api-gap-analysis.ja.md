# 公開 API 仕様カバレッジ初回ギャップ分析

基準 package: `@numero-uno-jpn/rstats@1.44.3`
current rStats-CS catalog: 86 draft contracts（7 hypothesis / 60 distributions / 18 descriptive / 1 GLM）
latest inventory workflow: run `49207418159`
inventory commit: `08b72a291e92b7fb327e76a4243aba8a1a3ce099`
調査日: 2026-12-14

## 1. 集計結果

<badge color="warning">仕様カバレッジ未完了</badge>

| 指標 | 実測値 |
|---|---:|
| package entry points | 18（root + 17 subpaths） |
| export path entries | 3,265 |
| distinct resolved symbols | 2,026 |
| callable function export paths | 1,500 |
| distinct callable function symbols | 923 |
| function contract と実装 source/symbol/name が一致 | 86 |
| 未収録の distinct functions | 837 |
| 未収録 function export paths | 1,328 |
| non-function export paths | 1,765 |
| distinct non-function type exports | 1,103 |
| common-types registry | 188 |
| type exports referenced by function signatures | 1,002 |
| type exports referenced only by other public types | 2 |
| standalone public type exports | 99 |
| orphan function contracts | 0 |
| 複数の公開経路を持つ symbol | 1,223 |

Function contracts は86個すべてが公開関数に対応した。一方、1つの関数が root と subpath の両方で公開されるため、仕様対応済みの export path は172件となる。未収録関数は distinct symbol で837件、公開経路単位では1,328件である。

non-function export はこの時点ではすべて未分類・未契約の gap として扱っている。1,103型すべてに独立した型仕様が必要と決めたわけではない。関数契約内の引数・戻り値・options record で説明済みの補助型と、独立した公開型契約が必要な型を次段階で区別する。

## 2. 未収録関数の領域別内訳

以下は distinct function symbol 数。root と専用 subpath の重複は1件に集約している。

| Subpath / area | 未収録関数 |
|---|---:|
| `./tests` | 280 |
| `./distributions` | 66 |
| `./timeseries` | 101 |
| `./regression` | 91 |
| `./descriptive` | 53 |
| `./linalg` | 42 |
| `./multivariate` | 30 |
| `./plot` | 29 |
| `./special` | 25 |
| `./smoothing` | 25 |
| `./mixed` | 23 |
| `./numerics` | 19 |
| `./causal` | 13 |
| `./io` | 13 |
| `./emmeans` | 12 |
| `./format` | 6 |
| `./locales` | 6 |
| cross-cutting | 3 |
| **合計** | **837** |

cross-cutting の3関数は複数の専用 subpath から公開される `lowess`、`setWarningHandler`、`supsmu`。

## 3. non-function type export の内訳

こちらも distinct symbol 数であり、公開経路の重複は集約している。

| Subpath / area | 型 export |
|---|---:|
| `./tests` | 472 |
| `./regression` | 152 |
| `./descriptive` | 74 |
| `./multivariate` | 68 |
| `./timeseries` | 65 |
| `./mixed` | 48 |
| `./distributions` | 36 |
| `./causal` | 30 |
| `./linalg` | 29 |
| `./numerics` | 27 |
| `./smoothing` | 27 |
| `./emmeans` | 23 |
| `./io` | 19 |
| `./plot` | 18 |
| cross-cutting | 8 |
| `./format` | 4 |
| `./special` | 3 |
| **合計** | **1,103** |

inventory 上の kind は interface 930、type alias 173。参照依存グラフによる分類では、1,002型が公開関数の引数・戻り値等の signature から参照され、2型が他の公開型からのみ参照され、99型は他の公開 API 型から参照されない standalone export だった。root と専用 subpath の両方に現れるものが多いため、export path 数をそのまま型数として扱わない。

型 export ごとに、型文字列、union / intersection、array / tuple、property 名・optional・readonly・property type、index signature、call / construct signature を静的に抽出した。これは TypeScript 宣言の形状情報であり、言語中立の意味契約や統計的意味の説明そのものではない。

## 4. 推奨する仕様追加順

1. **仮説検定・検定周辺（tests）**: 280関数。検定統計量、帰無仮説、片側/両側、自由度、p値、区間、欠損値の扱いを明示する。
2. **分布関数・乱数（distributions）**: 66関数。density/CDF/quantile/random の役割を分け、tail/log、support、非心・離散・端点を確認する。
3. **時系列（timeseries）**: 101関数。モデル推定、予測、フィルタ、診断、変換を分けて契約化する。
4. **回帰・モデル（regression / mixed）**: 合計114関数。推定量、リンク、尤度、標準誤差、区間、予測、収束・警告を overload ごとに確認する。
5. **記述統計・線形代数・多変量**: 125関数。入力形状、欠損値、行列規約、退化条件、返却形状を整備する。
6. **plot / smoothing / special / numerics**: 98関数。統計計算本体と可視化用データ・数値補助を区別する。
7. **causal / io / emmeans / format / locales**: 50関数。領域固有の意味と入出力・表示契約を整備する。

この順は初期の backlog 優先順位であり、実装・テストの存在、関数の依存関係、利用者への影響を見て調整する。

## 5. 実行結果と限界

- GitHub Actions run 49207418159 で `npm ci`、inventory / report 生成、bootstrap validation、Ajv の function schema / regression probes まで成功し、artifact が生成された。
- その run では `check-exports.mjs` の重複変数宣言による構文エラーが残ったため、export signature check / expression validation は未完了。重複宣言は後続 commit で修正し、run 49207565974 で再検証中。
- Workflow 全体は coverage gate でも失敗する。これは既知の gap（未収録関数・未契約 type export）が残るための意図した fail-closed である。
- `covered-shape` は実装 source/symbol/name と overload 数の一致だけを示し、統計的意味の完全性を示さない。
- type dependency graph は追加済み。引き続き、型 export の構造と既存 common-types registry / function contracts の対応を人間がレビューし、supporting type と独立した公開型契約を確定する必要がある。
- runtime export parity、継承 class members、namespace の再帰的 member tree は inventory の未対応範囲である。
- 仕様の内容・数値的正しさ・テストによる裏付けは、この集計だけでは確認していない。

## 6. 次の作業

- 1,002型の function-signature dependencies を既存 common-types registry / function contracts と対応付け、supporting options / result type / standalone public type の契約方針を確定する。
- 840関数の未収録 backlog を implementation source・area・overload 単位で分割し、優先領域から仕様を追加する。
- coverage report の distinct symbol 集計と entry-point 別内訳を恒久化し、署名一致・意味仕様・証拠状態を別々に判定する。
- class / namespace / runtime exports の対象範囲を確定し、未解決 export をゼロにする。
