# ChatGPT との往復に使った道具 (1.46.0、セッション 86)

どれも `$CLAUDE_JOB_DIR` (Claude Code のジョブの一時フォルダ) を前提に書いたもの。別のセッションで使うときは、パスを読み替える。

- `mkbranch.sh <branch> <parent> <message> <src>:<dest> ...`: 作業ツリーとそのインデックスに触れずに、親のコミットにファイルを足した
  コミットを作り、ローカルのブランチを指す (push は別に)。一時的なインデックス (GIT_INDEX_FILE) を使う。
- `split-diff.sh <from> <to> <outdir>`: src の差分を分野ごとに分ける (レビュー用)。大きいものは python で半分に分けた (ログ参照)。
- `run-checks.sh <outdir>`: ChatGPT の仕様のブランチを一時 worktree (`$CLAUDE_JOB_DIR/tmp/spec-wt`) で検査する: apply-overlays →
  test-preflight-expr → spec:validate → spec:ui-metadata → scaffold --check → verify-preflight、最後に契約を元に戻す。
- `extract.py <spec/rstats-cs> <outdir>`: 契約から、入力の一覧 (inputs) とエラーの条件の一覧 (conditions) を分野ごと 100KB ほどに抜き出す。
