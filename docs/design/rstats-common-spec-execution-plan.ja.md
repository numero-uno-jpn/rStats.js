# rStats-CS 実装整備計画（2026-12-14）

対象ブランチ: `docs/rstats-common-spec-plan`

この計画は、既存の rStats-CS 実装を非破壊で整備し、関数仕様の品質とカバレッジを段階的に高めるための作業計画である。

## 実施範囲

### 1. 仕様カタログの整合性修正
- README、設計書、catalog、common-types registry の件数・分野・状態表示を一致させる。
- 実際の公開 package entry points と仕様 catalog の対応関係を機械的に可視化する。
- 既存の説明が古い場合は、現行ファイルを正として文書を更新する。
- 未検証の仕様を stable / verified と誤表示しない。

### 2. 共通型の追加監査
- 全 shared type の ID、kind、参照先、構造、重複、循環、未使用状況を棚卸しする。
- scalar / vector / matrix / table / record / semantic / map の表現が一貫しているか確認する。
- function contract から参照される型と、registry 内で孤立している型を区別する。
- 機械判定できない意味上の差異は推測で補完せず、未判定として記録する。

### 3. 関数仕様のカバレッジ拡張
- 公開 package entry points を分野別に調査し、未収録の runtime function を抽出する。
- 優先度の高い基礎統計・分布・仮説検定から仕様を追加する。
- 既存の TypeScript 宣言、TSDoc、実装、テストを根拠にし、推測による既定値・境界挙動を記述しない。
- 追加仕様はすべて draft とし、統計的意味が確定していない箇所を明示する。

### 4. 統計的意味の監査
- すべての catalog function について、推定対象・統計量・既定手法・片側/両側・自由度・tail・欠損値・NaN/Infinity・境界値・エラー/警告を点検する。
- overload ごとの意味や戻り値の違いを明示する。
- 実装・テスト・oracle の裏付けが不十分な挙動は断定せず、未確認事項として記録する。
- 発見した仕様の不整合は、統計的意味と現行公開 API を分けて扱い、無断で runtime behavior を変更しない。

### 5. 実行検証（このセッションでは実施しない）
- `npm run spec:validate`、Ajv、TypeScript Compiler API、Vitest、CI の実行は、このセッションの作業範囲外とする。
- 実行検証が未実施であることを、README・設計記録・作業ログに明示する。
- 実行結果を捏造せず、静的確認と実行確認を明確に区別する。

## 完了条件
1〜4の作業を終え、各段階の変更と未解決事項を作業ログに記録した時点で停止する。5の実行検証は開始しない。main への統合および PR 作成も行わない。

## 作業ログ

### 2026-12-14 — 記録の再整合
- GitHub 上の対象 branch の現行ファイルを再確認し、実装記録の件数が後続の仕様追加に追いついていないことを確認。
- README / catalog / common-types registry / API coverage plan / statistical audit の記録を突合。現行 catalog は88 draft、common types は197。
- 追加38仕様（分布33・検定5）の JSON を first-pass review し、density / CDF / quantile の説明混入、F 分布 options の既定値、triangular の null 扱いなど6群の記述不整合を修正。runtime code は変更していない。
- `docs/design/rstats-cs-statistical-audit-followup.ja.md` を追加し、修正と未確認範囲を記録。inventory / statistical audit / execution plan の件数と状態を再整合。
- 実行検証は依頼どおり実施せず、静的に確認した事実と未実施の検証を区別して記録。

## 実施記録

### Phase 1 — 仕様カタログの整合性修正（完了）
- README の scope を初期 50 draft に更新した。その後の追加を反映した現行 catalog は 88 draft（9 / 60 / 18 / 1）である。
- Current coverage の件数と分布関数説明を修正した。
- package API と catalog の静的な coverage inventory を出力する `scripts/rstats-cs/report-coverage.mjs` と `npm run spec:coverage` を追加した。
- 全関数を draft のまま維持した。

### Phase 2 — 共通型の追加監査（完了）
- 初期 registry は 153 型。その後の仕様追加で現行 registry は 197 型。kind 別件数: scalar=7, vector=12, table=1, formula=1, record=98, semantic=70, matrix=2, map=6。
- 既存の bootstrap validator / Draft 2020-12 schema が ID 重複、参照解決、record field、semantic variants、型 shape などを検査する構造を確認した。
- coverage inventory に direct contract references と shared-type references の両方から孤立型を一覧化する出力を追加した。未使用型の自動削除は行わない。
- report script は未実行。実行結果を確認済みとは扱わない。

### Phase 3 — 関数仕様のカバレッジ拡張（完了・継続課題あり）
- chi-squared distribution の `dchisq` / `pchisq` / `qchisq` を追加した初期段階では catalog は50関数（distribution 27）だった。その後、distribution 33関数と仮説検定5関数を追加し、現行 catalog は88 draft（hypothesis 9 / distributions 60 / descriptive 18 / GLM 1）となった。
- `chisq-density-options` / `chisq-tail-options` の2共通型を追加した。現行 registry は197型（scalar 7 / vector 12 / table 1 / formula 1 / record 98 / semantic 70 / matrix 2 / map 6）。
- 追加した3仕様は既存 TypeScript 実装・既存 DPQ tests・oracle script への参照を持つ。
- 公開 API 全体の未収録関数は coverage report で定量化できるようにしたが、report script は未実行であり、全 API を収録したという意味ではない。

### Phase 4 — 統計的意味の監査（静的 desk review 完了・条項単位の再照合は継続課題）
- 初期50仕様の意味説明・overload・error/warning・verification metadata を一覧点検し、既存 A.90–A.109 の設計記録を確認した。現行88仕様のうち、初期50仕様の desk review に加え、追加38仕様（分布33・検定5）の first-pass desk review を実施した。追加分の確認事項と仕様修正は `docs/design/rstats-cs-statistical-audit-followup.ja.md` に記録した。分布の tail / log / support / degenerate cases、記述統計の定義・missing policy、検定の仮説・統計量・自由度・区間、GLM overload と条件付き結果を分野別にレビューした。
- Chi-squared の df = 0 における非心分布の点質量と qchisq の ncp = +Infinity endpoint exception を追加記述した。
- 詳細な監査記録: `docs/design/rstats-cs-statistical-audit.ja.md`。
- 全88仕様について、各条項を実装・テスト・fixture・oracle と完全に突合する作業は継続課題。今回の追加38仕様の確認は first-pass desk review であり、数値的な正しさ・oracle 一致・schema validity は実行で確認していない。

### Phase 5 — 実行検証（このセッションでは実施しない）
- `npm run spec:validate`、Ajv、TypeScript Compiler API、Vitest、CI は実行していない。
