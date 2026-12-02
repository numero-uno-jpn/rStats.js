## 1. src のコード

調べ方: 生成されたオプションのキーの一覧 (`*_KEYS`)・結果の型の宣言・`throw` の種類を機械的に集計し、疑わしいものは
`dist/` を Node で呼んで確かめた。`tsc --noUnusedLocals --noUnusedParameters` で使われていないものを拾った。

### 1.1 規則違反 (CONTRIBUTING の設計の規則)

| # | 重さ | 場所 | 内容 | 直し方の案 | 互換性 |
|---|---|---|---|---|---|
| S1 | 中 | `src/models/gee.ts:733` `geeSummary`、`src/models/rlm.ts:919` `rlmSummary`、`:941` `rlmVcov` | オプションの型が `Record<string, never>` で `checkOptions` がなく、**未知のキーを黙って無視する** (`geeSummary(fit, { foo: 1 })` がエラーにならないことを確かめた)。規則は「未知のキーは RangeError」。`scripts/option-keys.mjs` がこの型を拾わないので、`test/unknownOptions.test.ts` の「全関数に検査がある」も通ってしまう | 3 つに `checkOptions(options, [], name)` を入れ、option-keys.mjs が `Record<string, never>` も扱うようにする | 例外を投げるようになる (README の Versioning では「値を返していた入力でエラー」は major。ただし規則違反の修正なので patch と見る余地あり。**要判断**) |
| S2 | 中 | 結果の型 (下に一覧) | README・CONTRIBUTING は「すべての検定・モデル・当てはめは `warnings` を返す」と書くが、**`warnings` のない結果がある**。実際に確かめたもの: `lm` の行列の形 (式の形にはある)、`metagen`、`arima`、`ets`、`acf`、`stl`、`cancor`、`sammon`、`multinomSummary`。機械的な候補は 112 型 (検定・モデル・当てはめでない純粋な計算も含む): meta の MetaResult・NetmetaResult・TrimfillResult、timeseries の ArimaResult・EtsResult・StlResult・HoltWintersResult・ArResult、multivariate の CancorResult・SammonResult・IsoMDSResult・PrincompResult、causal の BalTabResult・SimSlopesResult、multinom・betareg・tobit・gee の要約など | R が警告を出しうるもの (収束しない、NaN が出る等) から `warnings: string[]` を足す (足すのは minor)。純粋な計算 (svd、eigen など) は対象外と文書に書く | 足すだけなら互換 |
| S3 | 低 | エラーの型 | 規則では「範囲外の値・存在しない列・未知の選択肢は RangeError、型の誤りは TypeError」だが、`Error` で投げているものがある: `nls.ts:1058` (method must be 'profile' or 'wald')、`nls.ts:1067` (unknown parameter)、`nlsFormula.ts:226` (unknown variable)、`survreg.ts:599` (unknown stratum)、`rocTest.ts:482` (must be numeric)、`formula.ts:495` (invalid power)、`mixedSimulate.ts:167/207` (seed is not a valid integer)。`Error` の「must be / invalid / unknown / not supported」は 33 か所 (うち「not supported」は Error で妥当なものもある) | 1 つずつ規則に照らして RangeError/TypeError に | **エラーの型の変更は major** (README)。報告だけ |
| S4 | 低 | 結果のフィールド名 | README は「結果は camelCase のフィールド」だが、R の名前をそのまま使うものがある: `survdiff` の `pvalue` (`pValue` の別名あり)、`ranktest` の `pval` (別名なし)、`factanal` の `STATISTIC`・`dof`・`PVAL`、`cuminc` の検定の `stat`。ほかは `pValue` (90 か所以上) | camelCase の別名 (`pValue`、`statistic`、`df`) を足し、元の名前は残す | 別名の追加は互換 (minor) |

| S9 | 低 | `src/models/survreg.ts:79` `SurvregOptions.confLevel`、`confintRma` の内部の定数 (`digits`・`ci.null`・`lb.sign`・`ub.sign`・`tau2.min`) | `survreg` は `confLevel` を受け付けるが使わない (結果に区間がない。TSDoc の作業で判明)。`confintRma` には読まれない定数がある | `confLevel` は「受け付けるが効かない」ことを差異に記録するか、外す (外すのは major)。定数は消す | 外すなら major |

### 1.2 読みやすさ・保守

| # | 重さ | 場所 | 内容 | 直し方の案 |
|---|---|---|---|---|
| S5 | 中 | `src/models/survreg.ts`、`src/models/metaAnalysis.ts`、`src/models/rmst2.ts`、`src/multivariate/sammon.ts` (と ca.ts・mjca.ts の一部) | 空白を詰めた書き方 (`if((type as string)==="counting")throw new Error(...)`、1 行 200 字超が 167 行) で、ほかのファイルと書き方が違い読みにくい (外注した時期のもの) | 整形ツール (prettier 等) をこの数ファイルだけに通す。値は変わらないので fixture で確かめられる |
| S6 | 低 | 未使用のコード | `tsc --noUnusedLocals --noUnusedParameters` で 59 件: 使われない import (`effectSize.ts` の `lgamma`、`lmerHypotheses.ts` の `pt`)、使われない関数 (`rocTest.ts` の `aucOf`、`sampleSize.ts` の `dbinom1`、`nls.ts` の `differentiateNls`、`gee.ts` の `isOptionsObject`)、使われない変数 (`frailty.ts` の `fixedDf`、`nls.ts` の `warnings`・`nuisanceNames`、`glmnet.ts` の `nullEta`、`rmaGlmm.ts` の `llv` など) | 消す。`nls.ts:516` の `warnings` は「集めて返していない警告」の可能性があるので中身を確かめてから |
| S7 | 低 | 同じ補助関数の複製 | 内部の `solve` が 6 ファイル (armaTools・ppr・weightit・nls など。どれも部分ピボット選択はある)、`median` 5、`cholSolve` 3、`dot` 4、`zeros` 4、`inverse` 3、`mul` 5 | `src/internal/` の共通の関数にまとめる (値が変わらないことを fixture で確かめる) |
| S8 | 低 | 大きなファイル | 1000 行を超えるファイルが 11 (emmeans.ts 1690、coxph.ts 1601、timeROC.ts 1507、glm.ts 1458 など) | 急がない。触るときに分ける |

### 1.3 問題なし (確かめたこと)

- オプション名: 同じ意味で名前が違うもの (`level`/`confLevel`/`confidenceLevel`、`nsim`/`nSim`/`bootN`/`B`、`alpha`/`sigLevel`、
  `maxit`/`iterMax`、`tol`/`eps`) は、どれも R の引数名を camelCase にしたもの (規則どおり)。
- `TODO`・`FIXME` はない。`any` は 7 か所だけ。`console` の出力はない。非決定的なのは `setSeed` 前の乱数の初期化だけ (R と同じ)。
- 内部用の名前 (`__clmmLogLikAt` など) は entries から export されていない。
