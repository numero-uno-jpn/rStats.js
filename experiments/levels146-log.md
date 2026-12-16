# 1.46.0 段階 (a): `levels` (2 値・多値) — 作業の記録

設計書: briefs/levels/design-a-levels.ja.md (ユーザー承認済み、決定はすべて推奨どおり)。監査: briefs/levels/audit.md・
order-audit.md。作業ブランチ dev/levels-1.46 (手元だけ、worktree .claude/worktrees/levels146、土台 cc2c03438)。
R は公開の関数を呼んで出力を見るだけ (クリーンルーム)。スクリプトと出力は experiments/levels146/。

## 2026-12-16 — エージェント (1.46.0 a)

### 区切り 1: src/internal/levels.ts と modelFrame

- 1.45.1 で levels.ts (levelText・numberLevels) がすでにあったので、新しいファイルは作らず同じファイルに足した:
  `levelKey` (R の as.character の規則: 数は 15 桁、論理値は "TRUE"/"FALSE"、文字はそのまま、欠測は null・undefined・NaN と
  levels を当てるときの ""), `levelList` (並びの検査)、`applyLevels`、`levelsOf`、`checkLevelsKeys`、`binaryLevels`、
  `orderedLevels`、エラーの型 `LevelsError` (RangeError の子、`messageId` と `params`)、公開の型 `LevelValue`・`LevelsOption`。
- modelFrame の値の照合を `levelKey` に替えた (値は今と同じ文字)。与えた並びも `levelKey` で文字にする (前は String: 数の
  0.1+0.2 は "0.30000000000000004"、true は "true" で、値と合わなかった)。並びにない値を欠測にする所に
  `// TODO(1.46.0 b): dataUsage notInLevels`。
- 試験 test/levels146Core.test.ts (10 件)。

### 区切り 2a: 生存時間 (配列と式)

- 配列: survfit・survdiff (`status`・`group`)、coxph・survfitCoxph (`status`)、survreg (`event`、right と left だけ。interval の
  符号は固定なのでエラー)。入口で `checkLevelsKeys` (鍵の綴りの誤りはエラー) → `eventStatusLevels` (levels があれば
  `binaryLevels`、なければ今の Surv() の読み方) → 群は `orderedLevels` の並びで `levelComparator`。
  survfitCoxph は CoxphOptions を継承して `levels` が選択肢に入ったので、同じく `status` を受けた (設計書の表にはない。
  Choice A1: 受ける)。
- 式: formulaExpr の EvalContext に `levels` を足し、columnValue が並びを与えた列を factor (並びにない値と "" は欠測) に
  する。survFrame は Surv の事象の列 (列名そのものの時だけ) を 2 値 [打ち切り, 事象] に (2 つでなければエラー)、strata・
  cluster・frailty・survfit の群もこの ctx で読む。設計 (design) の factor には modelFrame の given levels で渡す。
  coxph・survreg・survfit・coxme の式と survSplit (事象の列だけ) に `levels`。
- probe 01-survival: R の `Surv(time, st == "dead") ~ factor(g, levels = c("c","a","b"))` と一致 (survfit・survdiff・coxph・
  survreg の配列と式、strata の名前と並び)。式で並びにない値 ("lost" 2 行) は R の `factor(st, levels=) == "dead"` と同じく行を
  落とす (n 18、係数・loglik 一致)。空の水準を並べた survfit・survdiff は R も空の群を落とす (rStats.js も同じ)。
- coxme は levels の結果が 0/1 の結果と同一 (R との差 fixef 1.8e-4・loglik -17.094 vs -17.098 は levels と関係なく前から
  ある最適化の差。記録だけ)。
- 生成器: option-keys.mjs --write は問題なし。**外れ**: na-normalize.mjs (書き込み) を流したら、触っていない free1way・
  timeROC・solve・clogit・rmst2・survfitCoxph まで変わった (土台がもともと生成器とずれている)。触っていないファイルは
  元に戻した。型を広げた status (survfit・survdiff・coxph) の `naNumbers(status)` は生成器の規則どおり消えたまま (null は
  eventStatus と levelKey が欠測として読むので挙動は同じ)。以後 na-normalize は流さない。
- coxph の式の鍵の手書きの一覧 (COXPH_FORMULA_KEYS) に levels を足した。
- modelMatrix・glmer・lmer・clm・clmm・multinom・polr・rq・lda・naiveBayes・xtabs・loglin・balTab などの `levels` の型を
  `LevelsOption` に広げた (区切り 4 の先取り。式の経路は modelFrame が数・論理値を文字にする)。直接並びを読む所は
  `givenLevelTexts` (xtabs・balTab・naiveBayes) か String (loglin: 値を String で照合する関数なので意味を保つ)。
- 試験 test/levels146Binary.test.ts (生存時間 7 件)、関係する既存の試験 43 ファイル 1094 件は通過。

### 区切り 2b: 残りの 2 値の関数

- rmst2 (`status`・`arm`)、survivalROC (`status`)、clogit (`y`: 再帰の呼び出しには levels を渡さない)、glm の行列と svyglm
  (`y`、binomial・quasibinomial だけ。共通の `binomialLevels`)、glmnet・cvGlmnet (`y`: binomial は 2 つ、multinomial は
  クラスの並び。欠測の y は今と同じく R のエラー)、geeglm (式: 応答の列、binomial だけ、ちょうど 2 つ。説明変数の factor
  にも効く)、btm、match・weightit・balTab・trimWeights (`tr`・`treat`)、cochranQTest (`y`、選択肢の引数を新しく足した)、
  ssizeCT・powerCT・ssizeEpi・powerEpi・numDEpi (`pilot.status`・`pilot.group`・`pilot.x1`・`pilot.failureFlag`。選択肢の
  型 `SurvivalPilotOptions` を新しく)。
- probe 02-binary: glm (factor(y, levels) の両向き、quasibinomial)、svyglm、glmnet binomial (classnames "yes" "no")、
  multinomial のクラスの並び (mid hi lo)、clogit (`case == "case"`) は R と一致。glmnet の切片は 1.45.1 で記録した定数の
  ずれのまま (中心化して 2e-3 で一致)。
- **R との違い**: geeglm は factor の応答で R が止まる ("NA/NaN/Inf in 'y'")。rStats.js は levels で 0/1 にして glm と同じく
  受ける (R の 0/1 の応答の結果と一致)。差異の DB に r-fails で記録する (区切り 5)。
- **Choice B1 (btm)**: btm の既存の `levels` は選手の並びの配列 (鍵なし)。設計書の表は鍵 `outcome` だが、配列の形を変えずに
  足すため、`levels` を「配列 = 選手 (今まで)」か「オブジェクト `{ players?, outcome? }`」の和の型にした。推奨: このまま。
- **Choice B2 (balTab)**: 既存の `levels` は共変量の名前が鍵。鍵 `tr` を処置に当て、共変量にも `tr` があればエラー
  (あいまい)。推奨: このまま。
- **Choice B3**: ssize などの数の形 (pilot でない) の選択肢にも `levels` の鍵が生成器の都合で通る (位置ごとに鍵をまとめる
  ため)。無視される。推奨: 今は記録だけ。
- rmst2・survivalROC・match・weightit・balTab・trimWeights・btm・cochranQTest・pilot の関数は「0/1 に直したデータ」が照合する
  R の形なので、levels の結果が rStats.js の 0/1 の結果 (fixture で R と照合済み) と同一であることを試験にした。
- 試験 test/levels146Binary.test.ts (16 件)、関係する既存の試験 38 ファイル 314 件は通過。
