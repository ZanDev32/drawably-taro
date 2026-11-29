import { describe, expect, it } from "vitest";
import {
  badgeLayers,
  buttonLayers,
  checkboxLayers,
  type Ink,
  markerLayers,
  radioLayers,
  selectLayers,
  toggleLayers,
} from "../src/layers.js";
import type { Cmd, Stroke } from "../src/rough.js";

const ink: Ink = { stroke: "#2724d1", fill: "#2724d1", width: 2 };
const o = { seed: 3, roughness: 1, boil: 0 };

const bounds = (stroke: Stroke) => {
  const xs: number[] = [];
  for (const cmd of stroke) {
    if (cmd.c === "M" || cmd.c === "L") xs.push(cmd.x);
    else if (cmd.c === "Q") xs.push(cmd.cx, cmd.x);
  }
  return { min: Math.min(...xs), max: Math.max(...xs) };
};

const subpaths = (stroke: Stroke) => stroke.filter((cmd: Cmd) => cmd.c === "M").length;

describe("button layers", () => {
  it("outline draws one stroke layer", () => {
    expect(buttonLayers("outline", ink)).toHaveLength(1);
  });

  it("solid adds a filled blob under the outline", () => {
    const layers = buttonLayers("solid", ink);
    expect(layers).toHaveLength(2);
    expect(layers[0].paint).toMatchObject({ fill: "#2724d1", stroke: "#2724d1", lineWidth: 4 });
  });

  it("scribble adds a hatch layer under the outline", () => {
    const layers = buttonLayers("scribble", ink);
    expect(layers).toHaveLength(2);
    expect(layers[0].paint.lineWidth).toBe(1.5);
  });
});

describe("state layers", () => {
  it("checkbox draws the check only when checked", () => {
    expect(checkboxLayers(false, ink)).toHaveLength(1);
    expect(checkboxLayers(true, ink)).toHaveLength(2);
  });

  it("radio draws the dot only when checked", () => {
    expect(radioLayers(false, ink)).toHaveLength(1);
    expect(radioLayers(true, ink)).toHaveLength(2);
  });

  it("toggle moves the knob to the right end when checked", () => {
    const off = toggleLayers(false, ink)[1].gen(44, 24, o);
    const on = toggleLayers(true, ink)[1].gen(44, 24, o);
    expect(bounds(on).min).toBeGreaterThan(bounds(off).max);
  });

  it("toggle derives the knob travel from its box", () => {
    const wide = toggleLayers(true, ink)[1].gen(80, 24, o);
    expect(bounds(wide).max).toBeGreaterThan(bounds(toggleLayers(true, ink)[1].gen(44, 24, o)).max);
  });
});

describe("field and composite layers", () => {
  it("select draws the box and a two-stroke chevron", () => {
    const layers = selectLayers(ink);
    expect(layers).toHaveLength(2);
    expect(subpaths(layers[1].gen(200, 40, o))).toBeGreaterThanOrEqual(2);
  });

  it("badge scribble adds a hatch layer", () => {
    expect(badgeLayers("outline", ink)).toHaveLength(1);
    expect(badgeLayers("scribble", ink)).toHaveLength(2);
  });

  it("marker swaps a dash for a check", () => {
    const dash = markerLayers("dash", ink)[0].gen(10, 22, o);
    const check = markerLayers("check", ink)[0].gen(10, 22, o);
    expect(dash).not.toEqual(check);
    expect(subpaths(dash)).toBe(2);
    expect(subpaths(check)).toBe(1);
  });
});
