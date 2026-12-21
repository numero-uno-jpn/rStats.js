# 1.44.3: 独立レビューの続き (CSV の読み込み → 混合モデル → 回帰 → メタ分析) — 作業の記録

デバッグの段階の計画 (~/.claude/plans/fancy-fluttering-nova.md) の段階 3 の続き。HANDOFF の順に 1 分野ずつ、文脈のない
エージェント 1 体 (エージェントは起動しない・R と GPL のソースは読まない)。2 分野続けて確認済みの誤りが 0 なら止める。
作業ブランチ dev/review-1.44.3 (main 2730fd3a から、手元だけ)。

## 1. CSV の読み込み (2026-12-12、セッション 77)
- 範囲: src/io/delim.ts・encoding.ts・errors.ts・types.ts (約 1200 行。readTable・readCsv・readCsv2・readDelim・
  readDelim2・makeNames)。R の公開の出力との比較は許した (r-experiment-check.mjs を通してから docker の R 4.6.2)。
- 報告: experiments/review1443-csv.md
- ユーザーの追加の指示 (2026-12-12): 日本語に特有の要素 (UTF-8 だけでなく Shift_JIS、絵文字、半角カナなど) と、他の言語の
  既知のベストプラクティスも調べる。レビューのエージェントに追加の範囲として送った: CP932 の NEC 特殊文字・IBM 拡張、
  2 バイト目 0x5C (表・ソ・能・予)、¥ と \、～ と 〜・− と － の対応、先頭が ASCII だけの Shift_JIS、短く判定の曖昧な入力、
  半角カナ (濁点つき)、全角の数字・符号・空白の数値の列、全角カンマ、絵文字・サロゲートペア・ZWJ・異体字セレクタ・結合文字、
  NFC と NFD (macOS) の列名と水準、BOM (UTF-8・文字列の中・UTF-16 LE/BE の Excel の Unicode テキスト)、EUC-JP・
  ISO-2022-JP、Windows-1252/Latin-1、小数点のカンマと千の区切り、GBK・Big5・EUC-KR (はっきりしたメッセージを期待)。
- 報告 (エージェント約 14 万 token): 確認済み 13 件 (高 5・中 4・低 4)、うち 9 件は R 4.6.2 の公開の出力と比較。日本語は CP932 の
  NEC 特殊文字・IBM 拡張・2 バイト目 0x5C・～ と －・先頭 2000 行が ASCII の Shift_JIS・半角カナ・BMP 外・ZWJ・異体字セレクタ・
  UTF-8 BOM (バイトと文字列) は正しい。
- **ユーザーの決定 (2026-12-12)**: (1) 数の前後の全角空白は今のまま削り、TSDoc と差異の DB に書く (上位互換)。(2) 全角の数字・
  符号は半角にして数値にする (上位互換。列のすべてが数として読めるときだけ、警告つき)。(3) NFC と NFD は値を変えず、形だけ
  違う同じ見た目の列名や水準があれば警告し、TSDoc に書く。
- 修正 (すべて test/io/review1443.test.ts、修正前のコードで 13 件とも落ち、修正後に通るのを確認):
  - C1: 引用符の中の CR・CRLF は "\n" (R)。C2: 閉じ引用符の後の空白は欄のもの (R 4.6.2: "x" ,1 は "x ")、stripWhite の
    ときだけ削る (1.36.0 の io136 の記録の「R は落とす」は R の出力と合わない。古い記録は書き換えない)。
  - C3: 前の空白 (空白・タブ) だけなら整数 (R)。C13: 整数の -0 は 0。C4: make.names の X は元の名前の先頭の文字で判定 (R)。
  - C5・C6: UTF-16 の BOM (FF FE・FE FF) を自動で判定、`encoding: "UTF-16"` は BOM に従う。C8: ISO-2022-JP のエスケープを
    判定。C7: EUC-JP の警告の文面。中国語・韓国語は推定せず、Shift_JIS・EUC-JP で読んだときの警告で encoding を案内。
  - C9: strict の誤りの行番号はデータの何行目か (見出し・skip・空行を数えない。experiments/review1443-c9-probe.R・.txt)。
  - C10: 空白の削りを線形に (trimBlanks)。C11: 短い UTF-8 で壊れたバイトが 2 つ以下・UTF-8 として日本語があるなら UTF-8
    (最初の規則は緩すぎて latin1 の .dta の Café を壊した → UTF-8 の場合に限った)。
  - ユーザーの決定: 全角空白は今のまま (C12、TSDoc と D1456 に)、全角の数字・符号・小数点・カンマは列のすべてが数になる
    ときだけ数に (警告)、NFC/NFD は元の名前と文字列の値で調べて警告 (make.names の後では結合文字が "." になり見つからない)。
- 差異の DB: D1456 (日本語の数)、D1457 (Unicode の形と文字コード)。readTable の TSDoc と日本語版 API の訳。台帳 CS1〜CS7。
- /io の試験 22 ファイル 1347 件と新しい 13 件が通った。

