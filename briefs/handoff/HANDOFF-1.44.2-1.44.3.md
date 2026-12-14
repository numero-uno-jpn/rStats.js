# 引継ぎの記録: 1.44.2・1.44.3 (HANDOFF.md の「次にやること」から 1.44.4 の作業中に移した、2026-12-14)

**1.44.3 (独立レビューの続き) は作業ブランチ dev/review-1.44.3 (手元だけ) で作業中**。記録は
experiments/review1443-log.md (まずここを読む)。済んだもの (すべてコミット済み・試験つき):
- CSV の読み込み: 確認済み 13 件を修正 (test/io/review1443.test.ts)。ユーザーの決定: 全角空白は削る (文書に)、全角の数字・符号は
  列のすべてが数になるとき数に (警告)、NFC/NFD は別のまま警告。D1456・D1457、台帳 CS1〜CS7。
- 混合モデルのデータの経路: 6 件を修正 (test/mixed1443.test.ts)。台帳 MX1〜MX4。
- 混合モデルの推測の側: 5 件を修正 (M2 は R が一様でないので取り下げ)。台帳 MX5・MX6。
- 全体の試験: CSV と混合 (データの経路) の後の HEAD 0b70ee11 で通過 (推測の側の修正の後は関係する 39 ファイルだけ)。

- 推測の側の M1 (高): **修正済み (セッション 78、be2ff8b9)**。lmerTest の「含まれる」は各項の符号 1 (対比で符号化) の変数
  だけで判定する。設計した 22 式 (factors・anova・show_tests の公開の出力) で見つけ、別の 30 式 (clm 6 式を含む) で確かめた
  (review1443-log.md の 4 節、仕様 oracle/lmertest-behaviour.md の 2 節)。clmAnova も同時に直った。台帳 MX7。
  全体の試験: Node 24 は通過 (1089 ファイル)、Node 22 も既知の precleanroomBits の 4 件だけ。Linux は未実施 (公開前に)。

- 回帰の前半 (rq・nls・rlm・glmNb・betareg・tobit・multinom): 7 件を修正 (bd8936f6、test/regression1443.test.ts)。台帳 RG1〜RG5、D1458。

- 回帰の後半 (clm・polr・gee・glmnet・aovTables・loglin・bradleyterry・mle): 12 件 + 推定 2 件を修正 (f9a1ea77、
  test/regression1443b.test.ts)。台帳 RG6〜RG12、D1459。全体の試験 Node 24 通過・Node 22 は既知の 4 件だけ。

- メタ分析 (src/models/metaAnalysis.ts と src/meta/): 確認済み 13 件・推定 1 件 (K1〜K14) を**修正済み** (セッション 79、
  修正はエージェント、test/meta1443.test.ts 30 件、台帳 MT1〜MT9、D1460。review1443-log.md の 8 節)。全体の試験 Node 24
  通過・Node 22 は既知の 4 件だけ。K7 で足した regtest の predictor の 3 値は網羅の todo に (R との照合は試験で済み)。
  format の metagen に「統合区間の水準」の 1 行が増えた。

- 検定 (前半: t・wilcox・var・ks・正規性・ansari・Brunner-Munzel・oneway・aov・順位・Levene・相関・式・群): 5 件を修正
  (test/tests1443.test.ts、台帳 TS1〜TS4、D1461、review1443-log.md の 9 節)。全体の試験 Node 24 通過・Node 22 は既知の 4 件だけ。

- 検定 (表と割合): 5 件を修正 (test/tests1443b.test.ts (heavy)、台帳 TS5〜TS9、D1462・D1463、review1443-log.md の 10 節)。
  fisherTest の r×c の上限はユーザーの決定で「落ちないことだけ守る」= 2e8 手順 (約 2.5 GB・18 秒)。

- 検定 (多重比較・pAdjust・free1way・grubbs・効果量): 6 件を修正 (test/tests1443c.test.ts、台帳 TS10・TS11、
  review1443-log.md の 11 節。残りの小さな端もそこに)。

- 検定 (ROC と診断の検定): 6 件を修正 (test/tests1443d.test.ts、台帳 TS12〜TS15、D1464・D1465、review1443-log.md の 12 節)。

- 検定 (サンプルサイズと検出力): 8 件を修正 (test/tests1443e.test.ts、台帳 TS16〜TS20、D1466〜D1468、review1443-log.md の 13 節)。

- 検定 (同等性・一致・mcreg ほか): 7 件を修正 (test/tests1443f.test.ts、台帳 TS21〜TS24、D1469・D1470、review1443-log.md の 14 節)。
  **これで検定 (src/htest) の 6 部分すべてのレビューと修正が済んだ** (6 部分で計 37 件)。

- **残りの分野 (記述・多変量・時系列・因果・平滑化・描画・分布・乱数・数値・最適化・線形代数・特殊関数) は GLM-5.3 Flash に
  外注** (ユーザーの決定 2026-12-13、Claude の token の節約。モデルは z-ai/glm-5.3-flash だけ)。レビュー scripts/glm-review.mjs、
  修正 scripts/glm-fix.mjs、私の点検 experiments/review1443-glm-triage.md (GLM の「確認」の約 3 割は偽の警報)。
  修正 33 件 (台帳 GL1〜GL9)、保留 7 件 (triage の末尾)。review1443-log.md の 15 節。

