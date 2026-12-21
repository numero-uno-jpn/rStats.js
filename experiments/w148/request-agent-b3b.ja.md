# エージェントへの依頼文: B3b 混合の新しい選択肢の網羅の配列 (1.48.0)

渡すもの: request-agent-template.ja.md の本文 + 下の「この塊」。ブランチ・土台のコミット・ID の始まりは起動のときに書き込む。

---

## この塊: B3b 混合の新しい選択肢の網羅の配列 (fuzz1351)

- ブランチ: `dev/w148-b3b` (worktree w148a、土台は dev/1.48 の先端: 起動のときに書く)
- 記録: experiments/w148/b3b/log.md、CHANGELOG の行は experiments/w148/b3b/changelog-lines.md (Fixed・Differences があれば)
- 一時ファイル: `/Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/b3b/`
- 新しい差異の ID: 起動のときに書く

**背景:** 前の塊 B3 (混合モデル、dev/1.48 に取り込み済み) で lmer・glmer・lmerTest の選択肢と関数を足した。R とは fixture
(lmerWeights・lmerTestMore と試験 6 ファイル) で照合したが、網羅の配列にはまだ載せていない。B3 の記録 experiments/w148/b3/log.md の
「網羅の配列と記録の仕上げ」と「残り」に、配列の仕様の案がある (まずそこを読む)。

- 今の briefs/check-1.35.1/todo.json の B3 の分: functions 3 (lmerStep・lsMeans・ranova)、options 83、values 97、pairs 345、triples 89。
  B3 の前は functions 0・options 0・values 0・pairs 342・triples 87 だった (土台より前のコミット 4e5de2277 の todo.json)。
- **目標:** todo.json を B3 の前の状態に戻す。functions・options・values は 0 にし、pairs と triples には B3 の前からある項目だけを残す。
  fuzzCoverage の試験が通ること。

**項目:**

1. **配列の仕様** (briefs/check-1.35.1/arrays/fuzz1351-mixed-w148.json、名前は B3 の案のとおり)。対象:
   - lmer: weights・offset・subset・start・control の check の水準。軸は na・ties・weights0・weightsFrac・smallN・scale など、factors/mixed.json の axes
   - glmer: subset・mustart・etastart・control
   - lmerSummary・lmerAnova・lmerContest の ddf ("Kenward-Roger")、lmerPredict の newoffset
   - ranova の reduceTerms、lsMeans の which・pairwise・ddf・level、lmerStep の alphaRandom・alphaFixed・reduceRandom・reduceFixed・keep
   - bootMerLmer の type
2. **効果のない最適化の control のキー** (optimizer・optCtrl・restart_edge・boundary.tol・use.last.params・sparseX・standardize.X・autoscale・
   check.conv.grad・hess・nobsmax・nparmax・calc.derivs (lmer)・mod.type、glmer の tolPwrss・compDev・nAGQ0initStep): briefs/check-1.35.1/exempt.json に
   理由つきで入れる。**ユーザーの決定 (2026-12-22): これらは受け取って何もしない (エラーにしない)。** 値の検査 (知らない optimizer の名前・null の
   エラー) は試験で確かめれば足りる。なお glmer の calc.derivs・check.conv.nobsmax・nparmax は Hessian による vcov を変えるので exempt にしない
3. **生成 → R → 仕分け:** HANDOFF.md の「道具」の網羅の配列の手順のとおり (`node scripts/fuzz-array.mjs <name>`、R で流す、`--check`、
   `FUZZ_FROM_EXPERIMENTS=1 FUZZ_SUMMARY=<dir>` で種類ごとに仕分け、oracle/_<name>.R に写す、`FUZZ1351_ONLY='^fuzz1351-mixed-' npm run oracle -- fuzz1351`、
   `node scripts/fuzz-fixture-check.mjs`、コミットの後に `node scripts/fuzz-coverage.mjs --write-todo`)。分野の fixture の作り直しは長いので後ろで流し、
   出たらすぐコミットする
4. **仕分けで見つかったもの:** rStats.js の誤りは直す (計算のコードを変えたら全体の試験)。R の誤りや意図的な違いは差異の DB に記録する。
   既にある B3 の差異 (D1567〜D1573) で説明できるものは、その ID を仕分けに書くだけにする

**ユーザーの決定 (2026-12-22、前提として使う):** B3 の判断待ちはすべて推奨どおり (重み 0 の行は尤度から除く、offset を列の名前で渡したときの
予測は newdata のその列を読む、subset の rows・naAction は絞った後のデータに対する番号で添字は 0 始まり、名前は lmerStep・lsMeans、デモの例は今足す)。
glmer の .sigma のプロファイル (B3 の項目 6) は今のまま (NaN と警告、D0674) で、この塊ではしない。

**しないこと:** 新しい機能や選択肢の追加。B3 の外の分野の配列や todo の項目。confintLmer の sig01 の件 (found.md の A2 の項目)。
