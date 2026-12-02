# 1.34.0 の差異 DB への追加: 完了報告

`node scripts/differences.mjs` (add・set・tag・render) で `differences/` を更新した。手で直したのは `differences/document.json` の
1 か所だけ (D0973 の位置。下記)。R は使っていない。git は触っていない。

- 確認: `node scripts/differences.mjs render`・`check` (ok: 973 entries, 62 reports)、`npx vitest run test/differences.test.ts` (8 件通過)。
- 生成物も更新された: `docs/differences-from-r.md`・`docs/ja/differences-from-r.md`・`docs/differences/index.html`・
  `differences/STATUS*.md`、本文を引く報告のページ `differences/reports/R006・R007・R009・R040・R041・R042.md` (D0804・D0805 の本文が変わったため。
  送付済みの凍結した文 `reports/sent/` は変わらない)。
- 新しい項目はすべて review reviewed / claude / 2026-12-02 / note "from the 1.34.0 check"、evidence は各報告の実験・oracle・試験。
  `functions` は本文からの自動抽出が `df`・`integrate` などを拾うため、すべて明示した。タグは `show` で確かめ、`tag` で直した
  (誤った `pkg:pwr`・`pkg:outliers`・`pkg:Exact`、`tail` 引数を拾った `topic:tail`、メタ分析の重みを拾った `topic:weights` など)。

## 1. 追加した項目 (25)

| id | 分類 | 関数 | 内容 |
|---|---|---|---|
| D0949 | r-fails | pmvt, qmvt | mvtnorm は整数の df しか受け付けない。rStats.js は任意の df > 0 (組 B) |
| D0950 | r-inaccurate | pmvnorm, pmvt, qmvnorm, qmvt | 高精度の参照値に対し rStats.js 3.1e-6・相対 4.4e-5、mvtnorm 最大 3.3e-4・2.7e-3 (組 B) |
| D0951 | design-choice | qmvnorm, qmvt | 既定の `tail` は "both.tails" (R は "lower.tail")。互換性のため残す (計画の決定・組 B・fix) |
| D0952 | design-choice | pmvnorm, pmvt, qmvnorm, qmvt | `maxpts` はシフトあたりの点数 (mvtnorm は関数値の総数) (X2) |
| D0953 | r-fails | SSweibull | 入力 0 で pwr の微分は 0 (R は NaN) (組 B) |
| D0954 | r-inaccurate | SSlogis | 下の裾の奥で xmid・scal の微分は真の小さな値 (R は溢れて 0) (組 B) |
| D0955 | r-inaccurate | minRootModulus | 他の根の隣の二重根で R の polyroot は 3e-8〜4e-8 ずれる。rStats.js は重根の中心 (fix) |
| D0956 | r-inaccurate | polyroot | 複素の重根・他の根の隣の重根・近い根で R が 1e-8〜1e-7 ずれる。rStats.js は重根を同じ値の組で (X2) |
| D0957 | design-choice | ets | 最初の観測の欠測に警告しない (forecast は "1 missing value deleted")。初期状態で補間するため条件が起きない (組 C) |
| D0958 | design-choice | cvGlmnet | AUC で 10 未満や 1 類の fold があれば平均が 10 以上でも deviance に替える (R は AUC のまま) (C2 案 1) |
| D0959 | design-choice | glmnet | 収束しない lambda でも経路を最後まで計算し `converged` に記録 (R は打ち切って警告) (C2 案 2) |
| D0960 | design-choice | mleConfint | 分散が負なら警告付きで限界 NaN (R の confint はエラー) (C2 案 4) |
| D0961 | r-fails (表の行) | qnbinom | 最大の double の近くで R は NaN、rStats.js は平均以上で最小の double (qnbinom) |
| D0962 | r-bug (suspected) | metacont, metamean | ROM・MLN の平均 0 の研究を meta は k に数え、予測区間・HK の自由度と尺度・df.Q.w に使う (meta 案 1) |
| D0963 | design-choice | trimfill | 重みのある研究が 3 未満は RangeError (R は警告して NULL) (meta 案 2) |
| D0964 | design-choice | metacont, metagen, metamean | どの研究にも重みがないメタ分析はエラー (R は k = 0・すべて NA) (meta 案 3 + meta2 案 1 の metagen) |
| D0965 | matched | rmaGlmm | R と同じく内部の glm の警告を返さない (meta2 案 2) |
| D0966 | design-choice | pearsonTest | 自由度が残らない (`nClasses: 3` と adjust) とエラー (R は p = 0) (X2) |
| D0967 | design-choice | netleague | 既定の bracket "(" と separator " to " (netmeta は "[" と "; ") (X2) |
| D0968 | r-bug (suspected) | mleProfile | stats4 の `profile(fit, which = "名前")` が "subscript out of bounds" で失敗 (X2) |
| D0969 | design-choice | mleProfile | `maxsteps` の歩み方 (R は最初の 1 歩の後に小さい歩幅で続ける) (X2) |
| D0970 | design-choice | stlm | 季節が N の 3 文字でない `etsModel` はエラー (R は警告して置き換える) (X2) |
| D0971 | unsupported | regtest | `model: "lm"` の `retFit` は当てはめを返さない (X2) |
| D0972 | r-bug (undecided) | tsoutliers, tsclean | 季節系列で隣り合う外れ値を forecast の 1 回目が文書の規則どおり拾わない (X2) |
| D0973 | r-inaccurate | qbinom, qpois, qnbinom, qsignrank, qwilcox | p が 1 に極めて近い離散分布の分位点 (組 D 案 2。今まで地の文だけで項目がなかった) |

