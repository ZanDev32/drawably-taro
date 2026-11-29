import { describe, expect, it } from "vitest";
import {
  type RoughOptions,
  roughArrow,
  roughCheckmark,
  roughCircle,
  roughEllipse,
  roughLine,
  roughRoundedRect,
  scribbleFill,
  toPath,
  variants,
} from "../src/rough.js";

const o: RoughOptions = { seed: 42, roughness: 1 };

const subpaths = (stroke: { c: string }[]) => stroke.filter((cmd) => cmd.c === "M").length;

describe("rough strokes", () => {
  it("are deterministic for a seed", () => {
    expect(toPath(roughRoundedRect(0, 0, 100, 40, 8, o))).toBe(
      toPath(roughRoundedRect(0, 0, 100, 40, 8, o)),
    );
    expect(toPath(roughCheckmark(0, 0, 12, 12, o))).toBe(toPath(roughCheckmark(0, 0, 12, 12, o)));
    expect(toPath(scribbleFill(0, 0, 100, 40, o))).toBe(toPath(scribbleFill(0, 0, 100, 40, o)));
  });

  it("differ across seeds", () => {
    expect(toPath(roughRoundedRect(0, 0, 100, 40, 8, o))).not.toBe(
      toPath(roughRoundedRect(0, 0, 100, 40, 8, { ...o, seed: 43 })),
    );
  });

  it("double-strokes line and rect", () => {
    expect(subpaths(roughLine(0, 0, 100, 0, o))).toBe(2);
    expect(subpaths(roughRoundedRect(0, 0, 100, 40, 8, o))).toBe(2);
  });

  it("single-strokes the checkmark", () => {
    expect(subpaths(roughCheckmark(0, 0, 12, 12, o))).toBe(1);
  });

  it("closes both rect subpaths", () => {
    expect(toPath(roughRoundedRect(0, 0, 100, 40, 8, o)).match(/Z/g)).toHaveLength(2);
  });

  it("roughness 0 keeps points on the ideal line", () => {
    const stroke = roughLine(0, 5, 100, 5, { seed: 1, roughness: 0 });
    for (const cmd of stroke) {
      if (cmd.c === "M" || cmd.c === "L") expect(cmd.y).toBeCloseTo(5, 5);
      if (cmd.c === "Q") expect(cmd.cy).toBeCloseTo(5, 5);
    }
  });

  it("roughness 0 keeps the ellipse inside its box", () => {
    const stroke = roughEllipse(50, 20, 40, 15, { seed: 1, roughness: 0 });
    for (const cmd of stroke) {
      if (cmd.c === "M" || cmd.c === "L") {
        expect(cmd.x).toBeGreaterThanOrEqual(10 - 1e-6);
        expect(cmd.x).toBeLessThanOrEqual(90 + 1e-6);
        expect(cmd.y).toBeGreaterThanOrEqual(5 - 1e-6);
        expect(cmd.y).toBeLessThanOrEqual(35 + 1e-6);
      }
    }
  });

  it("roughCircle is an ellipse with equal radii", () => {
    expect(toPath(roughCircle(10, 10, 8, o))).toBe(toPath(roughEllipse(10, 10, 8, 8, o)));
  });

  it("arrow draws a shaft and two head strokes", () => {
    expect(subpaths(roughArrow(0, 0, 100, 0, o))).toBe(4);
  });
});

describe("variants", () => {
  const gen = (ro: RoughOptions) => roughRoundedRect(0, 0, 100, 40, 8, ro);

  it("returns three distinct frames when boiling", () => {
    const ops = { ...o, boil: 0.5 };
    const a = variants(gen, ops).map(toPath);
    expect(a).toHaveLength(3);
    expect(new Set(a).size).toBe(3);
    expect(variants(gen, ops).map(toPath)).toEqual(a);
  });

  it("returns identical frames without boil", () => {
    const frames = variants(gen, o).map(toPath);
    expect(new Set(frames).size).toBe(1);
  });

  it("boil stays closer to the base than a reseed", () => {
    const nums = (d: string) => [...d.matchAll(/-?\d+(?:\.\d+)?/g)].map((m) => Number(m[0]));
    const drift = (a: string, b: string) => {
      const na = nums(a);
      const nb = nums(b);
      return Math.max(...na.map((v, i) => Math.abs(v - nb[i])));
    };
    const [f0, f1] = variants(gen, { ...o, boil: 0.5 }).map(toPath);
    const other = toPath(gen({ ...o, seed: 43 }));
    expect(drift(f0, f1)).toBeLessThanOrEqual(1.0000001);
    expect(drift(f0, other)).toBeGreaterThan(1);
  });
});
