# 1.44.2: /format の点検 (Jev・機械・独立レビュー) と R018 — 作業の記録

計画は ~/.claude/plans/bright-waddling-pony.md (ユーザーの承認 2026-12-12)。作業ブランチ dev/format-1.44.2 (main d8ea8ac8 から)。

## A1. 機械の点検 (2026-12-12、セッション 77)

- 一時の試験 test/_formatGaps.tmp.test.ts (コミットしない) で、コーパス (exampleValues、273 関数) の各オブジェクトの値を
  `toBlocks(v, { locale, full })` (full は false・true) で歩き、各言語の辞書に自分の項目がない label・term・msg・explain を
  関数ごとに集めた。結果は experiments/jev-format144/gaps.json (キーの末尾 `@full` は full のときだけ出るもの)。
- 数: 英語は label 541 (humanize に落ちる)、日本語ほか 6 言語はどれも同じ形で label 467・term 102 (6 言語の欠けは日本語と
  同じ集合。msg・explain の欠けは 0)。日本語の簡潔表示の label は 381、full だけのものは 121。
- 英語にあり日本語にない label は AIC・BIC・aic・bic・auc・alpha・beta・lambda・Q だけで、英語の辞書の値 (記号・略語) が
  そのまま出るので問題なし。

### 見つかった誤りの型 (読んで確かめたもの)

- **E1 利用者のデータの列名が訳される・書き換わる**: generic.ts の columnsBlock・rowsBlock・objectTable は列名を
  `{ label: k }` にするので、`fromRows([{ df, mean, p, "Sepal.Length", n }])` を日本語で表示すると
  「自由度 平均 p 値 sepal length n」になる (英語でも "Sepal.Length" → "sepal length"、"myVar" → "my var")。
  列 p は p 値の書式にもなる。readCsv などの /io、fromRows・pivotLonger・merge・aggregate・tmerge・survSplit の結果も同じ。
- **E2 R の表の列名の訳し漏れ**: glmAnova (Deviance・Resid. Df・Resid. Dev・Pr(>Chi))、polrAnova (`   Df` は前に空白、
  LR stat.・Pr(Chi)・Resid. df・Test・Model)、nlsAnova (Res.Df・Res.Sum Sq・Model)、lmerAnova・glmerAnova (Chisq) が
  7 言語で英語のまま。辞書の "Df" は空白つきの名前に当たらない。

### ユーザーの決定 (2026-12-12、セッション 77)
- E1: **データの印で区別** (推奨)。データを返す関数の結果に列挙されない印を付け、format は印のある表の列名をそのまま出す。
  どの表でも humanize (名前を語に分ける) はやめ、辞書にない名前はそのまま出す。
- E2: **すべてを 7 言語に** (推奨)。英語の label と日本語は私、他の 6 言語は 1.40.0 と同じく Haiku のエージェント 1 体。

### E1 の修正
- src/internal/dataMark.ts: `Symbol.for("rstats.js:data")` の列挙されない印 (`markData`・`isMarkedData`)。別の版の
  ライブラリでも通じ、toEqual・JSON・Object.keys には見えない。
- 印を付けた結果: /io の readTable の族・readXlsx・haven の 5 関数の `data` と asFactor の `data`、fromRows・toRows・merge・
  subset・rbind/cbind (データフレームのとき)・pivotLonger・pivotWider・aggregate・split (データフレームの値)・survSplit・tmerge。
- generic.ts の columnsBlock・rowsBlock: 印があれば列名は文字列のまま、列 p も p 値の書式にしない。emmeans の格子と
  emmSummary の表は、推定値より前の列 (格子の変数 = モデルの名前) をそのまま ("contrast" だけは emmeans の語として訳す)。
- render.ts: humanize を除き、辞書にない label は名前のまま。前後に空白のある R の列名 ("   Df") は trim して引く。
  自分のキーだけを引く (Object.hasOwn: "constructor" が prototype を拾わない)。
- 注意: option-keys.mjs --write は `import { checkOptions }` の後ろの行を生成ブロックとして書き直すので、そこに足した import が
  消えた。markData の import はファイルの先頭の import の直後に置いた。
- 試験: test/formatData.test.ts (旧コードで 2 件落ち、新コードで通る)。

