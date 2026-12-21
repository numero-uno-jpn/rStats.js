# 1.47.0 を「当面の完成版」にする計画

## Context

ユーザーは 1.47.x を当面の完成版にしたい。分かっていて手をつけていない所と、面倒で保留にしてきた所をすべて片づける
(2026-12-18)。3 体の Explore で棚卸しをした (引継ぎと ROADMAP、作業の記録・差異の DB・Issue、コードと試験)。
ユーザーの決定:
- **範囲:** 誤り・文書・訳の残りに加えて、UNRESOLVED の差 50 件、照合の網羅の残り (todo.json)、spec の未記入の欄、rstats-ui の残り
- **決定済みの項目:** すべて見直す
- **機能:** 決定で外した小さな機能と、R への報告の仕上げは入れる。大きな新しい分野 (nlme・boot・mgcv・G*Power の全範囲・car の Anova (glm)・glmer.nb) は入れない
  (「機能の追加は入れない」もあわせて選ばれていたので、こう解釈した。違えば承認のときに直してほしい)
- **公開:** 全部まとめて 1.47.0 (と rstats-ui 0.3.0) を 1 回で
- **担当:** 分担。R の実験と数の照合は Claude、訳・文言・道具・仕様の欄の記入は ChatGPT、レビューは別の ChatGPT

数週間の規模になる。状態は repo の `briefs/w147/completion-plan.ja.md` (この計画を写す) と HANDOFF の先頭で引き継ぐ。
作業ブランチは今の dev/w-1.47 (worktree `.claude/worktrees/w147`) のまま。ChatGPT には今までどおり一時ブランチ chatgpt/w147-* で頼む。

## 進め方の原則 (これまでと同じ)

- クリーンルーム (R・GPL のソースは誰も読まない)。R の probe は流す前に `scripts/r-experiment-check.mjs`。
- R の誤りは真似ない。直すか、差異の DB (`node scripts/differences.mjs`) に理由を記録するか、のどちらかで閉じる。
- ChatGPT の会話は 3 つ。区切りごとに `experiments/w147/tools/check-branch.sh` で検査して check-N を push。
- 既存の計算を変えたら全体の試験。公開の前に Node 22 と Linux、独立レビュー。
- push・タグ・npm・報告の送付・ブランチの削除はユーザーの了承の後 (今回の作業の一時ブランチ chatgpt/w147-* の push は了承済みとみなす)。

## 作業の塊 (W0〜W10)

### W0. 進行中: 訳されない警告 227 種類 (① ChatGPT)
`experiments/w147/a/audit-untranslated.json`・依頼文 `experiments/w147/request-audit-a.ja.md`。chatgpt/w147-a2 を dev/w-1.47 から作って push し、① に渡す。

### W1. rStats.js の誤り・数の違い (Claude が R で調べて直す。実装が大きいものは仕様を書いて ChatGPT)
- glmnet の多項の切片が定数ずれ・係数が約 1e-3 違う (未調査)
- naInterp の手順 (D1444: 外部の読み手の手順を実装し R と照合)、時系列の端の NA (D1443 を見直し、R と同じく受ける)
- nls の重み 0 の行の residuals・fitted (D1447)、geeglm の重み 0 の行の fitted が NaN (D1448)
- dataUsage の TODO 3 件 (`src/models/formulaExpr.ts:297`・`src/data/grouping.ts:81`・`src/models/survSplit.ts:180`、手本は `src/models/modelFrame.ts:120-124`)
- 1.46.0 の小さな所見: metamean の MLN で平均 0、survfit の id 欠測の行に variable がない、id がすべて欠測で空の結果 (R はエラー)、rocTest の dataUsage、ranktest の reported() の内側の結果
- aovEz の被験者間の因子 `__proto__` (`src/models/aovEz.ts:328`)
- glmConfint が重みの尺度 1e-10・1e100 で NaN、dnbinom の極端な値 (−3.6e34 → −116.05)、300 水準 × 3000 行の遅さ
- kmeans の centers 2.5 (R で確かめる)、wilcox の同順位の正確な区間 (R018: R-devel r91087 の直しに合わせる)
- 古い数値の残り: sd 以外の sqrt(variance()) の溢れ、gamma の x > 33 の精度、大きな次数の Bessel の遅さ、wilcox の m = n ≥ 510 の RangeError
- 「rStats.js の限界」の差: D1102 (glmer の最小化)、D1095 (lmer の 4e-306)、D1110 (emmeans の共変量 1e8 の桁落ち)、D1120 (pmvt の裾)、D1364 (負の誤差比をエラーに)
- R の規則が分からないままの差: D1046・D0909・lmer の df2・mcr の TS の同順位・free1way の D0942 と乱数 (外部の読み手 = ChatGPT に言葉と数式で聞き、R で確かめる)
- D0135 (omega の Heywood、判断が未決)、tobit の numericState・arima0 の scaledFit (未判断)
- 試験の環境: Node 22 の precleanroomBits 4 件 (記録の Node の主版を比べる、`test/precleanroomBits.test.ts`)、Node 24.19 の issue179・issue513 (今も起きるか)

