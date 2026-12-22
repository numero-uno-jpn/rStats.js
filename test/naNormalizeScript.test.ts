// scripts/na-normalize.mjs: it writes only with --write, and the sources as they are need no change
// (experiments/usage-na/log.md). A function added without its lines, or a change of the
// tool that would take out or move lines of the sources, fails here.
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("..", import.meta.url));
const dir = mkdtempSync(join(tmpdir(), "na-normalize-"));
for (const p of ["src", "scripts/na-normalize.mjs", "tsconfig.json", "package.json"]) cpSync(join(root, p), join(dir, p), { recursive: true });
symlinkSync(join(root, "node_modules"), join(dir, "node_modules"), "junction");
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const run = (...args: string[]) => spawnSync(process.execPath, ["scripts/na-normalize.mjs", ...args], { cwd: dir, encoding: "utf8" });
const sources = (): Map<string, string> =>
  new Map(
    readdirSync(join(dir, "src"), { recursive: true, withFileTypes: true })
      .filter((e) => e.isFile())
      .map((e) => join(e.parentPath, e.name))
      .map((p) => [relative(dir, p).replaceAll("\\", "/"), readFileSync(p, "utf8")]),
  );

describe("scripts/na-normalize.mjs", () => {
  const before = sources();

  it.each([[[]], [["--check"]]])("finds nothing to change with %j", (args) => {
    const r = run(...args, "--verbose");
    expect(r.stdout.match(/(?<=^would change: ).*$/gm) ?? []).toEqual([]);
    expect(r.status).toBe(0);
    expect(sources()).toEqual(before);
  });

  // (a function whose line was taken out: reported and not written without --write, put back with it)
  it("reports a missing line, and puts it back only with --write", () => {
    const file = "src/htest/ciRoc.ts";
    const text = before.get(file)!;
    const lines = text.split("\n");
    const k = lines.findIndex((l) => l.includes("specificities = naNumbers(naNumber(specificities));"));
    expect(k).toBeGreaterThan(0);
    lines.splice(k, 1);
    writeFileSync(join(dir, file), lines.join("\n"));
    const r = run("--check", "--verbose");
    expect(r.status).toBe(1);
    expect(r.stdout.match(/(?<=^would change: ).*$/gm)).toEqual([file]);
    expect(readFileSync(join(dir, file), "utf8")).toBe(lines.join("\n"));
    expect(run("--write").status).toBe(0);
    expect(sources()).toEqual(before);
  });

  it("stops at an argument it does not know", () => {
    expect(run("--wirte").status).toBe(2);
    expect(run("--write", "--check").status).toBe(2);
    expect(sources()).toEqual(before);
  });
});
