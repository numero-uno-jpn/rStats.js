# 1.47.0 B: 論文の書式による結果文 設計書

## 1. 目的と決定の要約

結果オブジェクトにすでに存在する統計量・推定値・信頼区間を、論文本文へ貼り付けられる APA 7 形式の1文または複数文に整形する新規 API を設ける。計算・検定・効果量推定は追加しない。結果の意味が特定できない値は推測せず、省略または明示エラーとする。

## 2. 今の状態

- src/htest/types.ts の HTest は method, statistic/statisticName, parameter/parameterName, pValue, confInt/confLevel, estimate/estimateNames, nullValue 等を持つ。estimate は平均値など検定対象の推定値であり、Cohen's d 等の効果量とは限らない。
- HTest.parameter は現在 number と型定義されているが、format/families.ts の htest layout は配列の parameter と parameterName も処理する。実際の全生成関数を確認し、必要なら型と実装の契約を一致させる。
- src/htest/effectSize.ts の CohensDResult は name/value/ci/ciLow/ciHigh を持ち、AnovaEffectSizeTable は colNames/rowNames/table を持つ (CI level は CI 列に入る)。HTest から効果量を自動生成する根拠はない。
- src/models/anovaSequential.ts の AnovaTable は colNames/rowNames/table を持つ。F value, Pr(>F), Df 等は列名で識別できる。
- src/models/glm.ts の GlmSummary は係数名・estimate・stdError・statistic・pValue・statisticName・dfResidual 等を持つ。lm formula result は係数表と残差自由度を持つ。
- src/meta/metagen.ts の MetaResult は common/random の TE, SE, CI, statistic, p-value, df.random, k, sm と pooled CI level の levelMa を持つ。common と random の両方があり、report ではどちらかを明示的に選ぶ必要がある。
- src/models/coxph.ts の CoxphResult は係数・SE・z・p・exp(coef) の CI (lower/upper) と likelihood-ratio/Wald/score tests を持つ。ただし confLevel は現在 result に保存されない。CoxphResult に confLevel: number を追加し、coxph が options.confLevel (既定0.95) を保存する。src/models/survival.ts の SurvdiffResult は chisq/df/pValue を持つ。
- 現在の format は結果全体を読めるブロック表示であり、APA の文法・桁規則・複数係数の文章化は持たない。

## 3. 形 (API・型・欄)

公開 API を src/format/report.ts に置き、src/format/index.ts と public export barrel から公開する。

```ts
type ReportStyle = "apa";
type ReportEffectSize = CohensDResult | AnovaEffectSizeTable;
interface ReportOptions {
  style?: ReportStyle;                  // 初版 "apa"
  locale?: FormatLocale;                // 8 locale。省略時 en
  as?: "text" | "markdown";             // text既定。markdownは統計記号を *italic* にする
  digits?: number;                      // statistic/estimate/CI の小数桁。既定2
  pDigits?: 2 | 3;                       // exact p の小数桁。既定3。p<.001 は常に閾値表記
  pooled?: "common" | "random";         // MetaResultでは必須
  effectSize?: ReportEffectSize;        // 明示された別結果だけを併記
  exponentiate?: "auto" | "always" | "never"; // MetaResultのTE/CI。既定auto
}
function report(result: unknown, options?: ReportOptions): string;
```

- 戻り値は string。1つの結果から複数の文が必要な場合、結果の行順を保った文を locale の終止記号で連結する。結果配列の返却は初版ではしない。
- text はプレーンテキスト、markdown は APA の統計記号 (t, F, p, r, d 等) を Markdown italic にする。ギリシャ文字は通常体。Word 等へ直接貼る場合は text、Markdown 対応環境なら markdown を使う。
- locale は既存8 localeを使うが、report 専用の messages を src/format/report/{en,ja,zh,ko,es,de,fr,pt}.ts に分離する。format の labels/messages を論文文章で汚さない。
- digits は小数桁数であり、有効数字ではない (整数1〜8)。pDigits は2または3で既定3。p<.001 の閾値表現はどちらでも変わらない。df は整数なら整数、Welch 等の分数 df は小数2桁を保つ。
- HTest.parameter / parameterName は実際の生成関数が2つの自由度を返す場合、number | number[] と string | string[] に型を合わせる。配列の順序は numerator df, denominator df 等の result 側の名前を保持し、推測で並べ替えない。HTest.estimate は名前を読み、2群平均などを平均差や効果量に読み替えない。

## 4. 対象

### 初版で対応する結果

