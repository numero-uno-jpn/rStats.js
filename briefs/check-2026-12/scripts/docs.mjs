// print TSDoc blocks with line numbers and the declaration line following each
import fs from "fs";
for (const f of process.argv.slice(2)) {
  const L = fs.readFileSync(f, "utf8").split("\n");
  console.log("=== " + f);
  for (let i = 0; i < L.length; i++) {
    if (/^\s*\/\*\*/.test(L[i])) {
      let j = i; const start = i;
      while (j < L.length && !L[j].includes("*/")) j++;
      for (let k = start; k <= j; k++) console.log((k + 1) + ": " + L[k].replace(/^\s+/, ""));
      if (L[j + 1] !== undefined) console.log((j + 2) + "> " + L[j + 1].trim().slice(0, 200));
      i = j;
    }
  }
}