- **null の選択肢は中心でエラー** (ユーザーの決定 2026-12-13): checkOptions と生成される src/internal/nullableOptions.ts
  (scripts/option-keys.mjs --write)。分布・乱数の母数は NaN のまま。新しい選択肢で null を自分で扱うなら HANDLED_ELSEWHERE か
  briefs/debug/null-handled.json に。契約の監査の性質 option-null で確かめる (CONTRACT_ONLY=option-null node scripts/contract-run.mjs)。
  review1443-log.md の 16 節。

**1.44.3 を 2026-12-13 に公開**: main 85d67be8 (作業ブランチ dev/review-1.44.3 の bd123d18 を 1 コミットに)、CI 緑 (Node 24・22・
browser)、タグ v1.44.3、npm 承認済み (staged fa7678e0)。main とタグの push はユーザーが `!` で。公開後の確認: npm の latest
1.44.3、jsDelivr の入口 19・公開版がたどる chunk 78 すべて 200 (手元の dist の参照で 1 件 404 に見えたのは手元のビルドが古いため)、
Pages の API 英日 1.44.3、公開中のデモ (playwright: v1.44.3、退避なし、エラー 0。1 回目は 503 で一時的)。
**次の版は未定** (候補: 保留の件 experiments/review1443-glm-triage.md、GLM が失敗した timeseries2・special1、網羅の試験の写し方が
null を落とす 77 組の整理)。手元の dev/review-1.44.3 を archive に push するか・消すかはユーザーに聞く。

**1.44.3 の公開の準備 (2026-12-13、ユーザーの決定「公開の準備に進む」)**: Linux の試験 (このブランチの試験 35 ファイル:
fisherTest の上限 2e8 が docker で SIGKILL → 1e8 に下げた。エミュレーションでは U1 の試験が 120 秒の時間切れ、CI の実機なら
約 10 秒の見込み)、独立コードレビューは GLM-5.3 Flash (ユーザーの決定) で main からの src の差分 8 まとまり: 確認 9 件、本物 0。
版上げ・CHANGELOG・各種の検査・全体の試験 (Node 24 通過、Node 22 は既知の 4 件) 済み。次: main に 1 コミット → CI → タグ → npm。

**ユーザーの決定 (2026-12-12): 1.44.3 はまだ公開せず、レビューを続ける**。検定 (src/htest、約 3 万行) は分けて進める:
前半済み → 表と割合済み → 多重比較ほか済み → ROC 済み →
サンプルサイズと検出力済み → 同等性・一致・mcreg ほか済み。次の分野はユーザーと決める (未レビュー: 時系列・記述・分布・多変量・平滑化・因果・数値計算・線形代数・特殊関数・乱数・描画など)。進め方はメタ分析・検定 (前半) と同じ (レビュー 1 体 → 私が再現 →
修正 1 体 → 私が差分を読み全体の試験・台帳・コミット)。公開前に Linux の試験と独立コードレビュー (main からの src の差分全体) を。

**1.44.2 を 2026-12-12 に公開** (読みやすい出力のデバッグの版、記録は experiments/format1442-log.md)。main 63c2fee4、タグ
v1.44.2、npm 承認済み (staged a06dc655)。CI は Node 22 の「pairs by 320 groups」が 61.6 秒で時間切れ (前回 37 秒、同じ実行の
Node 24 は 36 秒: 機械の揺れ) → 落ちたジョブだけやり直して緑。公開後の確認: npm の latest 1.44.2、jsDelivr の dist 97
ファイル (入口 19・chunk 78) すべて 200、Pages の API 英日 1.44.2、公開中のデモ (playwright: v1.44.2 を jsDelivr から、
退避なし、エラー 0)。作業ブランチ dev/format-1.44.2 は手元だけ (archive に push するか・消すかはユーザーに聞く)。
- 中身: 利用者のデータの列名をそのまま (src/internal/dataMark.ts の印)、辞書の欠け 約 470 を 8 言語に (常設の試験
  test/formatDictionaries.test.ts、許す一覧 test/fixtures/format-untranslated.json)、Jev (a) 3535 件・(b) 505 件、
  /format の独立レビュー 18 件と差分のレビュー 8 件をすべて修正 (test/format1442.test.ts)、台帳 FM1〜FM15。
- R018 は据え置き (ユーザーの決定)。反例 x = (1, 2, 2, 4)、y = (2, 3, 5, 5) を D0079 に。**ユーザーが PR#19404 に続きの
  コメントを送付済み (2026-12-12)、保守者の返事待ち**。ChatGPT の裏取り (experiments/r018-144/chatgpt-answer.md) も
  同じ結論 (端が最初・最後の差の外の裾が達成水準に入らない)。返事が来たら `differences.mjs report reply R018` で記録。
- 迷う訳の一覧 (外部の確認): experiments/format1442-translations-to-check.md。

次 (1.44.3 以降): 独立レビューを CSV の読み込み → 混合モデル → 回帰の各関数 → メタ分析の順に (2 分野続けて確認済みの
誤りが 0 なら止める)。依頼文は briefs/debug/review-prompt.md。注意: 時間の試験 (debug144-emmeans の 320 群、60 秒) は
CI の Node 22 で揺れる。また落ちたら制限を見直す。
