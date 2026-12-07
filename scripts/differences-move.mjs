// Moves item entries of the database of differences right after another item (into that item's section and file),
// then renders and checks. Written for 1.35.1's P6 (an entry added under a section that did not fit).
//
//   node scripts/differences-move.mjs D0123:D0456 [...]      (D0123 goes right after D0456; in the repository's root)
import { loadDb, saveDb } from "./differences/db.mjs";
import { execFileSync } from "node:child_process";
const db = loadDb();
for (const pair of process.argv.slice(2)) {
  const [id, after] = pair.split(":");
  const e = db.entries.get(id), a = db.entries.get(after);
  if (e.kind !== "item" || a.kind !== "item") throw new Error("items only");
  const from = db.files.find((f) => f.entries.some((x) => x.id === id));
  from.entries.splice(from.entries.findIndex((x) => x.id === id), 1);
  const to = db.files.find((f) => f.entries.some((x) => x.id === after));
  to.entries.splice(to.entries.findIndex((x) => x.id === after) + 1, 0, { id });
  db.entries.set(id, { ...e, section: a.section, file: to.name });
  const anchors = db.document.anchors;
  const i = anchors.findIndex((x) => x.kind === "entry" && x.id === id);
  const [anc] = anchors.splice(i, 1);
  anchors.splice(anchors.findIndex((x) => x.kind === "entry" && x.id === after) + 1, 0, anc);
  console.log(`moved ${id} after ${after}`);
}
saveDb(db);
execFileSync("node", ["scripts/differences.mjs", "render"], { stdio: "inherit" });
execFileSync("node", ["scripts/differences.mjs", "check"], { stdio: "inherit" });
