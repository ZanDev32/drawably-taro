import { describe, expect, it } from "vitest";
import { DEFAULT_THEME, resolveOptions } from "../src/theme.js";

describe("resolveOptions", () => {
  it("falls back to the theme", () => {
    const r = resolveOptions({}, DEFAULT_THEME, 11);
    expect(r).toMatchObject({
      seed: 11,
      roughness: 1,
      boil: 0.3,
      stroke: "#2724d1",
      fill: "#2724d1",
      paper: "#ffffff",
      width: 2,
    });
  });

  it("component options win over the theme", () => {
    const r = resolveOptions({ stroke: "#000", width: 3, roughness: 0.5, boil: 0 }, DEFAULT_THEME, 1);
    expect(r).toMatchObject({ stroke: "#000", width: 3, roughness: 0.5, boil: 0 });
    expect(r.fill).toBe(DEFAULT_THEME.fill);
  });

  it("keeps a zero boil and a zero roughness", () => {
    const r = resolveOptions({ boil: 0, roughness: 0 }, DEFAULT_THEME, 1);
    expect(r.boil).toBe(0);
    expect(r.roughness).toBe(0);
  });

  it("an explicit seed wins over the mount seed", () => {
    expect(resolveOptions({ seed: 99 }, DEFAULT_THEME, 1).seed).toBe(99);
  });
});
