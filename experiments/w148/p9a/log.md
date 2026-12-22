# P9a: 公開の前の文書 (CHANGELOG・警告の 8 言語・rStats-CS の契約) の記録

土台 4217c9947 (dev/w148-p9a)。外部の LLM を呼ぶ道具 (translate-api-ja・translate-ja-todo・llm-fill の呼び出し・fill-warning-when・glm-review) は流していない。
llm-fill.mjs は applyAnswer を import して手書きの答えを入れただけ (ネットワークなし)。

## 1. CHANGELOG の 1.48.0 の節
- 各塊の changelog-lines.md と experiments/w148-log.md から 1.47.0 の節と同じ形で作成 (CHANGELOG.md の先頭)。見出しの日付 2026-12-23 と独立レビューの一文 (前書きの末尾 "(to be written)") は Claude が公開のときに直す。
- 差異は D1555〜D1593 を新規、書き直した項目を並べた (塊の名前は本文に出さない)。

## 2. 警告の 8 言語のカタログ
- 新しい警告 20 種を warningCatalog.ts と warnings/{en,ja,zh,ko,es,de,fr,pt}.ts に追加: lmer の REML 残差自由度 1・nsdiffs の検定の失敗・lmer/glmer の control の検査 (single-level・levels-vs-obs・nobs vs nRE ×2・nlev<5・rankZ ×2・rank deficient ×2・rescale・boundary singular・response constant)・ciSe/ciSp/ciThresholds の AUC 1・rmaMv の Hessian・simulate の事前重み・stlm の季節 ETS。
- forecast 9.1.0 の英語に変わった 10 項目の他 7 言語を確かめ、実質変わったもの (ets.frequency-too-high の「季節性を無視」→「季節性のないモデルを当てはめ」、nsdiffs.frequency-too-low、dm.negative-variance の引用符、末尾の句点) を直した。
- 「boundary (singular) fit」はメッセージ (既定) でも警告 (check.conv.singular = "warning") でもある。format は警告の一覧だけを訳すのでカタログに入れ、formatWarnings.test.ts の「メッセージは訳さない」の例から外した (理由をコメントに)。
- 台帳 experiments/w147/a/warning-catalog-supplement.json に出所 19 件を追加、test/warningInventory.test.ts の見本の値に nth を追加。
- warning-when.json に新しい 20 種の when を追加 (手書き)、spec/rstats-cs/warning-evidence.json は scaffold で再生成。

## 3. rStats-CS の契約
- spec:scaffold で新しい 14 関数 (ciSe・ciSp・ciThresholds・concordance・cumulRmaMh・leave1outRmaMh・lmerStep・lsMeans・ranova・clmConvergence・clmSlice・simulateGlm・simulateLm・rnegbin) の契約と、変わった引数・結果の欄を作り直した。
- spec:validate の不一致 194 → 0 (残っていた 5 件は wilcoxTest の digitsRank: 手書きの契約と共通の型 wilcox-test-options に足した)。
- 保留 (pending) の欄を埋めた: 新しい 14 関数 (ラベル・日英・制約・適用の条件・details・エラーの条件と trigger)、d/p/q 77 関数のベクトル引数の overload (スカラー overload の制約・説明を写した 698 欄)、lmer/glmer の weights・offset・subset・control (27 の下位の項目の説明つき)・start・mustart・etastart、ほか 20 関数の新しい選択肢、format/print/toBlocks の backtransf などの説明。
- 新しい 14 関数のエラーの trigger 12 件は実際に呼んで確かめた (メッセージ一致)。verify-claims.mjs (ローカル、LLM なし) を 20 関数に流した: 自分の主張に反証なし (smoothRoc の density の許可集合は基本の呼び出しが fitdistr でないための偽の反証。手書きの前からの項目 smoothRoc n・bw、survreg event、zTest sigmaX・confLevel の反証は前からのもの、今回は触っていない)。
- 残り (保留): errors.warnings の見直し待ち 86 (1.47.0 から。呼び出しの図から警告を排除できない関数の一覧)。

## 残り
- 全体の試験と npm run warning:audit の結果は最後の報告に。
- 判断待ち: なし。
