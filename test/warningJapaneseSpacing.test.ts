import { describe, expect, it } from "vitest";
import { jaWarnings } from "../src/format/warnings/ja.js";
import { enWarnings } from "../src/format/warnings/en.js";

const japanese = /[\u3040-\u30ff\u3400-\u9fff\uF900-\uFAFF々〆ヵヶ]/u;
const asciiAlphaNumeric = /[A-Za-z0-9]/u;

describe("Japanese warning typography", () => {
  it("uses glossary spacing and half-width parentheses in every translation", () => {
    expect(Object.keys(jaWarnings)).toHaveLength(Object.keys(enWarnings).length);
    for (const [id, value] of Object.entries(jaWarnings)) {
      expect(value, id).not.toMatch(/[（）]/u);
      for (let i = 0; i < value.length - 1; i++) {
        const left = value[i]!;
        const right = value[i + 1]!;
        if ((japanese.test(left) && asciiAlphaNumeric.test(right)) ||
            (asciiAlphaNumeric.test(left) && japanese.test(right))) {
          throw new Error(id + ": missing Japanese/ASCII space near " + value.slice(Math.max(0, i - 12), i + 14));
        }
      }
      expect(value, id).not.toMatch(/[\u3040-\u30ff\u3400-\u9fff]\(/u);
      expect(value, id).not.toMatch(/\)[\u3040-\u30ff\u3400-\u9fff]/u);
    }
  });
});