### E2 の修正
- 文脈の一覧 (experiments/jev-format144/missing-en-context.txt: 英語の辞書にない label ごとに関数と出方) を読んで、
  結果のプロパティ名 約 340 を experiments/format1442-labels.tsv (名前・英語・日本語) に、結果の文字列 25 を
  format1442-terms.tsv に。記号・略語 (AIC、rho2、Theta)、R の識別子 (qraux、useLapack)、例のデータとモデルの名前
  (x、dose、high|low、式) はそのまま (test/fixtures/format-untranslated.json)。
- 日本語の辞書にある 65 語は英語の辞書になかった (humanize で同じ語になっていた) ので英語にも足した。
- 6 言語は Haiku のエージェント 1 体 (format1442-labels-6.tsv・terms-6.tsv、列数・空・placeholder の検査は通過、抜き取りで
  読んで問題なし)。差し込みは scripts/format-labels-merge.mjs。
- 目に見える変化の例: glmAnova・polrAnova・nlsAnova の列 (Deviance → 逸脱度、Resid. Df → 残差の自由度)、
  powerTTest の alternative "two.sided" → 両側、metagen の行 common/random → common effect/random effects。
- 常設の試験 test/formatDictionaries.test.ts: 8 言語それぞれで、例の値に出る label・term がその言語の辞書にあるか
  許す一覧にあること (英語だけでよい略語は englishOnly の 9 語)。ドイツ語の silWidth を消すと落ちるのを確かめた。

## B. R018 の probe (2026-12-12)
- experiments/r018-144/: cases.json (2 標本 8 組・1 標本 6 組)、probe.R (R 4.6.2、対立仮説 3 × 水準 0.8/0.9/0.95)、
  compare.test.ts (総当たりで候補の規則を計算)、compare-out.txt。
- 2 標本 72 件: R の水準は全件「rStats.js の今の規則 (ずらしたデータの帰無分布の、最後に棄却した点の裾)、ただし端が最初・
  最後の差にあるときだけ裾を 0」と一致。端が内側のときは rStats.js と R は同じ。
- Hothorn の説明 (元のデータの同順位の形の帰無分布で測る) は全件には合わない: 元の分布の裾で一致するのは 20/72。反例
  x = (1, 2, 2, 4)、y = (2, 3, 5, 5)、両側 0.95: 区間 [-4, 2] は両端が最初・最後の差。元のデータでも W = 16 (最大) は
  {7.5, 7.5, 6, 5} の 1 通りで P = 1/70 があり、元の分布で測っても水準は 1 - 2/70 = 0.9714。R は 1 を報告する。
- 1 標本: 上端 (less の側) は rStats.js と R が同じ規則。下端は既知の別の差異 (R は狭義の裾 P(V > v)) で区間も水準も違う。
- **ユーザーの決定**: R に返事し、今は据え置き (推奨)。rStats.js の規則は変えない。反例を添えた返事の文案を作る (送るのは
  ユーザー、先に ChatGPT で裏取り)。D0079 は r-bug のまま説明を新しい根拠に書き直し、R018 に返事を記録する。
- 2026-12-12: ユーザーは PR#19404 に既にお礼のコメント (02:22 UTC、説明に納得) を送っていた。R018 の記録に足し、返事の
  文案を「続きのコメント」の形に、ChatGPT への依頼文にもその経緯と問い (続きとして送るのが妥当か) を足した。

## A2・A3 (2026-12-12)
- 端のケース 85 値 (experiments/jev-format144/edgeValues.ts: htest・lm・glm・生存・emmeans・メタ・多変量・時系列・
  記述・/io・混合・検出力・ROC)、作れなかったものは 0。コーパスを今のコードで作り直した (corpus2.jsonl、507 値)。
