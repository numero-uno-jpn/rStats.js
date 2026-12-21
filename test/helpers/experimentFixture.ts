// R's values of the experiments of 1.29.0 to 1.33.0 that the tests compare with: oracle/<group>.R (core129, smooth130,
// optim131, ts132, rest133) runs the experiments' scripts (copied to oracle/_<name>.R) and keeps each one's output
// unchanged under "experiments" in test/fixtures/<group>.json, with R's version (until 1.34.0 the tests read
// experiments/<name>.json, which `npm run oracle` could not regenerate).
import { readFileSync } from "node:fs";

const groups = new Map<string, Record<string, unknown>>();

/**
 * The output of experiment `name` ("ts132-kernel": experiments/ts132-kernel.R), its first JSON document (a second one
 * is "<name>#2"), from the fixture of its group (the name's prefix).
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function experimentR(name: string): any {
  const group = name.slice(0, name.indexOf("-"));
  let fixture = groups.get(group);
  if (fixture === undefined) {
    fixture = (JSON.parse(readFileSync(new URL(`../fixtures/${group}.json`, import.meta.url), "utf8")) as { experiments: Record<string, unknown> }).experiments;
    groups.set(group, fixture);
  }
  if (!(name in fixture)) throw new Error(`experiment ${name} is not in test/fixtures/${group}.json (oracle/${group}.R)`);
  return fixture[name];
}
