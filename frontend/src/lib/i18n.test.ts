import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import en from "@messages/en/common.json";
import { t, tList } from "./i18n";

function walk(dir: string, out: string[] = []): string[] {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(f) && !/\.test\./.test(f) && !p.includes("/test/")) out.push(p);
  }
  return out;
}

function has(key: string): boolean {
  let node: unknown = en;
  for (const part of key.split(".")) {
    if (typeof node !== "object" || node === null || !(part in node)) return false;
    node = (node as Record<string, unknown>)[part];
  }
  return true;
}

describe("i18n", () => {
  it("interpolates variables", () => {
    expect(t("common.increase", { label: "Adults" })).toBe("Increase Adults");
  });
  it("returns the key for unknown messages so gaps are visible", () => {
    expect(t("does.not.exist")).toBe("does.not.exist");
  });
  it("falls back to English for Hindi and never machine-translates", () => {
    expect(t("common.save", undefined, "hi")).toBe(t("common.save"));
  });
  it("returns lists", () => {
    expect(tList("landing.privacy.items").length).toBeGreaterThan(3);
  });
  it("every literal t(...) / tList(...) key used in source exists in the English catalog", () => {
    const missing: string[] = [];
    for (const file of walk(join(process.cwd(), "src"))) {
      const src = readFileSync(file, "utf8");
      for (const m of src.matchAll(/\bt(?:List(?:<[^>]*>)?)?\(\s*"([a-zA-Z0-9_.]+)"/g)) {
        const key = m[1]!;
        if (!has(key)) missing.push(`${file.replace(process.cwd(), "")}: ${key}`);
      }
    }
    expect(missing).toEqual([]);
  });
  it("catalog contains no emoji", () => {
    expect(/\p{Extended_Pictographic}/u.test(JSON.stringify(en))).toBe(false);
  });
});
