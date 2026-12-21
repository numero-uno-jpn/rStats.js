# 1.46.0 段階 (b) `dataUsage` 独立レビュー報告

土台: `6f5c73431ceaa402e05ebd0cd067ccf6b47e2016`
対象ブランチ: `chatgpt/levels-146-review`

## 所見

### B1 — medium — `src/causal/match.ts:235-240`（土台コミット）

**要約:** マッチングが 1 組も成立しない場合にも `dataUsage` を全件使用済みとして付けており、実際の処理結果と矛盾する。

**再現の呼び出し:**

```js
const r = match([1, 0], [0, 100], { caliper: 0.0001 });
r.indexTreated; // []
r.indexControl; // []
r.ndrops;       // 1
r.dataUsage;
```

**期待と、起きると考える結果:**

- 既定の `estimand: "ATT"` では treated の 1 行がマッチ対象になるが、指定した caliper 内に control がなく、マッチは 0 組となる。
- それにもかかわらず、現状の `attachUsage(..., tr.length)` は `{ unit: "row", nInput: 2, nUsed: 2, dropped: [] }` を付ける。
- マッチ結果に使われた行が 0 行である以上、少なくとも `nUsed: 2` は誤り。未マッチ行をどういう理由で表すか（既存の理由で表せるか、新しい理由が必要か）は仕様判断が必要だが、全件使用済みとは報告できない。

**確かさ:** 確実（コード経路から判断。実行はしていない）。

## 分野ごとの確認

- **1-core:** `dataUsage.ts` の `Usage.build`、`rowUsage`、`pairUsage`、`keptUsage`、`fitUsage`、`withSubjects`、`withGroups`、`withUsage` と、`modelFrame` / `naAction` の接続を確認。B1 以外の確実な所見なし。
- **2-htesta / 2-htestb:** 検定の変更ファイル一覧と主要な追加経路（独立標本・対応標本・群・ブロック・表・式の形）を確認。確実な所見なし。
- **3-modelsa / 3-modelsb:** モデルの変更ファイル一覧と、lm / glm / coxph / survival formula / 混合モデルの行・subject・group の集計経路、および当てはめ結果から派生する結果への継承を確認。確実な所見なし。
- **4-meta:** study 単位の集計、`withStudies`、`netmeta` の再帰的な欠測処理を確認。確実な所見なし。
- **5-format:** `usageLine`、`dataUsageOf`、`walkObject` の表示経路と、8 言語の追加キーを確認。確実な所見なし。
- **6-other:** 因果推論・時系列・多変量・平滑化の変更ファイル一覧と、`match` / `balTab` などの追加経路を確認。B1 を検出。

## 読んだ範囲と制約

入口指示書 `briefs/levels/chatgpt-review-b.ja.md`、設計書 `briefs/levels/design-b-datausage.ja.md`、`experiments/levels146-review-b/README.md`、土台コミットの関連ソースを読んだ。`experiments/levels146-log.md` は段階 (b) の設計決定・実装記録を確認した。8 個の分野別 `.diff` はすべて取得し、変更ファイルとハンク一覧を確認したが、全ハンクを同じ深さで逐語的に精読したわけではない。特に上記の集計・付与経路と、所見に関係するソースを重点的に確認した。コードの実行・テストはしていない。

## クリーンルームの確認

R、R のパッケージ、GPL のソースは読んでおらず、思い出して記述・引用もしていない。ウェブ検索は行っていない。確認に使ったのは、指定されたリポジトリ内の公開ヘルプ相当の文書・設計書・作業記録・ソースコードのみである。
