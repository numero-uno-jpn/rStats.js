# 1.46.0 段階 (a): `levels` (2 値・多値) の設計書 (下書き、2026-12-16)

監査: briefs/levels/audit.md (2 値)、briefs/levels/order-audit.md (多値の順序)。決定済みのこと: 名前は `levels`・2 値は
[0 の値, 1 の値] を両方書く・並びにない値は配列でエラー、式は R のまま (dataUsage で見せる)・1.46.0 にまとめる。

## 1. 意味

```ts
levels?: Record<string, readonly (string | number | boolean)[]>
```

- **鍵:**
  - 配列の関数では、引数の名前 (`status`・`y`・`tr`・`g` など)。入れ子の引数は `"pilot.status"` の形にする。
  - 式の関数では、データの列の名前か、式の中のラベル (今と同じ)。
- **並び:** R の `factor(x, levels = …)` と同じ。
  - **2 値:** [0 とする値, 1 とする値]。打ち切り / イベント、対照 / 症例、未処置 / 処置、失敗 / 成功 の順。glm の応答の「1 番目 = 失敗」、roc の [control, case] と同じ向き。
  - **順序のある応答:** 低い順 (polr・clm の閾値の順)。
  - **名義:** 1 番目が基準のカテゴリ・対照群 (多項の基準、Dunnett の対照、ペアの向き、2 群の式の x)。
- **値の照合:** R の `as.character` と同じ規則 (今の modelFrame と同じ)。
  - 数は R が印字する形 (15 桁)、論理値は "TRUE"/"FALSE"、文字はそのまま。
  - `true` と `"TRUE"` は同じ値として扱う。
- **欠測:** null・undefined・NaN・空文字 `""` は欠測のまま (並びに含めない)。Studio の希望どおり、空文字も欠測。

## 2. 規則

| 場面 | 配列の入力 (新しく足す分) | 式の入力 (今の `levels`) |
|---|---|---|
| 並びにない値 (欠測でない) | **RangeError** | R と同じく欠測にして行を除く。dataUsage に理由 `notInLevels` |
| 重複 | RangeError (今と同じ) | RangeError (今と同じ) |
| 2 値の入力で要素が 2 でない | RangeError | - (式は factor の一般の規則) |
| 並べたがデータにない値 | 関数のふつうの検査に任せる (例: イベント 0 件のエラー) | 関数ごとの今の挙動のまま (R と同じ)。文書に関数ごとに書く |
| `levels` なし | 今までどおり (1.45.1 の Surv と同じコードを含む) | 今までどおり |

**エラーの文の形** (英語。rstats-ui の入力エラーと同じく、メッセージの ID と引数も付ける):

```
survfit: 'status' has values not among levels ["alive", "dead"]: "lost" (12 rows), "unknown" (3 rows).
List every value in levels: { status: [<0 value>, <1 value>] }, or make the others missing (null).
With more than two kinds of event, see cuminc or crr.
```

- 見つかった値は、多いときは先頭の 5 つと、残りの種類の数。
- 生存時間の status のときだけ、cuminc・crr を案内する。

## 3. 対象と鍵

**2 値 (要素はちょうど 2)**

| 関数 | 鍵 | 照合する R |
|---|---|---|
| survfit・survdiff・coxph・survreg (配列) | `status` (survreg は `event`) | `Surv(time, status == "<1>")` |
| survSplit・coxph・survfit・survreg・coxme (式) | 列名 (Surv の中の列にも効かせる) | 同上 |
| rmst2 | `status`・`arm` | survRM2 に 0/1 に直したデータ |
| survivalROC | `status` | 同上 |
| clogit (配列) | `y` | `clogit(case == "<1>" ~ …)` |
| glm (行列)・svyglm | `y` | `glm(factor(y, levels) ~ …)` |
| glmnet・cvGlmnet (binomial) | `y` | `glmnet(x, factor(y, levels))` |
| geeglm (式) | 応答の列名 | `geeglm(factor(y, levels) …)` |
| btm | `outcome` | BradleyTerry2 |
| match・weightit・balTab・trimWeights | `tr` (trimWeights は `treat`) | 0/1 に直したデータ |
| cochranQTest | `y` | 0/1 に直したデータ |
| ssizeCT・powerCT | `pilot.status`・`pilot.group` ([C, E]) | epiR |
| ssizeEpi・powerEpi・numDEpi | `pilot.x1`・`pilot.failureFlag` | 同上 |

**多値の順序 (要素は 2 以上)**