## 2. 混合モデル (データの経路) (2026-12-12)
- 混合モデルは約 1 万行あるので 2 つに分けた。まずデータの経路: lmer.ts・glmer.ts・mixedStructure.ts・glmerStructure.ts・
  glmerFamily.ts・mixedPredict.ts・mixedSimulate.ts (約 3800 行)。報告 experiments/review1443-mixed.md (エージェント約 16 万
  token): 確認済み 6 件 (高 3・中 2・低 1)。M1・M2・M3 と M5 の一部は R (lme4) の公開の出力と比較。
- 修正 (test/mixed1443.test.ts、修正前のコードで 6 件とも落ち、修正後に通るのを確認):
  - M1 (高): simulate で useU・reForm null に theta なしの newparams を渡すと Zb̂ を 2 回足した → 固定部分に η̂ をそのまま使うのは、
    下の近道 (newparams なし) と同じ条件のときだけ (lmer・glmer)。
  - M2 (高)・M5: simulate の reForm を正規表現で読み、列名の部分一致で選んでいた ((0 + x2 | g) が x も選ぶ。"~ 0" や因子の列は
    拒んだ) → predict の式の読み方 (selectTerms) を reFormColumns として公開し、simulate も使う。
  - M3 (高): glmer は重み・offset の欠けた行を、式の関数 (scale・poly・ns) の計算の前に落としていた → mixedStructure に
    dropMask (NaN の行を落とす印) を足し、計算の後にモデルフレームで落とす (R と同じ順。応答の欠けた行と同じ結果)。
    R の値 (fixef 1.321039183・2.470821052、予測) と一致を確認。
  - M4: newoffset の長さは、使う行の数 (モデルの変数から数えたもの) と比べる。M6: newdata の undefined は欠測。

## 3. 混合モデル (推測の側) (2026-12-12)
- lmerAnova・lmerTest・lmerHypotheses・kenwardRoger・mixedConfint・mixedBoot・glmerAnova・glmerSummary (約 3200 行)。報告
  experiments/review1443-mixed2.md (エージェント約 20 万 token): 確認済み 6 件 (高 1・中 3・低 2)、R (lme4・lmerTest・pbkrtest)
  と比較。単一モデルの Type I〜III の大半・複数モデルの比較・Kenward-Roger・profile と Wald・bootstrap は R と一致。
- **M1 (高、未修正・次のセッション)**: lmerHypotheses.ts の containingTerms (Type II・III が使う「ある項が別の項に含まれる」の
  規則) が lmerTest と違い、大きい項がそれ自身の主効果のない因子を含むとき Type II・III の行を黙って誤る。例:
  `y ~ f:x + x + (1|g)` の x の行が F 53.10 (II)・53.34 (III)、lmerTest は 21.99 (x の係数の t²)。`y ~ h + f:h` の h、
  `y ~ h + x + h:x:f` の x も。最上位の項の Type II も合わない (`h:x:f` 1.462 対 1.711、フルランクの `y ~ h + z + h:x:f` でも
  9.443 対 9.777)。レビューの推した規則 (A が B に含まれるのは、A の各変数について B からその変数を除いたものも模型の項で
  あるとき) は出力からの推測で、最上位の項の Type II までは説明しない。仕様 oracle/lmertest-behaviour.md の 2 節
  "Containment" から直す必要がある。**次のセッションでは、設計した入力で R の規則を切り分けてから (必要なら外部の読み手)、
  仕様と実装を直す。**
- 修正 (test/mixed1443.test.ts の後半。修正前のコードで落ちるのを確認):
  - M3: confint の level が数でなければエラー (Wald は NaN、profile は NaN、boot は 0.9 として黙って読んでいた)。
  - M4: kenwardRoger の ddf(L) は L の幅を確かめる (pbkrtest と同じ "non-conformable arguments")。
  - M5: confint の parm は与えた順 (並べ替えていた)。M6: kenwardRoger はキャッシュの複製を返す。
  - M2 (parm の範囲外の番号を黙って飛ばす) は取り下げ: エラーにすると、R が glmer の profile などで範囲外を飛ばして値を
    返す照合 (fuzz1351-mixed-new の glmer) と合わなくなった。R の扱いが一様でないので、今の「飛ばす」のまま。

## 4. M1: lmerTest の「含まれる」の規則 (2026-12-12、セッション 78)
- 設計した入力 (experiments/m1443-containment-probe.R、22 式): 各式の `attr(terms(), "factors")`、lmerTest の Type II・III の
  F、公開の関数 `show_tests()` の仮説行列 (公開の出力。ソースは読んでいない)。同じデータで旧規則は 26 行が違った。
- 所見は 2 種類: (A) `x + f:x`・`h + h:f`・`h*x + h:x:f` の x のように、大きい項の中で符号 2 の変数 (その変数を除いた項が
  式にない) があると、R は「含まれる」としない。(B) `h + h:x:f` の `h:x:f` のように数値の変数が符号 2 の項では、Type II の
  Doolittle の並びで因子だけの項 h (f) が後ろに来る (`h + x:z + h:x:z` の x:z では x:z と無関係な h まで)。
