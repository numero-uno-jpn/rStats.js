# エージェントへの依頼文: W3 の残り 8 件と forecast 9.1.0 での照合し直し (セッション 88 で起動し、token の都合ですぐ止めた)

次のセッションで起動し直すときは、土台のコミットを w147num の先端 (dev/w-1.47 に早送りした後) に書き換えて、下の本文をそのまま渡す。
止めた時点で w147num に未追跡のファイルが残っている (experiments/w147/w3/37a-help-refgrid.*・c54-plot3-offset.mts・forecast91/)。
起動し直すエージェントに「前の担当の途中のファイル、使ってよい・消してよい」と伝える。

---

目的 (2 つ):
1. W3 の残り: UNRESOLVED-* の未着手 6 件 (mv-2・plot-2・reg-1・reg-2・reg-3・reg-6) と未解明 2 件 (reg-4・plot-3: offset の種類、case 264 から) を、
   設計した入力で切り分け、(a) 直す、(b) 差異の DB に理由つきで記録して KNOWN の理由を書き換える、(c) 未解明なら理由と実験の回数を KNOWN に、のどれかで閉じる。
   記録は experiments/w147/w3/log.md の続き。1 件に実験 3 回を超えて進まなければ未解明として次へ。
2. forecast 9.1.0 (CRAN 2026-12-10) で R008・R044 (D0801: forecast.ets の phi の遅れと季節の分散の項) と D1442 (dm.test の欠損) を照合し直す。
   イメージは rstats-oracle-amd64:4.6.2-w147 を土台に新しいタグ (例 4.6.2-w147b) で forecast 9.1.0 を足す (既存の fixture のタグは変えない)。
   一致すれば D0801・D1442 に記録し、R008・R044 は report reply で fixed を記録。ほかの forecast の fixture を 9.1.0 に上げるかは「判断待ち」に見込みと推奨。

決まりは experiments/w147/w4 のときの依頼と同じ: worktree w147num・dev/w147-num、土台を確かめる、手元のコミットだけ、ほかのエージェントを起動しない、
クリーンルーム (R・GPL のソースを読まない、probe は r-experiment-check を先に)、R の誤りは真似しない (新しい差異は D1548 の次から)、設計した入力で切り分け、
既存の計算を変えたら全体の試験、fixture はそのコミットの実験から、TSDoc を変えたら r-index と api-ja-extract の数を報告して docs/ja/api は戻す、
長い処理は裏で、判断は推奨で進めて「判断待ち」に、大きな実装は「残り」に、CHANGELOG の行は experiments/w147/w3/changelog-lines.md に、
終わりの報告は 1 画面 (8 件の結末・forecast の結果・判断待ち・残り・新しい文・全体の試験・最後のコミット)。
