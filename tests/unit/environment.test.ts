import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("SmartStore development environment", () => {
  it("uses the supported Node.js major version", () => {
    const expectedVersion = readFileSync(
      ".nvmrc", "utf8"
    ).trim().replace(/^v/, "");

    expect(process.versions.node).toBe(expectedVersion);
  });

  it("provides the browser document environment", () => {
    expect(document.createElement("div")).toBeInstanceOf(
      HTMLElement
    );
  });

  it("supports modern JavaScript functionality", () => {
    expect(
      Object.fromEntries([["application", "SmartStore"]])
    ).toEqual({ application: "SmartStore" });
  });
});
