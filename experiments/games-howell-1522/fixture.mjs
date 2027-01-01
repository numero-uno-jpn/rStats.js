// Writes test/fixtures/gamesHowellIntervals.json from games-howell.txt (the output of games-howell.R); the numbers stay R's text.
import { readFileSync, writeFileSync } from "node:fs";
const cases = [];
for (const line of readFileSync(new URL("games-howell.txt", import.meta.url), "utf8").trim().split("\n")) {
  const [key, ...v] = line.trim().split(/ +/);
  if (key === "CASE") cases.push({ name: v[0], levels: [] });
  else if (key === "LEVEL") cases.at(-1).levels.push({ level: v[0] });
  else if (["x", "g", "pmcmr"].includes(key)) cases.at(-1)[key] = v;
  else cases.at(-1).levels.at(-1)[key] = v;
}
const head = { function: "gamesHowellIntervals", r_version: "R version 4.6.2 (2026-10-29)", source: "experiments/games-howell-1522/games-howell.R" };
writeFileSync(new URL("../../test/fixtures/gamesHowellIntervals.json", import.meta.url),
  `{\n${Object.entries(head).map(([k, v]) => `  "${k}": ${JSON.stringify(v)},`).join("\n")}\n  "cases": [\n${cases.map((c) => `    ${JSON.stringify(c)}`).join(",\n")}\n  ]\n}\n`);