| 関数 | 鍵 | 何が決まるか |
|---|---|---|
| survfit・survdiff (配列の `group`) | `group` | 群の並び (曲線・表の順) |
| cuminc | `group`・`status` (原因の順) | 並び |
| dunnettTest・kwManyOneDunnTest・manyOneUTest・kwManyOneConoverTest・glhtDunnett・frdManyOneNemenyiTest | `g` | **1 番目 = 対照群** (今は選べない) |
| pairwiseTTest・pairwiseWilcoxTest・TukeyHSD・kwAllPairs*・dunnTest・tukeyTest・gamesHowell・dscf・scheffeTest・tamhaneT2 | `g` | ペアの向き ("b-a") |
| williamsTest・shirleyWilliamsTest | `g` | 1 番目 = 対照、用量の順 |
| free1way・pageTest (x, g, b) | `g` | 1 番目 = 基準 / 処置の順 |
| 2 群の式の検定 (tTest・wilcoxTest・varTest・ansariTest・moodTest・ksTest の `y ~ g`) | `g` (列名) | 1 番目が x |
| chisqTest(x, y)・mcnemarTest(x, y) | `x`・`y` | 表の並び (mcnemar の Bowker は同じ並びが必要) |
| kappa2 | `ratings` | 重みつきの並び |
| naiveBayes・lda (行列) | `y`・`grouping` (lda の `groupLevels` は同じ意味の別名として残す) | クラスの並び |
| glmnet (multinomial) | `y` | クラスの並び |
| tableOneSmd・tapply・split・aggregate | `group`・`by` | 出力の並び |

既存の `levels` を持つ関数 (glm・glmer・multinom・polr・clm・clmm・lda (式)・modelMatrix・jonckheereTest・xtabs・loglm・
balTab・btm・multiclassRoc) は、値の型を広げる (数・論理値) だけで、意味は変えない。

**変えないもの:** roc・rocTest の `levels` (鍵なしの [control, case])、mediate の `treatValue`/`controlValue`、crr の
`failcode`/`cencode`、timeROC の `cause`、btm の `refcat`、netmeta の `referenceGroup`、contrast の `ref`。案内に
`levels` との対応表を載せる。

## 4. 実装

- `src/internal/levels.ts` を新しく作る。
  - `applyLevels(values, list, { name, fn, binary })` → 2 値なら 0/1 の数、多値なら水準の番号と水準の名前。
  - 欠測はそのまま残す。並びにない値は RangeError (文は 2 節)。
  - 照合は modelFrame の今の規則を関数にして共有する。
- 配列の各関数の入口で、自分の検査の前に呼ぶ。式の経路は今の modelFrame のまま (Surv の中の列に効かせる所だけ足す)。
- 選択肢の型と鍵の一覧 (`option-keys.mjs --write`)、null・NaN の選択肢の規則、TSDoc (英語) と日本語の API の訳。
- 1.45.1 の誤り (naiveBayes・glmnet の数のクラスの並び) を直した後の並びを、`levels` なしの既定にする。

## 5. 試験

- R との照合: 各関数で、`levels` で文字・数・論理値の値を指定した結果が、R で同じ符号化にした結果と同じになること (3 節の「照合する R」)。
  対照群の指定は、PMCMRplus で `factor(g, levels = …)` にした結果と比べる。
- 後方互換: `levels` なしの既存の試験がすべて通ること。
- エラー: 並びにない値、重複、2 値で要素が 2 でない、欠測だけの列、型の混ざった値。
- 網羅の配列 (fuzz1351) に、`levels` の組を足す。

## 6. 仕様 (rStats-CS) と UI

- **共通の型 `level-list`:**
  - `count`: 2 か {min}
  - `meaning`: `"binary"` (1 番目 = 0) / `"ordered"` / `"reference-first"`
  - `valuesFrom`: 値を取る引数の id。式の場合は、列の役割 (段階 (c) で) から
- **ui-metadata の widget:**
  - **`level-pair-picker`** (2 値): 「0 とする値」と「1 とする値」の 2 つの選択欄。候補は `valuesFrom` の欄の値の、異なる値 (欠測を除く)。
    - 2 つが同じ・選んでいない・データに他の値がある → 入力エラー (`levels.unlisted` などの新しい ID、8 言語)。
    - 候補が 2 つだけなら、Studio の event-coding と同じく、1 とする値は推定しない。0/1・TRUE/FALSE なら既定を出す。
  - **`level-order-picker`** (多値): 候補を並べ替える一覧 (上へ・下へのボタン。キーボードで操作できる)。データの値はすべて並べる。
- **rstats-ui (0.2.0):**
  - 配列の引数を参照する場合は、標準の描画が候補を出す。
  - データフレームの列を参照する場合 (式) は、アプリの部品に任せる (`valuesFrom` に列名を渡す、column-value-picker 相当)。
  - 式の列の分は、段階 (c) の「役割」と式のひな形がそろうまで、今の record-input (JSON) で受ける。
- 表示名・説明は英日を手書きし、6 言語は haiku-5.5 (費用は数セント)。

## 7. 決まったこと (ユーザー 2026-12-16、すべて推奨どおり)

1. **空文字 `""` を欠測にするか。** Studio の希望どおり欠測にするのが推奨。R の factor では、`""` はふつうの値。
2. **2 値で候補が 2 つのときに、1 とする値を推定するか。**
   - 推奨は、0/1 と TRUE/FALSE だけ既定を出し、それ以外 ("dead"/"alive" など) は選ばせること。
   - Studio の event-coding のように語の一覧で推定する案もあるが、言語ごとに語が要る。
3. **lda の `groupLevels` の扱い。** 推奨は、`levels` の別名として残し、文書で `levels` を勧めること。
- 決定: 推奨どおり (記録: ~/.claude/plans/expressive-splashing-quilt.md)
