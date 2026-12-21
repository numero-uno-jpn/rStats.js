# check-6 (区切り C の完了への検査、土台 9a6fefc4a)

全 2597 件に判定式か判定できない理由が付き、件数の上では区切り C が終わりました。ただ、**判定できない理由の多くが同じ定型文で、実際には今の語彙で式にできる条件が多く含まれています**。2 回目の見直しをお願いします。

| 検査 | 結果 |
|---|---|
| `apply-overlays.mjs` | 通過: conditions (式) 256、unsupported 2341、missing なし |
| `spec:ui-metadata`・`scaffold.mjs --check` | 通過 |
| `verify-preflight.mjs` | 2597 条件: 式 256、triggerTrue 252、baselineFalse 246、**verified 244**、noBaselineCalls 4、baselineUnknown 4 |
| `test-preflight-expr.mjs` | **失敗** (下の 3) |
| `npm run spec:validate` | **失敗 1 件** (下の 4) |

## 1. 「unsupported-structure」の定型文 (最優先)

- 判定できない 2341 件のうち 876 件が、同じ文 "The condition requires domain-specific semantic or structural inspection not safely expressible…" です。無作為に 12 件を見たところ、多くは今の語彙で書けました。
  - twoSampleMeanEquivalence「k is not positive and finite」→ `not (isFinite(k) and k > 0)`
  - pwrRTest「correlation r has absolute value greater than 1」→ `r > 1 or r < -1`
  - scheffePostHoc「the confidence level is 1」→ `options.confLevel >= 1` (範囲の検査)
  - polr「options.method is not one of the five supported links」・wpRmanova「type is not 0, 1 or 2」→ 選択肢の検査なので `choice-validation` (理由の付け違い)
  - croston「y has fewer than two non-zero values」・dmultinom「all prob elements are 0」→ 述語が 1 つあれば書ける (下の 5)
- 単語で機械的に拾った「式にできそうな候補」を `recheck-candidates.json` (892 件、overlay のファイル・関数・index・when) に置きました。これを中心に、unsupported-structure の全件を見直してください。
- **判定できない理由は、条件ごとに具体的に書いてください** (どの値が、なぜ固定の経路で読めないか)。同じ文を使い回さないでください。

## 2. 「data-unavailable」の付け方

- 210 件が「No verified trigger invocation is available…」(確かめ済みの呼び出し例がない) を理由にしています。呼び出し例がないことは、式にできない理由ではありません。
- 式にできる条件は、呼び出し例がなくても式を書いてください (`status: "pending"`)。確かめられないので verified にはならず、P5 のとおり警告どまりになります。それで構いません。
- 例: thetaMm「a prior weight is negative」は、重みの非負の述語で書けます。

## 3. 自己試験の失敗 (`test-preflight-expr.mjs` の 12 行目)

- 明示的な `undefined` の選択肢 (`{ options: { weights: undefined } }`) を「読めない」(未定) とする試験が、評価器と食い違って落ちています。
- rStats.js では、`undefined` の選択肢は与えていないのと同じ扱いです。**`undefined` は「与えていない」と同じにしてください** (Q2 の規則で、既定値か偽)。
- 「読めない」(未定) は、アプリのデータの読み手 (adapter) がはっきり知らせたときだけにします。評価器が公開する印 (例: `PREFLIGHT_UNKNOWN` という Symbol) を値として渡されたら未定、とする形を推奨します。
- 試験もこの規則に合わせてください。

## 4. spec:validate の失敗

- `functions/models/theta-mm.json`: 条件 0 (「y and mu have different lengths」) の式が overloads `["sig-01", "sig-02"]` を指しています。`sig-01` の引数は `fit` だけなので、`requires` の `y`・`mu` がありません。`sig-02` だけにしてください。

## 5. 述語 (Q3 の続き)

- 足した 5 つのうち allLess は 0 件だったので、外してください (語彙は少なく保つため)。
- 上の見直しで多く出る型があれば、合わせて最大 5 つまで入れ替えて構いません (例: 0 でない値の数 `countNonZero(x)`、すべて 0 `allZero(x)`)。
- Q3 の報告には、述語ごとの件数を書いてください。

見直しが終わったら、報告に新しい件数 (式・理由の種類ごとの未対応・定型文の件数 0) を書いて push してください。
