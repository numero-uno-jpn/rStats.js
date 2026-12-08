// The TSDoc blocks (/** ... */, each without "*/" inside) of a file or of stdin, for comparing a rewritten file's
// documentation with the previous version's without printing its code (the clean-room rewrite of 2026-12,
// experiments/precleanroom-log.md): the Japanese API translation (docs/ja/api) is keyed by these texts.
//
//   git show HEAD:src/x.ts | node scripts/precleanroom-tsdoc.mjs > old.txt; node scripts/precleanroom-tsdoc.mjs src/x.ts | diff old.txt -
//
// Written for rStats.js.
import { readFileSync } from "node:fs";

const text = process.argv[2] ? readFileSync(process.argv[2], "utf8") : readFileSync(0, "utf8");
console.log((text.match(/\/\*\*(?:(?!\*\/)[\s\S])*\*\//g) ?? []).join("\n---\n"));