- Type II の行列から、R の行を再現する項の並びを総当たりで探し (後ろに来る項 = 含む項)、規則を順に試した:
  e1 (A の変数が B で符号 1) は Type III が 1 行違う、e3 (B の符号 ≤ A の符号) は Type III がすべて一致し Type II の (B) が残る、
  **e5 (各項の符号 1 の変数だけで旧規則を当てはめる) は 22 式の Type II・III がすべて一致**。
- 取っておいた検証 (experiments/m1443-containment-probe2.R、30 式: 3 つ目の因子 k、切片なし、poly の行列の変数、ordinal の
  clm 6 式): e5 は 178 行すべて一致、旧規則は 43 行が違った。clm (clmAnova) も同じ lmerHypotheses を使うので同時に直った。
- 修正: FixedEffectsTerm に codes (R の符号) を足し (lmer と clm の両方の説明)、containingTerms を e5 に。仕様
  oracle/lmertest-behaviour.md の 2 節 "Containment" を書き直し。試験は test/mixed1443.test.ts の末尾 (fixture
  test/fixtures/m1443-containment.json、生成 experiments/m1443-containment-fixture.mjs。52 式 + clm 6 式、修正前で落ちる)。
  台帳 MX7 (0.14.0 から、高)。
- e5 は統計の原理から来る規則ではなく、lmerTest の出力が示す規則 (仕様にそう書いた)。lmerTest の目的 (同じ表を出す) に
  合わせて真似る。外部の読み手は使っていない (出力だけで規則が決まった)。

## 5. 回帰 (前半) (2026-12-12、セッション 78)
- ユーザーの決定 (2026-12-12): 1.44.3 は公開せずに、独立レビューを回帰 → メタ分析まで続ける。
- 回帰は約 1.5 万行あるので 2 つに分けた。前半: rq・nls・selfStart・rlm・glmNb・betareg・tobit・multinom (約 6700 行)。
  後半の予定: clm・polr・gee・glmnet・aovTables・loglin・bradleyterry・mle。lm・glm は 1.44.1 の共通部のレビューと
  1.42.1 の点検で済み。依頼文は briefs/debug/review-prompt.md の形 (R の公開の出力との比較を許す)、報告は
  experiments/review1443-regression1.md。
- 報告 (エージェント約 17 万 token): 確認済み 7 件・推定 1 件 (黙って誤る数は 0)。G1〜G4・G7 は R 4.6.2 と比較。私も全件を再現。
- 修正 (test/regression1443.test.ts、修正前のコードで 7 件とも落ちる):
  - G1: 自己開始の開始値を、パラメータの名前でなく SS の呼び出しの中の位置で (nls.ts の selfStartCall: 位置ごとの R の
    文書の名前に対応づける)。`SSlogis(x, a, m, s)` (×1000)・`SSmicmen(conc, V, Km)`・`SSmicmen(conc, K, Vm)`・
    `SSasymp(t, a, b, c)`・`SSfpl(x, lo, hi, m, s)` が R と一致。
  - G2: x は SS の入力の列 (SSfol は 2 つ目の時間)。SSfol の lCl の開始値は lKe・lKa の開始値の下での最小二乗の尺度
    (Dose と応答の単位に従う)。Dose 0.402・402、時間 ×60 が R と一致。
  - G3: nls の欠損の重み (NaN・null) はその行を欠損として落とす (R の na.omit)。負・無限はエラーのまま。
  - G4: multinomPredict の newdata で、式の中の因子 (`factor(g)`) は列の有無を確かめず design に評価させる (新しい水準・
    欠けた列はこれまでどおりエラー)。
  - G5: すべての行の重みが 0 の応答の水準に警告 (nnet は無言、D1458 design-choice)。
  - G6: nlsPredict でモデルの変数が newdata にないときエラー (すべて NaN だった)。
  - G8 (推定とされたもの): multinomSummary の擬似 R² の n を重みが正の行の数に (D0744 の「モデルが使った行」どおり)。
  - G7 (port 以外の lower/upper はエラー、R は警告して無視) は D0401 で記録済みの設計なので直さない (一度直して戻した)。
- TSDoc 2 か所と日本語版の訳、台帳 RG1〜RG5。M1 の試験の JSON の import に `with { type: "json" }` を足した (tsc の誤り、
  vitest は通っていた)。

## 6. 回帰 (後半) (2026-12-12、セッション 78)
- 範囲: clm・polr・gee・glmnet・aovTables・loglin・bradleyterry・mle (約 7700 行)。報告 experiments/review1443-regression2.md。
  土台 bd8936f6。
