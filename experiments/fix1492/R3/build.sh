#!/bin/sh
# build.sh <out>: every public function and the internals of the search
cd /Users/umetaninaoyuki/repos/EMUYN/rStats.js/.claude/worktrees/fix1492d && fnm exec --using=v24.19.0 -- node --input-type=module -e '
import { build } from "esbuild"; import { AREAS } from "./scripts/areas.mjs";
await build({ stdin: { contents: ["index", ...AREAS.map((a) => "entries/"+a)].map((f) => "export * from \"./src/"+f+".ts\";").join("\n")+"\nexport * as G from \"./src/models/mixedGlobal.ts\"; export * as C from \"./src/models/mixedCondensed.ts\"; export * as S from \"./src/models/mixedStructure.ts\"; export * as P from \"./src/models/mixedProfile.ts\";", resolveDir: process.cwd(), loader: "ts" }, bundle: true, format: "esm", platform: "node", outfile: process.argv[1], logLevel: "error" });' "$1"
