# 1.46.0 段階 (a): `levels` (2 値・多値) — 作業の記録

設計書: briefs/levels/design-a-levels.ja.md (ユーザー承認済み、決定はすべて推奨どおり)。監査: briefs/levels/audit.md・
order-audit.md。作業ブランチ dev/levels-1.46 (手元だけ、worktree .claude/worktrees/levels146、土台 cc2c03438)。
R は公開の関数を呼んで出力を見るだけ (クリーンルーム)。スクリプトと出力は experiments/levels146/。

## 2026-12-16 — エージェント (1.46.0 a)

### 区切り 1: src/internal/levels.ts と modelFrame

- 1.45.1 で levels.ts (levelText・numberLevels) がすでにあったので、新しいファイルは作らず同じファイルに足した:
  `levelKey` (R の as.character の規則: 数は 15 桁、論理値は "TRUE"/"FALSE"、文字はそのまま、欠測は null・undefined・NaN と
  levels を当てるときの ""), `levelList` (並びの検査)、`applyLevels`、`levelsOf`、`checkLevelsKeys`、`binaryLevels`、
  `orderedLevels`、エラーの型 `LevelsError` (RangeError の子、`messageId` と `params`)、公開の型 `LevelValue`・`LevelsOption`。
- modelFrame の値の照合を `levelKey` に替えた (値は今と同じ文字)。与えた並びも `levelKey` で文字にする (前は String: 数の
  0.1+0.2 は "0.30000000000000004"、true は "true" で、値と合わなかった)。並びにない値を欠測にする所に
  `// TODO(1.46.0 b): dataUsage notInLevels`。
- 試験 test/levels146Core.test.ts (10 件)。