- 報告 (エージェント約 20 万 token): 確認済み 12 件 (高 6・中 2・低 4)・推定 2 件 (H13・H14)。
- 修正は別の独立エージェント 1 体 (約 20 万 token、指示は 12 件 + H13・H14 を R で確かめて R が当てはめるなら合わせる。
  H12 は推奨どおりエラーに (R の loglm は受け付ける、D1459))。私が src の差分 (83 行) を読んで妥当と判断。
  - H1・H10: polr の式の offset() の列を frame の変数に、offset の選択肢を "(offset)" に (欠損の行を落とす、長さの違いは
    "variable lengths differ")。H2・H3・H4: glmnet・cvGlmnet の欠損の限度・ラベル・fold はエラー。H5: loglm の因子の
    NaN・undefined は欠損。H6: dummyCoef は当てはめの対比。H7: clmPredict の埋め方に重み。H8: btm は欠損の選手の対戦を
    落とす。H9: 正規表現。H11: 多項の offset の長さ。H12: 負の度数はエラー。
  - H13・H14 は R が当てはめた (Inf の penalty.factor はその変数を除き、尺度の合計では 1 と数える。lambda は並べ替える) ので
    R に合わせた。残る端: penaltyFactor = (0, Inf, 0, 0) は R が当てはめ、rStats.js は lambdaMax 0 でエラー (追わない)。
  - 私の確かめ: polr で式と選択肢の両方の offset は、修正前から "specify the offset in the formula or options, not both" の
    エラー (R 4.6.2 の polr も両方で止まる)。一度「足す」に変えかけて戻した。
  - 試験 test/regression1443b.test.ts 14 件 (修正前で 14 件とも落ちる)、関係する 45 ファイル、tsc、差異の検査。
  - 台帳 RG6〜RG12。