- Jev の全件判定: 3535 件 (乱数の種の 2 値は除く)、エラー 0、入力 376 万トークン (full-items.jsonl → full-answers.jsonl)。
- 訳し漏れのスクリプト (東アジアの 3 言語の出力に残るラテン文字の語を数える) と Jev の低い順で見つけた本物:
  - **htest の母数が 2 つのとき「num df,denom df = 4, 4」** (R は "num df = 4, denom df = 4")。1 つずつ名前と値を並べる。
  - 統計量・母数の名前を term に: 記号 (t、df、X-squared、Kruskal-Wallis chi-squared) は今のまま (許す一覧)、
    語の名前 (number of successes、number of trials、number of events、test statistic、Brunner-Munzel Test Statistic、
    num df、denom df、time base、既定の statistic) は 7 言語に訳を足した。
  - **{ rows: 名前, columns: 名前, values: 行列 } の形** (rlmSummary・rlmVcov・polrConfint・nlsConfint) が、名前を一覧に
    出して番号の行列 ([1,], [,1]) で表示されていた → shape.ts の namedMatrix で名前つきの行列に。表だけのオブジェクト
    (walkObject の最初の分岐) は warnings・messages・notes を落としていた → 表の後に出す。
  - **emmeans(fit, "pairwise ~ g") の結果 (EmmList) が空の文字列** (全言語、Jev の最低 0.03〜0.05): 部分がどれも
    オブジェクトで、簡潔表示は入れ子のオブジェクトを出さない。部分がどれも単独で表示できる結果なら、名前の見出しの下に
    それぞれを単独のときと同じ形で出す (walk.ts)。
  - label の衝突: 今回足した fn (偽陰性) が emmeans の model の fn: "emmeans" (関数名) に当たった → coords の fn・fp・
    tn・tp は略語のまま (許す一覧へ)。margin は loglin (周辺) と同等性・非劣性の限界 (binomDiffEquivalenceTest、trialSize)
    で意味が違う → 限界の意味 (マージン、界值、마진、Marge) に。within・between は aovEz と blandAltmanRepeated で
    被験者内・被験者間 → 7 言語でその対に。trueValue (値は varying/constant) の訳「真の値が一定」は誤り → 真の値。
- 迷う訳 (外部の確認に回す): margin (loglin では周辺の意味)、SE の訳 (fr ES、pt EP)、de の Prüfgröße と Teststatistik。
- Jev (a) の低い順の続き: **kalman の状態の共分散 P が「p-value」と表示** (以前からの label の衝突。isPName で p 値の書式にも
  なりうる)。factanal は statistic と STATISTIC、pValue と PVAL、df と dof を両方持ち、今回 STATISTIC などに訳を付けたため
  同じ見出しが 2 行ずつに → P・STATISTIC・PVAL・dof は R の名前のまま (8 言語の辞書から外し許す一覧へ。英語の P も
  "p-value" をやめた: dunnTest の列 P は R の名前で出る)。p 値の書式は、名前が p 値らしくても値がすべて 0〜1 のときだけ。
  これより下 (確率 0.5 前後) は語の選び方の違いだけで、当たりが続かなくなったので止めた。
- (b) 英語の出力と結果の値 (JSON の要約: 数は 6 桁、配列は 12 個まで、深さ 4) を比べる問い "faithful": 試走 180 件
  (60 値 × きれい・数の変更・入れ替え) で AUC 0.996 (数の変更)・0.989 (入れ替え)、入力 17 万トークン。全件 505 件
  (入力 45 万トークン、エラー 0)。低い順の本物: **tapply の結果 { dim, dimnames, values } が「dimensions 12」だけ**
  (名前を隠し、値が 5 個以上だと値も出ない) → families.ts に rArray (1 次元は名前の行、2 次元は R と同じ列優先の表、
  3 次元以上は 1 セル 1 行)。他の低いもの (乱数の種の整数、Map、空のデータ) は要約の側の偽の警報。
- 道具: make_trial_b.py・run_b.py・values.jsonl・trial-b*.jsonl・full-b*.jsonl。
- Jev の費用の合計: (a) 376 万 + (b) 試走 17 万 + 全件 45 万 = 約 438 万入力トークン (計画の見積もり約 400 万)。

## C. /format の独立レビュー (2026-12-12、エージェント約 17 万 token)
- 報告 experiments/format1442-review.md: 確認済み 18 件 (高 4・中 5・低 9)。入力の書き換え・循環・遅さ・辞書の鍵の欠けは問題なし。
- 直したもの (すべて試験は test/format1442.test.ts、旧コードで落ち新コードで通るのを確認):
  - F01・F02: 印のあるデータでは NAME_ARRAYS (names・levels など) の列を行名にしない、状態の欄を除く処理をしない (除くと印も消えていた)。
  - F03: Map (split の群) は印のあるデータとして、鍵を名前のまま (generic の入れ子のオブジェクトの見出しも)。
  - F04: emmSummary で格子の変数が要約の列 (emmean・SE・df・lower.CL・p.value など) と同じ名前ならエラー (黙って上書き
    していた。名前を変えると plot/emmeans.ts の読み手が壊れるので、名前は変えない)。
  - F05: 分割表 { counts, dim, names, levels } を rArray に (2 次元は「g \ status」の見出しで R と同じ並び)。
  - F06: two.sided・less・greater 以外の対立仮説は新しい文 alternative.other.plain (8 言語) と term (increasing・
    decreasing を 7 言語に)。
  - F07: 自作の locale の欠けた部分は空に (completeLocale)。F08: localeEn() などは複製を返す (copyLocale)。F16: 文と説明も
    自分のキーだけを引く。
  - F09: medpolish に専用の表示 (並列の列の規則で行の効果・列の効果・反復の履歴が 1 つの表になっていた)。
  - F10: toPrecision の繰り上がりの指数表記 (9999.7 → 1.000e+4) を普通の数に。F11: 表示幅に拡張漢字・絵文字 (2)・結合文字
    (0)。F12: 表のセルの改行は文字の表で「\n」、Markdown で <br>。
  - F13・F14: term "prop {n}" と "parameter" を 7 言語に。F15: 表に列として出た warnings などを一覧に重ねて出さない。
  - F17: 一次従属の係数の行は NA (R と同じ。NaN だった)。test/format.test.ts の期待も NA に。
  - F18: rma の調整変数をベクトルで渡したときの名前は "mods" (metafor の公開の出力で確かめた:
    experiments/format1442-f18-probe.R・.txt。行列の名前のない列は今のまま)。
