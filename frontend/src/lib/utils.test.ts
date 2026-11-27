import { describe, expect, it } from "vitest";
import { safeNextPath } from "./utils";

describe("safeNextPath", () => {
  it.each([
    ["/overview", "/overview"],
    ["/household?x=1", "/household?x=1"],
    ["//evil.example", "/fallback"],
    ["https://evil.example", "/fallback"],
    ["/\\evil", "/fallback"],
    [null, "/fallback"],
    ["", "/fallback"],
  ])("%s -> %s", (input, expected) => {
    expect(safeNextPath(input, "/fallback")).toBe(expected);
  });
});