## 7. メタ分析 (2026-12-12、セッション 78)
- 範囲: src/models/metaAnalysis.ts と src/meta/*.ts (約 7700 行)。報告 experiments/review1443-meta.md。土台 f9a1ea77。
- 報告 (エージェント): 確認済み 13 件 (高 7・中 6 のうち K7〜K11 が中・低 2)・推定 1 件 (K14)。**未修正** (セッション 78 の
  終わり。ユーザーがセッションを更新するため)。要点: K1 predictRma の数値ベクトルの newmods (2 つ以上の調整変数)、K2 調整変数の
  欠損で列ごと落ちる (rma・rmaMv・rmaGlmm・metareg)、K3 trimfill が HK と levelMa を引き継がない、K4 metainf・metacum が
  levelMa を無視、K5 metaSubgroup の tauCommon が methodTau を無視、K6 regtest が調整変数を落とす、K7 regtest の未知の
  predictor、K8 netmeta の referenceGroup、K9・K10 長さの検査、K11 式の mods の欠損で誤ったエラー、K12 slab の長さ、K13 btt
  の範囲、K14 baujat の対応 (推定)。

## 8. メタ分析の修正 (2026-12-12、セッション 79)
- 修正は独立エージェント 1 体 (約 22 万 token、土台 72852731)。依頼は回帰の後半と同じ形 (最小の修正・1.44.3 のコメント・
  1 件ずつの試験・修正前で落ちる・R と違えるなら差異の DB・訳・コミットしない・クリーンルーム)。
- 中身: K1 predictRma の数値ベクトルは調整変数 2 つ以上で 1 行に。K2 冗長な列の判定を有限の行だけで (NaN・Inf の列が
  落ちなくなった)。rma・rmaGlmm はエラー (D1335 の方針、D1460 で R との違いを記録)、rmaMv は行を除く (Inf は R と同じく
  止める)、metareg は研究を除き注記に数える。K3・K4 MetaResult に levelMa を足し、trimfill・metainf・metacum が使う
  (trimfill は HK も)。format に「統合区間の水準」の 1 行が増えた (8 言語、スナップショット 1 件)。K5 tauCommon は
  overall の methodTau。K6 regtest は fit の調整変数を残す (予測変数は最後の列、lm の linearRegression を p 列に)。
  K7 "ni"・"sqrtni"・"sqrtninv" を足し (4 種 × rma/lm が R と一致)、それ以外はエラー。K8 referenceGroup を netmeta の
  規則 (完全一致 → 大文字小文字を無視 → 一意な先頭、probe fix2) で照合、無ければ netmeta の文でエラー。K9・K10・K12
  長さの検査。K11 式の frame が落とした行は NaN の行で戻し呼び出し側の方針に。K13 btt の範囲外は metafor の文。K14 baujat に
  studlab (R は seTE 0 で止まるので R では決まらない)。
- 残った端 (追わない): intercept なし・調整変数 2 つの rma で R の REML の tau2 0.0070・QE 5.956、rStats.js は 0・4.415
  (rStats.js の QE は手計算と一致、既存の QE の差異と同じ種類と思われる。probe fix3)。
- 私の確かめ: src の差分 (メタ 7 ファイル + format の辞書 8 ファイル) を読んで妥当と判断。試験 test/meta1443.test.ts 30 件
  (修正前で 27 件落ちる、3 件は正しかった所を守る)、関係する 50 ファイル、tsc、api-ja-extract stale 0、差異の検査。
  台帳 MT1〜MT9 (K を 9 項目にまとめた)、docs/reliability.md (英日) を生成し直した。
- 全体の試験 (修正後の作業ツリー): Node 24 は fuzzCoverage の 4 件だけ落ちた (K7 で足した predictor の 3 値が網羅の
  factors になかった)、Node 22 はそれと既知の precleanroomBits の 4 件。factors/tests.json の regtest の predictor の
  1 行だけ機械の生成に合わせ (--write-factors は他のファイルも書き換えるので使わず手で)、`--write-todo` で 3 値を todo に
  (照合は test/meta1443.test.ts の R の値 (probe fix1) で済み、網羅の配列には入れていない)。fuzzCoverage は通過。

## 9. 検定 (前半) (2026-12-12、セッション 79)
- ユーザーの決定 (2026-12-12): 1.44.3 はまだ公開せず、レビューを続ける。検定 (src/htest、約 3 万行) は分けて、まず前半
  (tTest・wilcoxTest・varTest・ksTest・normalityTests・ansariTest・brunnerMunzelTest・onewayTest・aov・rankTests・
  leveneTest・cor・testFormula・groups、約 4800 行)。報告 experiments/review1443-tests1.md、土台 a3bc7422。
- 報告 (エージェント約 21 万 token): 確認済み 5 件 (高 1・中 3・低 1)。私も T1・T3・T4・T5 を再現。
- 修正 (別のエージェント約 16 万 token、test/tests1443.test.ts 19 件、修正前で 17 件落ちる):
  - T1: `aov(x, g)` は入力の順のまま `aov("y ~ g")` と同じ道で (残差が群の順に並べ替わっていた)。私の確かめ: 欠損で空に
    なる群・null のラベル・数のラベル (2, 10, 1) で修正前後を比べ、修正後が入力の順で正しい。
  - T2: Error() の項でも naAction "fail" は "missing values in object"。T3: blockData は式全体を評価 (log(y) ~ w | b)、
    群とブロックは名前だけ (R と同じエラー)。T4: naNumber(...) ?? 既定値 (null は NaN の検査で止まる)、D1461
    (brunnerMunzel の confLevel NaN/null はエラー、lawstat は NA の区間)。T5: Pair() の引数に式。
  - 既存の試験 test/groupLabelsMissing.test.ts の aov が落ちた (行の記録が入力に対応するようになった、設計どおり)。aov だけ
    rows・inputRowCount・naAction を比較から外し、それらが入力と対応することを別の it で確かめる形に私が直した。
  - 台帳 TS1〜TS4 (T5 は TS3 にまとめた)。全体の試験 Node 24 通過 (12817 件)、Node 22 は既知の precleanroomBits の 4 件だけ。

## 10. 検定 (表と割合) (2026-12-12〜13、セッション 79)
- 範囲: tableTests・chisqTest・fisherTest・propTest・binomTest・poissonTest・mcnemarTest・mantelhaenTest・twoByTwo・
  boschlooTest・binomCI・trendTests (約 4800 行)。報告 experiments/review1443-tests2.md、土台 9c64c5fa。
- 報告 (エージェント約 18 万 token): 確認済み 5 件 (高 1・中 3・低 1 相当)。私も U2〜U5 を再現、U1 は 4×4・n=120 で 1.7 秒を確認。
- 修正 (別のエージェント約 17 万 token、test/tests1443b.test.ts、修正前で 12/13 落ちる):
  - U4: types.ts の checkNotCharacter (chisqTest・propTest・propTrendTest、binomTest は R の文、fisherTest は入口の検査)。
  - U2: naNumber(...) ?? 既定値 (binomTest・propTest・poissonTest・fisherTest・mantelhaen・tableTests・binomCI・oddsRatio)、
    D1463 (poissonTest の度数 1 つで confLevel NaN/null はエラー、R は NA の区間)。U3: orderedGroups で重複の水準はエラー。
    U5: ベクトル 1 本はエラー。
  - U1: 網の仕事量 (経路を運ぶ 1、セルの組 10、経路をためる 10) に上限。エージェントは 5e7 (約 4 秒) にしたが、それだと修正前に
    値を返していた表 (各度数 9 の 4×4 など) も断るので、**ユーザーに確認: 「落ちないことだけ守る」**。私が測った:
    各度数 9 の 4×4 (n=144) は 6.6e7・4.6 秒・0.86 GB、4×4・n=200 は 4.1e8・34 秒・4.0 GB (落ちる寸前)。メモリは仕事量に
    ほぼ比例 (1e6 あたり約 10 MB) なので上限を 2e8 に (5×5・n=250 は 17.7 秒・2.5 GB でエラー)。コメント・TSDoc・訳・
    D1462 を直し、n=144 が値 1 を返す試験を足し、tests1443b を test/heavy.json に (U1 の試験が 20 秒前後)。
  - 全体の試験 (上限 5e7 の版): Node 24 通過 (12831 件)、Node 22 は既知の 4 件だけ。上限を 2e8 にした後は fisherTest と
    heavy.json に関係する 17 ファイル (266 件)・tsc・差異の検査・api-ja stale 0。台帳 TS5〜TS9。

## 11. 検定 (多重比較・pAdjust・free1way・grubbs・効果量) (2026-12-13、セッション 79)
- 範囲: multipleComparisons・conoverNemenyi・williams・pairwise・scheffe・pAdjust・dunnett・free1way・grubbs・effectSize
  (約 4500 行)。報告 experiments/review1443-tests3.md、土台 a592a61a。
- 報告 (エージェント約 18 万 token): 確認済み 6 件 (高 4・中 2)。5 件は free1way の欠損。私も V1・V3・V6 を再現。
  dunnettTest は k = 50 で 41 秒だが R も 159 秒 (所見でない)。
- 修正 (別のエージェント約 15 万 token、test/tests1443c.test.ts 9 件、修正前で 8 件落ちる):
  - V1〜V5: free1way の欠損の判定を `complete` の 1 か所に (y・群・ブロック・event・重みの null・undefined・NaN)、nbins の
    分位点も同じ行で。R と例を足して照合 (fix1)。私の確かめ: 重みの null・NaN は行を落とした結果と一致。
  - V6: 数の選択肢は naNumber、論理値・文字列の選択肢の null は新しい `rejectNullOptions` (src/internal/missing.ts) で R の
    文のエラー。free1way の mu・cohensD の mu に NaN の検査を足した (NaN を黙って返していた)。
  - 残り (直していない): free1waySummary・free1wayConfint・powerFree1wayTest の選択肢の null (power では null に別の意味)、
    etaSquared などの論理値、matchChoice を通る alternative の null は "Cannot read properties of null" の TypeError、
    free1way の `@throws` の "missing values in the response" は古い (欠損の応答は落ちる)。
  - 台帳 TS10・TS11。全体の試験 Node 24 通過 (12841 件、上限 2e8 の fisherTest を含む)、Node 22 は既知の 4 件だけ。

## 12. 検定 (ROC と診断の検定) (2026-12-13、セッション 79)
- 範囲: timeROC・roc・rocTest・rocVar・smoothRoc・rocVenkatraman・ciCoords・multiclassRoc・diagnosticTests (約 5000 行)。
  報告 experiments/review1443-tests4.md、土台 277f4053。
- 報告 (エージェント約 19 万 token): 確認済み 6 件 (高 4・中 1・低 1)。私も W1 (Z -0.4、R -0.2259) と W4 を再現。
- 修正 (別のエージェント約 19 万 token、test/tests1443d.test.ts 10 件、修正前で 9 件落ちる):
  - W1: pairedCurves の近道は残した行の添字まで一致するときだけ (応答が違う場合は R と同じくそのまま)。powerRocTest の
    2 曲線も pairedCurves を通す (分散と共分散が別の曲線から取られて混ざっていた)、D1464。
  - W2・W3: multiclassRoc の列ごとのスコアの null は欠損、欠損はその列の曲線からだけ落とす (R 0.868056)。網羅の試験の既知の
    差異 UNRESOLVED-roc-3 がこれで解けたので test/fuzz1351-tests-roc.test.ts の KNOWN から私が外した。
  - W4: timeRocData に kept を足し、timeROCCompare は残した行が違えばエラー (R の compare は確かめずに引く)、D1465。
  - W5・W6: 数は naNumber、論理値・文字列は rejectNullOptions、matchChoice・matchAlternative は null で選択肢の名前を言う
    RangeError (undefined の既定値と既存の文は変えない。ROC 以外の約 80 か所は名前を渡していないので 'arg')。
  - 台帳 TS12〜TS15。全体の試験 Node 24 通過 (12851 件)、Node 22 は既知の 4 件だけ。

## 13. 検定 (サンプルサイズと検出力) (2026-12-13、セッション 79)
- 範囲: sampleSize・pwr・trialSize・sampleSizeExtra・power・gsdesign・webPower・selectionDesign (約 5100 行)。
  報告 experiments/review1443-tests5.md、土台 8aafaf92 (依頼文の土台を私が書き間違え、送り直した)。null が「解く量」の
  所は所見にしないと依頼に書いた。
- 報告 (エージェント約 21 万 token): 確認済み 8 件 (高 2・中 4・低 2)。私も X1・X2・X4 を再現。
- 修正 (別のエージェント約 19 万 token、test/tests1443e.test.ts 15 件、修正前で 14 件落ちる):
  - X1: pwrAnovaTest の k・n、pwrF2Test の u・v を solveSize に (効果 0 はエラー)、D1466 (pwr の u の 1.438)。
  - X2: wpRmanova の n は target > alpha と |g(root)| ≤ 1e-8 を要求。X3: 非劣性の到達の確かめは n を解くときだけ。
  - X4: powerTTest の sigLevel が [0, 1] の外で power.prop.test の警告、D1467 (fuzz1351-tests-Bpower の KNOWN に 1 件)。
  - X5・X6: 解かない選択肢の null はエラー (報告にない gsdesignBinomial の pooledVariance・epiSssimpleestb/c も)。
  - X7: gsdesign の power ≤ 片側の水準はエラー、D1468。X8: nfractional の TSDoc、sidedTest の検査。
  - option-keys.mjs --write で SSIZE_PAIRED2X2_KEYS の並びだけ変わった (中身は同じ)。
  - 残り: wpRmanova の power 0.0501 は WebPower がエラー、rStats.js は本当の根 2.0226 (前からの違い)。
  - 台帳 TS16〜TS20。全体の試験 Node 24 通過 (12866 件)、Node 22 は既知の 4 件だけ。

## 14. 検定 (同等性・一致・mcreg ほか、検定の最後) (2026-12-13、セッション 79)
- 範囲: tostExtra・tTOST・equivalence・mcreg・polycor・iccPsych・blandAltman・blandAltmanMore・agreement (約 5900 行)。
  報告 experiments/review1443-tests6.md、土台 4ee896fa。
- 報告 (エージェント約 24 万 token): 確認済み 7 件 (高 1・中 3・低 3)。私も Y1・Y7 を再現。
- 修正 (別のエージェント約 22 万 token、test/tests1443f.test.ts 11 件、修正前で 10 件落ちる):
  - Y1: cronbachAlpha は定数の項目を先に除く (psych と同じ値)。Y7: 2 項目の alphaDrop は NaN のまま、D1469 (psych の値は
    「2 項目の共分散 ÷ 残った項目の分散」と一致するが alpha ではなく、文書にも説明がない)。
  - Y2: polyserial の定数・無限の x はエラー (D1318 を更新)。Y3: tTOST の定数の差に TOSTER の警告と理由のあるエラー、D1470。
  - Y4: null の選択肢 (mcreg の naRm も)。Y5: logTOST の MET の注記は照合後の値で。Y6: polychor の 3 番目の引数。
  - 網羅の試験の KNOWN から 2 件外した (fuzz1351-tests-htestA2 の NEW-htestA2-3、htestAagree の alpha)。
  - 私の後始末: fuzzCoverage の tTOST・tsumTOST の群が変わった → factors/tests.json に groupsEdited: true (F4 と同じ)。
    na-normalize --check が前のコミットの 4 ファイル (power・webPower・selectionDesign・smoothRoc) で「変わる」と言っていた
    (手書きの import の naNumber と生成の import が重なる) → 生成の行に naNumber、手書きの行は rejectNullOptions だけにして 0 件。
  - 残り: bootTTOST の対応のある定数の標本 (区間 NaN で警告なし、rmCorrection では推定値も NaN)、D1469 を報告にするかは未定。
  - レビューのエージェントが repo の直下に使い捨ての p7.mjs・p14.mjs を残した (未追跡。消すかはユーザーに聞く)。
  - 台帳 TS21〜TS24。全体の試験 Node 24 通過 (12877 件)、Node 22 は既知の 4 件だけ。

## 15. 残りの分野は GLM-5.3 Flash に外注 (2026-12-13、セッション 79)
- ユーザーの決定: 残りの分野も全部レビューしたいが Claude の token が残り少ないので、OpenRouter の **z-ai/glm-5.3-flash だけ**
  に外注 (他のモデルは使わない)。出力の上限は最大の 131072 に (切れると無駄、ユーザーの指示)。
- 道具 scripts/glm-review.mjs、依頼文 briefs/debug/glm-review-prompt.md、範囲 briefs/debug/glm-parts.json (17 部分、各 6000 行
  まで)。流れ: 2 巡のレビュー (2 巡目は既出以外) → 存在しない名前を呼ぶスクリプトを直させる → スクリプトを閉じ込めて実行
  (Node の --permission で dist と作業フォルダの読み取りだけ、ネットワークは sandbox-exec で禁止。書き込み・子プロセス・
  鍵の読み取り・fetch が拒まれるのを確認) → R は検査器の後に docker (ネットワークなし) → 出力を GLM が判定 (script_error は
  1 回だけ直させる) → experiments/review1443-glm-<part>.md・.json。
- 事故: 最初の試走で鍵のファイルの注釈の行まで認証ヘッダーに入れ、エラーの文に鍵が出た。ユーザーが鍵を作り直した。
  今は # の行を読み飛ばし、エラーの文から鍵を伏せる。
- 試走 (smoothing): 1 回目は所見 1 件で T.stats.loess を呼んだ。dist/rstats.js に各分野の関数がない (573 個) と分かり、
  すべての入口をまとめた T (917 個) に。--reuse で所見を再利用して判定をやり直せる。11 件中 GLM の確認 5 件 (偽の警報を含む:
  G2 の naAction "fail" はライブラリの名前の付け方)。1 部分あたり約 0.07 ドル。
- 全 17 部分のうち 15 部分のレビューが終わった (special1・special2 は流し中)。鍵の週の上限 2 ドルに達し、ユーザーが上限を
  上げた。reasoning.max_tokens は提供元 (Modal) が無視するので effort に (レビュー "medium"、修正 "low")。
- 修正も GLM に外注 (ユーザーの決定): scripts/glm-fix.mjs、まとまり briefs/debug/glm-fixes.json。文字列の置き換えと vitest を
  返させ、当てて新しい試験・関係する試験 (最大 40)・tsc を流し、落ちたら 1 回だけ直させ、駄目なら戻す。通ったら修正前の
  コードで新しい試験が落ちるのを確かめる。1 回目: descriptive 7・multivariate 3・plot 1・loess 3・arima 2・時系列 4 = 20 件
  (どの試験も修正前で落ちる)。戻したもの: plot H1 (空の ecdf は意図した設計、既存の試験)、smoothing G4 (R と照合済みの試験を
  壊した、保留)。私が戻したもの: plot G1 (GLM の R のコードが自分で "n = " を作っていた。R の図は "N =")。
  全体の試験 Node 24 通過 (12897 件)、Node 22 は既知の 4 件だけ、api-ja stale 0、na-normalize 0。台帳 GL1〜GL5。
- 2 回目の修正 (GLM): numerics 5・distributions 3・random 2・optim 1・linalg 2 = 13 件 (どの試験も修正前で落ちる)。
  numerics の修正が spline の TSDoc と本体のあいだに補助関数を挟み、@category の試験 (categories.test.ts) を壊した (random の
  まとまりの関係する試験で見つかった) → 私が補助関数を TSDoc の前に移した。台帳 GL6〜GL9。special2 は所見 0、special1 は
  入力が 13 万 token で考える過程が止まらず、effort "low" で流し直し中。
- 2 回目の修正の全体の試験: Node 24 で precleanroomBits の G4・G5 が新しく落ちた (linalg G3 の長さ 0 の演算 177 例・outer の
  文・spline の method を先に確かめる 6 例: どれも意図した変化、R で matrix(1:4, 2) + numeric(0) は numeric(0) を確認) →
  precleanroomBits.test.ts に decidedPatterns (名前のパターンと理由) を足した。Node 24 通過 (修正後 15/15)、Node 22 は既知の
  4 件だけ (emmeans の 320 群は同時に流した負荷で落ち、単独では通る)。

## 16. null の選択肢の一掃 (機械、2026-12-13、セッション 79)
- ユーザーの決定: 浅い型は LLM でなく機械で全 src を一掃する。scripts/option-null-sweep.mjs (TypeScript 5 の型検査器で静的に、
  1129 か所: 上流の naOptions を追えず偽の警報が多い) と、契約の監査の新しい性質 option-null (test/helpers/contract.ts:
  JS の選択肢を 1 つずつ null にして、外したときと同じ答えなら「黙って既定値」、外すと答えが変わる例だけ) を作った。
  網羅の配列の全 189 ファイルで 583 組 (関数と選択肢、所見 1805)。
- ユーザーの決定: 型が null を許さない選択肢の null はエラー。分布・乱数の母数 (naOptions で NaN) は 12-12 の決定どおり NaN
  のまま (確認した)。実装: scripts/option-keys.mjs が src/internal/nullableOptions.ts を生成 (型が null を許すもの・分布と
  乱数の naOptions の数・関数が自分で扱うもの (rejectNullOptions・=== null・naNumber/matchChoice/matchAlternative の第 1 引数・
  手書きの HANDLED_ELSEWHERE と briefs/debug/null-handled.json)。checkOptions がそれ以外の null を
  "option 'x' of f is null (R's NA); leave it out for its default" で止める。test/optionNull1443.test.ts。
- 調整: 広い除外 (選択肢を関数に渡す形) と分布以外の naOptions の除外は、NaN を既定値として扱う所で null が既定値のまま
  だったので外した。これまでの修正の試験 (R に忠実な個別の扱い) が落ちた組は除外の一覧へ (自動で足して通るまで)。
  網羅の試験の acf は R の NULL を未指定に写すよう直した。
- 結果: 一掃は 583 組 → 77 組。残りの 3 組を直接呼んで確かめるとライブラリは正しい (null はエラーまたは NaN): 網羅の試験の
  呼び出しの写し方が選択肢を組み立て直すときに null を落としていると判断。全体の試験 Node 24 通過 (12914 件)、Node 22 は
  既知の 4 件だけ。
- 深い型の GLM のレビュー (8 部分) と点検は experiments/review1443-glm-triage.md の 3 回目。
- 深い型の修正 (GLM): 4 件を 1 件ずつのまとまりに (1 件の失敗で他が戻らないように)。dhyper は 1 回目に log = true で 0 を返し
  R と照合済みの 88 件を壊して戻された → 「対数では -Infinity」の注意を足して通った。distSummary・naiveBayes・caCoord も通過
  (どれも修正前で落ちる)。前に私が入れた試験の 2 行の tsc の誤り (exactOptionalPropertyTypes) も、この修正の確かめで見つかった
  (全体の試験は vitest だけなので tsc は別に流す)。台帳 GL10〜GL12。
