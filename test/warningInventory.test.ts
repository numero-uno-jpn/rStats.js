import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

type InventoryRecord = {
  file: string;
  line: number;
  function: string | null;
  kind: "literal" | "template" | "variable";
  text: string;
};

const inventory = JSON.parse(
  readFileSync(new URL("../experiments/w147/warnings-inventory.json", import.meta.url), "utf8"),
) as InventoryRecord[];

describe("warning inventory baseline (WA6)", () => {
  it("keeps the audited source-position inventory complete and internally consistent", () => {
    expect(inventory).toHaveLength(365);
    expect(inventory.filter((item) => item.kind === "literal")).toHaveLength(189);
    expect(inventory.filter((item) => item.kind === "template")).toHaveLength(88);
    expect(inventory.filter((item) => item.kind === "variable")).toHaveLength(88);

    const positions = inventory.map(({ file, line, function: fn, kind, text }) =>
      [file, line, fn, kind, text].join("\0"),
    );
    expect(new Set(positions).size).toBe(inventory.length);

    const distinct = (kind: "literal" | "template") =>
      new Set(inventory.filter((item) => item.kind === kind).map((item) => item.text)).size;
    expect(distinct("literal")).toBe(166);
    expect(distinct("template")).toBe(84);
  });
});
