import { describe, it, expect } from "vitest";
import { getRouter } from "../router";

describe("router", () => {
  it("creates router without Duplicate routes error", () => {
    expect(() => getRouter()).not.toThrow();
  });
});