依頼と違う判断をしたもの (要確認):

- **D0973 の version は `null`** にした (依頼は全項目 1.34.0)。1.34.0 で生じた違いではなく、一般の節の地の文 (付録 A の注) を項目に
  したものなので。1.34.0 にするなら `node scripts/differences.mjs set D0973 'version="1.34.0"'`。あわせて、元の地の文を
  `document.json` から除き (付録 A と二重になるため)、項目をその見出し「Discrete quantiles with p extremely close to 1」の下に置いた
  (`add --after` は直前の項目の節にしか置けないため、D0057 の後に足して `section` を set し、アンカーを手で 1 つ動かした)。
- **D0950** は組 B の案では design-choice だが、内容 (両方が値を返し、高精度の参照値からの R のずれの方が大きい) の規則で
  r-inaccurate にした。決定的であること自体は既存の D0837 (design-choice) が述べているので、本文から D0837 を参照した。
- **D0953・D0954**: 組 B の案は 1 項目 (r-fails / r-inaccurate) だったが、分類が違うので 2 項目に分けた (SSweibull は R が NaN、
  SSlogis は R が 0 という値)。
- **D0955 と D0956**: fix の minRootModulus の案と X2 の polyroot の案は重なるが、分野 (時系列・数値計算) で探せるように 2 項目にした。
- **D0965** (rmaGlmm): meta2 の案は design-choice だが、内容は「R と同じく警告を返さない」なので matched にした。
- C2 の案の分類 "behaviour" は design-choice とした (D0958・D0959・D0960)。
- D0962・D0968・D0972 には `bug.basis` に「R の出力からの推定のみ」と書いた。

## 2. 更新した項目 (7)

| id | 変更 |
|---|---|
| D0113 | `functions` に ansariTest、`rFunctions` に ansari.test (組 D 案 1)。誤ったタグ `pkg:Exact` を外した |
| D0805 | `hw(initial = "simple")` の区間の項に `holt` を足し、R の原因 (beta* を ets の分散に) を本文に。`functions` に holt、`notes` に「holt の原因が hw と同じかは出力からの推定で未確認」(F2)。r-bug confirmed のまま。報告 R009・R040〜R042 の根拠のページの本文も変わる |
| D0610 | uniroot: 「maxiter に達しても警告しない」は 1.34.0 で誤りになった。R と同じ `_NOT_ converged in N iterations` を `warnings` に返す、に書き換え (matched のまま)。誤ったタグ `topic:intervals` を外した |
| D0787 | timeROC の時点 1 つ: `iid: true` の `seSpPPVNPV` が R の 2 つの警告を出す (時点 1 つでも。R は足した時点 0 で出す) を追記、`functions` に seSpPPVNPV (C2 案 3)。タグを `pkg:timeROC` に |
| D0912 | nlm: 緩い `steptol`・小さい `ndigit` で同じ終了コードで違う点に止まる例を追記 (X2 の nlm の案。新しい項目にせず既存に) |
| D0804 | OCSB のラグの結果として `nsdiffs(test = "ocsb", maxD = 2)` が R より 1 回多く差分を取りうる例を追記、`functions` に nsdiffs (X2) |
| D0828 | 「異質性区間 (I², H) は引き続き level を使う (R と未照合)」は誤り (1.27.0 から levelHetstat、1.34.0 で R と照合)。「1.27.0 から levelHetstat (D0882)」に置き換え |