1. **HTest:** 1標本/2標本/Welch/対応 t、Wilcoxon、χ²、Fisher、相関、F 検定、Kruskal-Wallis 等。method 名だけで分類せず、statisticName、parameterName、estimateNames、confInt、result shape を使う。
2. **ANOVA:** AnovaTable の各 term 行。F value と Pr(>F) があり、term Df と Residuals Df または numerator/denominator df が特定できる場合に F 文を作る。
3. **回帰係数:** lm formula result と glmSummary。係数ごとに b/SE/t-or-z/p を報告し、利用可能な CI が結果に存在する場合だけ追加。混合モデルは df method と coefficient shape の専用 adapter ができるまで対象外。
4. **効果量:** HTest と同時に ReportOptions.effectSize で CohensDResult を渡した場合、d/g とその CI を追加。ANOVA の場合は AnovaEffectSizeTable の rowNames と term を対応づけ、η²/ω²/ε² のうち実在する列だけを追加する。repeated-measures で rowNames が重複する場合は groups も照合し、一意に結べない行には付けない。effectSize と主結果が同じ標本/モデルかは呼び出し側の責任とし、report は再検証しない。
5. **メタ分析:** MetaResult の common または random を pooled で必ず指定。TE/SE/CI/statistic/p-value/k/levelMa を使う。random の df.random が null なら z、数値なら t(df) とする。sm が既知の比尺度 (OR/RR/HR/IRR/ROM) なら exponentiate:auto で ratio scale にし、always は明示的に指数変換、never は元の尺度を使う。label規則はC5と共通 (既知ratioはOR等、既知non-ratioをalwaysで強制した場合はexp(sm)、sm欠落/未認識ならexp(TE))。unknown sm は auto で変換しない。
6. **生存時間:** SurvdiffResult の log-rank χ²/df/p。CoxphResult は係数ごとに HR、exp(coef) CI、z/p を報告する。Cox の lower/upper はすでに HR 尺度であり再度指数変換しない。

### 初版から外す

- 多変量・混合モデル係数、emmeans の contrast 群、post-hoc の大量比較、複数モデル list、rma/metafor の複雑な係数構造、RMST の複数群差など。専用 adapter と実測 fixture を用意した後に追加する。
- descriptive statistics の文章化、結果の解釈、significance の形容語、因果関係の断定は行わない。

## 5. 書式の規則

APA 7 の公式 Numbers and Statistics Guide (2024年更新) を基準にする。これは一般指針であり、精度と読者にとって必要な情報を優先する。

- **p 値:** p < .001 は実値が .001 未満のときだけ使う。.001 ちょうどは p = .001。実値が .001 以上なら pDigits (2または3、既定3) 桁で exact p を出す。丸め後に .001 となっても実値が .001 未満なら p < .001。p = .000 は禁止。p > .99 の特別表記は採用せず、選択した pDigits で出す。
- **leading zero:** p、r、割合など理論上1を超えない統計量は先頭0を省く (.021, .42)。t/F/χ²、d/g、OR/HR、平均差など1を超え得る量は0を付ける (0.82)。型・意味から判断できない値は0を省かない。
- **統計量:** t/F/χ²/z 等は通常小数2桁。df は整数なら整数、Welch/Satterthwaite 等の分数 df は2桁で保持。F は F(df1, df2)、t は t(df)。統計量の記号は result の statisticName と adapter が明示的に認識したものだけを使う。
- **推定値/効果量/SE/CI:** 通常2桁。CI は結果の実際の confidence level を付ける (HTest.confLevel、CohensDResult.ci、AnovaEffectSizeTable の CI 列、MetaResult.levelMa、CoxphResult.confLevel)。level がない場合は95%と決めつけずレベル表記を省く。片側CIの無限端は −∞ / +∞ とし、無限側の括弧は開区間として表す。
- **統計記号:** markdown は統計記号を italic にする。ギリシャ文字 (χ, η) は通常体。AIC/CI/SE 等の略語は展開せず出力するため、APAが定義を求める略語は本文の初出で著者が定義する。text では装飾を含めない。
- **文章:** 有意/非有意の形容語を付けず、p 値を二値化しない。method 名・alternative の長文・帰無仮説値は必要な adapter が明示しない限り省く。句読点・接続詞・終止記号は locale 辞書に置く。
- **数の表記:** APA 7 の decimal point を8 localeで維持し、3桁区切りを統計量/dfに挿入しない。日本語は「、」「。」、英語は comma/period。ほかの locale も locale ごとの文章と句読点を使うが、統計値の decimal point は変えない。

## 6. 試験

以下の数値は実装から採取した値ではなく、書式だけを検査する合成 fixture である。各 adapter の fixture は実際の公開 result shape に合わせて作る。

