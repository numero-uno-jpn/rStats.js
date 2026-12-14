# 1.44.5 の記録: NaN の選択肢の一掃

計画 ~/.claude/plans/quiet-weaving-meadow.md (ユーザーの承認 2026-12-14、「任せます」)。作業ブランチ dev/nan-1.44.5 (main 6d7e7182 から、手元だけ)。

## 1. 測る (2026-12-14、セッション 80)
- 契約の監査に性質 option-nan を足した (test/helpers/contract.ts の optionNaN: 有限の数の選択肢を 1 つずつ NaN にし、外したときと
  同じ答えなら報告。外すと答えが変わる例だけ)。`CONTRACT_ONLY=option-nan node scripts/contract-run.mjs <dir>`。
- 全 189 ファイルで 76 組 (49 関数) と crash 8 件 (3 関数: classIntervals から kmeans の nstart = NaN で TypeError、specPgram の
  pad で "Invalid array length"、ar の orderMax で TypeError)。
- ライブラリに NaN が届いたかを一時的な仕掛けで確かめた (checkOptions と contract.ts、コミットしていない): 65 組は NaN が
  届いて既定値になった (ライブラリの側)。例: naiveBayesPredict の eps・threshold、metagen などの levelMa・levelPredict・
  levelHetstat、boxTest の fitdf、ppoints の a、ksmooth の bandwidth、qmvt・qmvnorm の maxpts、process.capability・qcc・cusum・
  ewma の stdDev や center、confint.rma・predict.rma の level、monthdays・easter の期間。11 組は試験の写し方 (haven の n_max は
  名前の付け替えで仕掛けに映らなかった、rma.mv の rho などは試験が NaN を「推定」に写す)。

## 2. 中心の検査
- checkOptions: NaN の数の選択肢は "option 'eps' of naiveBayesPredict is NaN (R's NA); leave it out for its default"。
- 例外 NAN_OPTIONS (src/internal/nullableOptions.ts、scripts/option-keys.mjs --write で生成): 分布・乱数の母数 (naOptions の数)、
  関数が `Number.isNaN(options.x)` で自分で確かめるもの、briefs/debug/nan-handled.json (理由つき)。
- nan-handled.json の中身:
  - NaN に意味のあるもの: approx の yleft・yright (規則 1 の既定値)、tmerge の tdcstart (既定値 NaN)、metamean・metarate・metaprop の
    nullEffect (既定値 NaN = 検定なし)、rmaMv の sigma2・tau2・rho・gamma2・phi (NaN = 推定)、pivotWider の valuesFill (埋める値)、
    readSav などの nMax (haven の n_max = NA は全部を読む)。
  - NaN が結果に伝わるもの: distSummary のすべて (分布の母数の要約)、mad の center・constant、meanAD の center。
  - 関数が自分の文 (R の文) で確かめるもの: 全体の試験と precleanroomBits で分かった組 (diff の lag、mean の trim、uniroot の
    fLower・fUpper、grad・hessian・jacobian の eps、seq の by・lengthOut、diag の nrow、prcomp の rank、coeftest の df、optimize の
    tol、svd の nu・nv、fisherTest の B、pretty の偏り、powerTTest の delta、pwr の効果量、lmer などの論理値の選択肢 ほか)。
- 1 回目の全体の試験: 33 件が落ちた。precleanroomBits の変化 1665 件の内訳: 値 → エラー 910 (ほぼ distSummary、mad・meanAD の
  center: NaN が伝わるのが正しい → 例外)、エラー → エラー 755 (文だけが変わった: 関数の文を残す → 例外)。
- 例外を足した後の全体の試験 (Node 24): 1115 ファイル通過。
- 試験 test/nan1445.test.ts (代表の組、修正前のコードで 3 件が落ちる)。
