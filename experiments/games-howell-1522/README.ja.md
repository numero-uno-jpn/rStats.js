# Games-Howell の同時信頼区間 (claude-code-work #272)

- `games-howell.R` / `.txt`: 4 つのデータと 3 つの信頼水準で、`t.test` の標準誤差と自由度、`qtukey` から区間を式どおりに計算した R 4.6.2 の値と、`PMCMRplus::gamesHowellTest` の p 値。`fixture.mjs` が `test/fixtures/gamesHowellIntervals.json` に書き直し、`test/gamesHowellIntervals.test.ts` が読む。
- `agree.mjs`: 乱数のデータで、区間が 0 を含むかと p 値が 1 - confLevel より小さいかを比べる (環境変数 `T` に束 `next.mjs` のあるフォルダ)。2026-12-31 は 13,385 組で食い違い 0 (うち 4,393 組は検定のできない組で、両方 NaN)。
- `rstatix::games_howell_test()` とは比べていない (R の検査の許可リストにないパッケージ)。