| result | English expected | Japanese expected |
|---|---|---|
| Welch t | Welch's t(10.42) = 2.74, p = .021, 95% CI [0.12, 1.63]. | Welch の t(10.42) = 2.74、p = .021、95% 信頼区間 [0.12, 1.63]。 |
| paired t + explicit d | t(9) = 2.74, p = .022, 95% CI for mean difference [0.12, 1.63], d = 0.89, 95% CI for d [0.20, 1.50]. | t(9) = 2.74、p = .022、平均差の95%信頼区間 [0.12, 1.63]、d = 0.89、d の95%信頼区間 [0.20, 1.50]。 |
| chi-square | χ²(2) = 8.31, p = .016. | χ²(2) = 8.31、p = .016。 |
| Fisher | OR = 2.31, p = .041, 95% CI [1.02, 5.22]. | OR = 2.31、p = .041、95% 信頼区間 [1.02, 5.22]。 |
| Pearson r | r(28) = .42, p = .024, 95% CI [.08, .67]. | r(28) = .42、p = .024、95% 信頼区間 [.08, .67]。 |
| ANOVA | For group, F(2, 18) = 4.31, p = .030, η² = .32. | group の F(2, 18) = 4.31、p = .030、η² = .32。 |
| regression | For x, b = 0.82, SE = 0.21, t(48) = 3.90, p < .001. | x では b = 0.82、SE = 0.21、t(48) = 3.90、p < .001。 |
| Cox | For x, HR = 1.34, 95% CI [1.02, 1.75], z = 2.34, p = .019. | x では HR = 1.34、95% 信頼区間 [1.02, 1.75]、z = 2.34、p = .019。 |
| log-rank | Log-rank test: χ²(1) = 3.87, p = .049. | log-rank 検定: χ²(1) = 3.87、p = .049。 |

境界試験: p=.0009/.001/.0014/.0095/.01/.0496/.99/1、pDigits=2/3、負の t/z、分数 df、r/η² と d/OR の leading zero、丸め境界、片側CI、NaN/Infinity、未知 method、parameter 配列、effectSize 未指定/明示、pooled 未指定、sm 未知、Cox lower/upper の二重指数化防止、Cox confLevel=0.90。MetaResult.levelMa/df.random の反映と8 locale × text/markdownをgolden testにする。

重い統合試験の軽い代替は、各 result adapter に固定 fixture を直接渡す golden tests。ただし計算関数からの実際の受渡しは保証しないため、リリース前に代表 API から result を生成する integration tests も必要。R は実行せず、repo 内の固定 result と公開 APA 手引きだけで期待文を定める。

## 7. 影響

既存 format/print/toBlocks の出力は変更しない。新規 report API と report 専用辞書を追加する。result の値は変更せず、未知 shape は誤った文章にせず TypeError/RangeError とする。report は表/図との重複を判定できないため、同じ統計量を本文と表に重ねて記載しないかは呼び出し側が判断する。APA 文章は研究デザインや臨床的意味の解釈を行わない。

## 8. Choices

- **WB1 API:** 推奨: report(result, options) が string を返す。代案: Block[] や string[]。理由: 論文本文へ直接コピーできる。
- **WB2 範囲:** 推奨: HTest/ANOVA/lm-glm/MetaResult/Survdiff/Coxph。代案: 初版をHTestだけに絞る。理由: 依頼の主要な結果群を押さえつつ、複雑な混合・多変量は別adapterにできる。
- **WB3 効果量:** 推奨: CohensDResult/AnovaEffectSizeTableを明示的に渡した場合だけ追加。代案: HTestのestimateを効果量扱い。理由: 平均差と標準化効果量を混同しない。
- **WB4 p値/桁:** 推奨: pDigits 2/3 (既定3)、p<.001、値の意味に応じたleading zero。代案: 全値を固定3桁。理由: APAの一般規則と利用者の精度選択に合う。
- **WB5 locale:** 推奨: 8 localeの文章・句読点を別辞書にし、統計値のdecimal pointはAPAどおり保持。代案: locale decimal comma。理由: APAの統計表記を崩さない。
- **WB6 MetaResult:** 推奨: pooled を必須にし、common/random を利用者に選ばせる。代案: randomを暗黙既定。理由: どちらを報告するかは解析上の判断であり、formatterが決めない。
- **WB7 未対応shape:** 推奨: 明示エラー。代案: generic文へfallback。理由: 見た目だけ整った誤報告を避ける。
- **WB8 出力装飾:** 推奨: text/markdownを選択可能。代案: 常に plain text。理由: APAの統計記号のitalicを表現する手段を用意する。
- **WB9 数値変換:** 推奨: report は result に格納された値だけを使い、MetaResultの既知ratio scale変換のみ明示modeで行う。代案: 検定統計量から効果量を推定。理由: reportは整形器であり推定器ではない。
- **WB10 Cox CI level:** 推奨: CoxphResult に confLevel を追加保存。代案: 95%固定またはCI levelを省略。理由: options.confLevel を使った fit でも誤った level を印字しない。

## 参考資料

- American Psychological Association. (2024). APA Style numbers and statistics guide. https://apastyle.apa.org/instructional-aids/numbers-statistics-guide.pdf