- 台帳に FM8〜FM15。
- 手引き 12 章の toBlocks の例 (英日) を新しい形に (統計量と母数の名前が term)。
- 注意: zsh では `$files` が 1 語のまま渡る。ファイルの一覧は xargs で渡す (E1 の後の「データ操作と /io の試験」は
  実はファイル指定が効かず全体が流れていた。結果は全体の試験として有効)。

## 公開前の差分の独立レビュー (2026-12-12、エージェント約 16 万 token)
- `git diff main..HEAD -- src` (abb923ef)。報告 experiments/format1442-review-diff.md: 確認済み 8 件 (高 1・中 1・低 6)、疑い 2。
- **R1 (高)**: 今回足した label n1 (mediate の「媒介された割合 (処置)」) が pwrT2nTest・ph2simon・tTOST の標本サイズ n1 に
  当たった。足した label と同じ名前の欄を持つ src のファイルを機械で数えて洗い直し (約 100 名)、意味の違うものを直した:
  d0・d1・z0・z1・n0・n1 (mediate 専用)、out (ph2simon の候補)、spec (ets のモデル)、to (density の範囲の終わり)、
  lev (lda の水準)、ps (mjca)、raw (/io) は R の名前のまま (許す一覧)。row・col は medpolish 専用の rowEffects・
  colEffects に。add は「加える定数」(cmdscale と labbe の両方)、format は「形式」(io と asFactor の両方)。
- R2: naOmit の結果に印 (データフレームを返す関数で唯一抜けていた)。R7: readCsv と asFactor の levels (列名が鍵) にも印。
- R4 (低): random は 1.40.0 から日本語などで「変量効果」。decompose の random (残りの成分) にも当たるのは以前から。英語も
  そろえた形のまま (記録だけ)。
- R6: emmSummary の名前の衝突は、実際に作る列だけで判定 (put)。メッセージから関数名を外した (emmConfint などからも呼ばれる)。
- R8: FormatLocale の型は変えない (localeJa().labels を読む側が壊れる)。CHANGELOG の書き方を「型の検査のない JavaScript から」に。
- R10: 結果の一覧の表示は、部分がどれも family の結果のときだけ (表だけの部分の並びは前のまま)。
- R9 (margin の二義) は迷う訳の一覧に既にある。
- 試験は test/format1442.test.ts (R1・R2/R7・R6。修正前のコードで落ちるのを確認)。

## 公開 (2026-12-12)
- 版上げのコミット 75873a58 (作業ブランチ)、main に 1 コミット 63c2fee4 (ユーザーが push)。CI: Node 22 の時間の試験
  (debug144-emmeans の pairs by 320 groups) が 61.6 秒で落ちた (前回 37.3 秒、同じ実行の Node 24 は 36.2 秒) → 落ちた
  ジョブだけやり直して緑。タグ v1.44.2 (ユーザーが push)、release.yml で staged a06dc655-e6e4-42ae-894f-4f4960172c76、
  ユーザーが承認。
- 確認: npm の latest 1.44.2、jsDelivr の 97 ファイルすべて 200、Pages の API 英日 1.44.2、公開中のデモは v1.44.2 を
  jsDelivr から読み (923 関数)、エラー 0。
- Linux (Node 22) の format 関係 8 ファイル: 816 件通過、formatAll の「例が動く」1 件はエミュレーションの下で esbuild が
  落ちる既知の制限 (Mac と CI で通過)。