1.34.0 の変更で誤りになる記述を、依頼の一覧 (qnbinom の最大の double、metacont/metagen の sd・seTE 0、trimfill、metacum/metainf
の行と MH、2 研究の異質性の区間、shewhartRules の順、ocsbCritical、minRootModulus、polyroot の重根、qmvnorm/qmvt の sigma、
regtest、forecastEts の模擬の区間、dummyCoef の useNa、警告) で `list --fn` と `--text` で探した。該当したのは D0610 と D0828 だけで、
ほかはもともと項目がなかった (D0047・D0412 の qnbinom は別の場合、D0815 の netmeta の seTE ≤ 0 は 1.34.0 でも変わらずエラー、
D0776 の qcc は NA の扱い、D0918 の polyroot は方法の説明で今も正しい、D0837 は決定的であることの説明で今も正しい)。

## 3. 追加しなかった案と理由

- 組 C の「metacont の sd 0」: meta-done で R に合わせた (違いがなくなった)。
- 組 C の「trimfill の 3 研究未満」: meta-done の design-choice の案 (D0963) に置き換わった。
- 組 B の「ocsbCritical の補間」: fix で R の関数形に合わせた (R と 1e-15 以内)。
- 組 B が見つけた qmvnorm/qmvt の sigma、k = 2 の H・I² の区間、shewhartRules の順: fix で R に合わせた。
- meta2 の a〜e (metacum/metainf の MH・Peto、metagen の seTE 0、metamean の sd 0 の seTE、ROM の負の比の seTE、1 研究の予測区間)、
  meta-done の metacum/metainf の行数・metaSubgroup・注記: R に合わせたので項目は不要。
- X2 の forecastEts の npaths・regtest (method・ninv・lm)・dummyCoef の useNa: 直して R と一致。
- X2 の clmmPredict の conditional: 既存の D0860 (R に対応なし) のとおり。
- C2 の rq の ties の "Solution may be nonunique" と fis の数の違い、cvGlmnet の経路の長さ: 報告で「範囲外の数値の違い、報告のみ」と
  されたもの (経路の長さは D0958 の本文に書いた)。
- 組 C の 2.5 節のほかの点 (ar の ols の特異、metaprop の GLMM の退避、退化した系列の統計量) と組 D の knownDifference の整理: 差異の
  案として出ていないので足していない。
- **記録されていない違いが 1 つ残る**: meta2 の「気づいたこと 1」— MLN で平均が負の研究の seTE が R は NA、rStats.js は負の数
  (重みなしで併合は同じ)。案として出ていないので足していない。直すなら 1 行、残すなら差異の項目に。

## 4. R の誤りの疑い (報告の候補。report new はしていない)

| id | 相手 | 内容 | 根拠 |
|---|---|---|---|
| D0962 | meta 8.5.0 (`metacont` ROM・`metamean` MLN) | 平均 0 の研究を重み 0 なのに k に数え、予測区間の df (k − 1)、HK の df と尺度、df.Q.w に使う (Q の df と tau2 は除くので内部で不整合)。trimfill は "NA/NaN/Inf in foreign function call" で止まる | experiments/check134-meta1.R・.json、test/meta134.test.ts |
| D0968 | stats4 (R 本体) `profile` | `which` を名前で渡すと "subscript out of bounds" (番号なら通る)。help が名前を許すなら誤り (help の確認が要る) | oracle/options134.R、experiments/check134-X2-log.md |
| D0972 | forecast 9.0.2 `tsoutliers`・`tsclean` | 季節系列で隣り合う外れ値を 1 回目が拾わない (41 の残差 −3950 は柵 −1223 をはるかに越える)。3 つ並ぶと何も返さない。verdict undecided (ソースを読まずに決める探りが尽きた) | experiments/check134-X2-probe3・probe4、check134-X2-log.md |

ほかに R が値を返さない・桁を失うもの (誤りというより限界): D0949 (pmvt の整数 df)、D0953・D0954 (SS の勾配の極限)、D0955・D0956
(polyroot の重根)、D0961 (qnbinom の最大の double の近く)。報告するなら polyroot (複素の重根を割る) が候補になりうる。

## 5. 気づいたこと (変えていない)

- D0611 (optimize) は「R の警告 ("NA/NaN replaced by maximum positive value" など) なしで」とあるが、C2 の実験では R の optimize は
  NA/Inf の値でも警告しなかった (C2-done 4 節)。どちらが正しいか、条件の違いか、確かめる価値がある。
- D0805 は confirmed (外部の読み) の項目だが、holt の原因は未確認のまま足した (`notes` に記載)。確かめるなら F2 の提案どおり、
  beta* = beta / alpha で R の区間が再現できるかを出力で調べる。
- 変更の範囲: `differences/` (entries 11 ファイル、document.json、STATUS、reports の 6 ページ)、`docs/differences-from-r.md`、
  `docs/ja/differences-from-r.md`、`docs/differences/index.html`、この報告。作業用の台本と変更前の写しは
  `~/.claude/jobs/e76da9c2/tmp/diff134/` (レポジトリの外)。