### W2. 文書と訳 (ChatGPT、Claude が確かめる)
- format の日本語「真の{name}は」の空白 (`src/format/ja.ts:725-727`、名前が英字なら空白を入れる)
- 手引き 12 章の NaN → NA (英日)、D0616 (glm の式は今はある) の訂正、todo.json の $comment、ROADMAP の古い行 (D1419)
- 日本語の API のインラインコードの数の食い違い 4 件、用語集の候補 94 語 (`experiments/cs145-translate-ja-report.json`)
- format の 6 言語で英語のまま残った語 (npar・zh の df・es と pt の taper など) と、format-untranslated.json の語らしい項目の見直し
- accuracy.md の許容差の表、Issue #551 (Grubbs: DB に記録して閉じる)
- 上流で直って公開済みのもの (R003・R008・R044・D1442・R043・R069・D0078・D0101) は、公開されている分だけ文書と fixture を追随

### W3. UNRESOLVED の差 50 件 (Claude)
fuzz の試験の UNRESOLVED-* (棚卸しの一覧のとおり、分野ごとに 2〜6 件)。1 件ずつ設計した入力で切り分け、直すか、差異の DB に理由を記録して KNOWN の理由を書き換える。

### W4. 照合の網羅の残り (Claude が R を流す、配列の仕様は ChatGPT でもよい)
`briefs/check-1.35.1/todo.json` の関数 1 (naResid)・オプション 236・値 265 を網羅の配列 (fuzz1351) で R と照合。組み合わせ (2 つ組 10 万・3 つ組 6.8 万) は今回も対象にしない。

### W5. spec の未記入の欄 (ChatGPT、Claude は spec:validate と scaffold で確かめる)
rStats-CS の契約 925 の、警告 837・説明 632・結果の欄 587・制約 281・条件 56・preflight の規則 154・既定値の保留 7・
静的に書けない形 84 (まず一覧を出す道具を `scripts/rstats-cs/check-exports.mjs` に足す)。rstats-ui のヘルプの空き 149 はここから埋まる。
分野ごとに区切って ChatGPT に頼む (指示書は 1.45.0 の CS の作業の形を使う)。

### W6. rstats-ui の残り (0.3.0 として rStats.js 1.47.0 と一緒に公開)
警告の表示 (translateWarning)、0/1 の数の列を名義と見ない (`src/columnScales.ts:69-71,116-118`)、prop.mjs の往復の 1 件、
quantile の probs の説明、zh-Hans の括弧の揺れと用語表、デモの README の古い記述、既定値を渡さない規則の未確認 108 関数、
scaffold --check で既定が消える 9 契約、言語のファイルの分け方 (決める)、機械翻訳の 6 言語の見直し (別のモデルでの点検で代える)。

### W7. 決定済みの項目の見直し
special1b1 の深い点検、極端な尺度で黙って NaN になる関数の残り、網羅の配列の 1e±150 と多数の水準、glm.nb の遅い交互の当てはめ、
非整数の y の逸脱度 (正しい式のまま: 方針どおり)、デモの読み込みのタイムアウト、D1443・D1436・D1429・D1418・D1493・D0678/D1325、
日付の iso の範囲外、1.47.0 の RB2 (層の照合) と RC4-1 (R の 17 桁の係数で厳しい照合)、Node 22 の試験の落ち (W1)。
**対応しない 35 件 (差異の DB の unsupported)** は、小さいもの (例: D0616 は誤記、D0899 の simulate、D0971 の retFit、D1007 の n.id、
D0612 の引数の再利用) を入れ、大きいもの (例: lme4 2.0 の共分散の構造、deSolve の適応解法、survey の集落・層、mjca の JCA、
omega のほかの因子法) は外す。段階 0 で一覧にして確認する。

