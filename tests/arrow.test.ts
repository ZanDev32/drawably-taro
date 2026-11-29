import { describe, expect, it } from "vitest";
import { arrowGeometry } from "../src/arrow.js";

const box = (left: number, top: number, width: number, height: number) => ({ left, top, width, height });

describe("arrowGeometry", () => {
  it("covers both anchors and leaves a gap at each end", () => {
    const g = arrowGeometry(box(10, 100, 40, 20), box(200, 300, 60, 20));
    expect(g.left).toBe(10);
    expect(g.top).toBe(100);
    expect(g.width).toBe(250);
    expect(g.height).toBe(220);
    // local anchor centres are (20,10) and (220,210); the diagonal leaves
    // each 40x20 box through a short edge, 14.14px from centre, plus 6px gap
    expect(g.x1).toBeCloseTo(34.2426, 3);
    expect(g.y1).toBeCloseTo(24.2426, 3);
    expect(g.x2).toBeCloseTo(205.7574, 3);
    expect(g.y2).toBeCloseTo(195.7574, 3);
  });

  it("uses the short edge when the arrow leaves a box's side", () => {
    const g = arrowGeometry(box(0, 0, 40, 100), box(0, 300, 40, 100));
    // centre line is vertical, so the exit is the half-height (50), not the
    // half-width; the 6px gap puts the endpoints at 106 and 294
    expect(g.x1).toBeCloseTo(20);
    expect(g.y1).toBeCloseTo(106);
    expect(g.x2).toBeCloseTo(20);
    expect(g.y2).toBeCloseTo(294);
  });

  it("handles coincident anchors without NaN", () => {
    const g = arrowGeometry(box(10, 10, 20, 20), box(10, 10, 20, 20));
    for (const value of [g.x1, g.y1, g.x2, g.y2]) expect(Number.isFinite(value)).toBe(true);
  });
});
