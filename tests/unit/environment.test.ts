import { describe, expect, it } from "vitest";

describe("SmartStore development environment", () => {
  it("uses the supported Node.js major version", () => {
    expect(process.versions.node.split(".")[0]).toBe("24");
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