### W8. 決定で外した小さな機能 (実装は ChatGPT、R の参照値は Claude)
rnegbin と当てはめの simulate、glm.nb の epsilon、glmer の .sigma の profile (基準を決めてから)、bootMer の semiparametric、
rma.mv の cvvc と gcd、confintRma の HT、epiR のほかの族、powerSurvEpi、coxph の残差 (martingale・deviance・Schoenfeld・partial)
と Cox の曲線の scale、pROC の ci.thresholds・ci.se・ci.sp と coords の入力・平滑化 (fitdistr・logcondens)、TOSTER の boot_log_TOST、
rq の推測 (iid・ker・boot、rank の iid: false)、GEE の jack・j1s・fij、survivalROC の NNE、rlm の init。
照合のイメージにない R のパッケージ (statmod・sp・clubSandwich・logcondens など) は、イメージに足して新しいタグで作る (Claude)。

### W9. R への報告の仕上げ (文面は ChatGPT と Claude、送るのはユーザー)
下書き 48 件・報告のない R の誤り 54 件 (`node scripts/differences.mjs due`)・候補 (R067、clmm の loglog/cloglog、lmerTest の contest、
haven の D1386/D1388、classInt の D1400)・1 月の追いかけ。先に ChatGPT で重複・修正済み・R core の態度を確かめる (記憶の手順)。
Issue #579 (外部の調査) もここで閉じる。

### W10. 片づけと公開
briefs/fit-state-fields を残すか、chatgpt/w147-* の削除 (archive の後) はユーザーに聞く。最後に公開の手順 1〜7 (HANDOFF の「公開の手順」) で
rStats.js 1.47.0 と rstats-ui 0.3.0、Studio への返事 (`~/.claude/plans/w147/reply-to-studio.ja.md` を最終の内容に直す)。

## 順序

- **段階 0 (Claude、半日):** この計画を `briefs/w147/completion-plan.ja.md` に写す。W7 の unsupported 35 件と見直しの項目を「入れる・外す・理由」の表にし、
  W8 で要る R のパッケージを確かめて、**ユーザーに 1 回だけ確認**する。W0 の push と ① への依頼。
- **段階 1 (並行):** ① = W0 → W2 の訳。② = W5 (spec の欄、分野ごとに長く続ける)。3 つ目 = W2 の文書と W6 の小さなもの、空けばレビュー。
  Claude = W1 (R で調べる順: 数の違い → 振る舞い → 道具)。
- **段階 2:** Claude = W3 と W4 (R を多く流す。fixture の作り直しは時間がかかるので後ろで)。ChatGPT = W8 の実装 (Claude が参照値と仕様を渡した順に)。
- **段階 3:** W7 の残り、W6 の警告の表示、W9 の文面。
- **段階 4 (公開の前):** 監査 (`npm run warning:audit`、未登録 0)、全体の試験 Node 24・22、Linux の関係するファイル、独立レビュー
  (src の差分を、文脈のない ChatGPT の会話で分野ごとに)、差異の DB の check、デモの例と R の値、文書の版の更新、公開。

## 主な場所

- 記録: `experiments/w147-log.md` (段階ごとの節)、作業の手順は HANDOFF の「作業の手順と道具」
- 棚卸しの元: HANDOFF.md、`briefs/handoff/HANDOFF-until-1.42.1.md`、ROADMAP.md の "Left out by decision"、`differences/entries/*.json`、
  `briefs/check-1.35.1/todo.json`、test の UNRESOLVED-*、`spec/rstats-cs/`、rstats-ui の `experiments/log.md`
- 道具: `experiments/w147/tools/check-branch.sh`、`scripts/warnings/collect-runtime.mjs`、`scripts/fuzz-array.mjs`・`fuzz-coverage.mjs`、
  `scripts/differences.mjs`、`scripts/rstats-cs/scaffold.mjs`・`check-exports.mjs`、`scripts/linux-test.sh`、`scripts/oracle.sh`

## 確かめ方

- 塊ごと: 直した関数の試験と R との照合 (fixture は `npm run oracle`、網羅の配列は fuzz1351 の手順)、差異の DB の check、
  `node scripts/fuzz-coverage.mjs` (todo の減り)、`npm run spec:validate` (未記入の数の減り)、ChatGPT のブランチは check-N。
- 公開の前: `npm run warning:audit` で未登録 0、全体の試験 Node 24 (全通過) と Node 22 (precleanroomBits も含めて全通過)、Linux、
  api-ja の stale 0、`node scripts/demo-examples.mjs --check`、rstats-ui の試験とブラウザの試験、公開後の確認 (npm・jsDelivr・Pages・デモ)。
