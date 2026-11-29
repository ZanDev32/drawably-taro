import { describe, expect, it } from "vitest";
import { buildFrames, type CanvasSink, type DrawOp, PAD, paintFrame } from "../src/sketch.js";
import type { SketchLayer } from "../src/sketch.js";
import { roughLine } from "../src/rough.js";

function recorder() {
  const calls: string[] = [];
  const values: Record<string, unknown>[] = [];
  const ctx: CanvasSink = {
    lineWidth: 0,
    strokeStyle: "",
    fillStyle: "",
    globalAlpha: 1,
    globalCompositeOperation: "source-over",
    save: () => calls.push("save"),
    restore: () => calls.push("restore"),
    beginPath: () => calls.push("beginPath"),
    moveTo: () => calls.push("moveTo"),
    lineTo: () => calls.push("lineTo"),
    quadraticCurveTo: () => calls.push("quad"),
    closePath: () => calls.push("close"),
    stroke: () => {
      calls.push("stroke");
      values.push({ lineWidth: ctx.lineWidth, strokeStyle: ctx.strokeStyle, alpha: ctx.globalAlpha });
    },
    fill: () => calls.push("fill"),
    clearRect: (x, y, w, h) => {
      calls.push("clearRect");
      values.push({ x, y, w, h });
    },
    translate: (x, y) => {
      calls.push("translate");
      values.push({ x, y });
    },
    scale: () => calls.push("scale"),
  };
  return { ctx, calls, values };
}

const layer = (paint: SketchLayer["paint"], gen = () => roughLine(0, 0, 10, 0, { seed: 1, roughness: 0 })): SketchLayer => ({
  paint,
  gen,
});

describe("buildFrames", () => {
  it("builds three frames when boiling and one when static", () => {
    const layers = [layer({ stroke: "#000" })];
    expect(buildFrames(layers, 100, 20, { seed: 1, roughness: 1, boil: 0.3 })).toHaveLength(3);
    expect(buildFrames(layers, 100, 20, { seed: 1, roughness: 1, boil: 0 })).toHaveLength(1);
  });

  it("is deterministic", () => {
    const layers = [layer({ stroke: "#000" })];
    const a = buildFrames(layers, 100, 20, { seed: 7, roughness: 1, boil: 0.3 });
    const b = buildFrames(layers, 100, 20, { seed: 7, roughness: 1, boil: 0.3 });
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it("generates one op per layer per frame", () => {
    const layers = [layer({ stroke: "#000" }), layer({ fill: "#111" })];
    const frames = buildFrames(layers, 100, 20, { seed: 1, roughness: 1, boil: 0.3 });
    for (const frame of frames) expect(frame).toHaveLength(2);
  });
});

describe("paintFrame", () => {
  const ops: DrawOp[] = [
    { stroke: roughLine(0, 0, 10, 0, { seed: 1, roughness: 0 }), paint: { stroke: "#2724d1", lineWidth: 3 } },
    { stroke: roughLine(0, 1, 10, 1, { seed: 1, roughness: 0 }), paint: { stroke: "#fff", fill: "#2724d1", opacity: 0.4 } },
  ];

  it("clears the padded cell and translates the drawing by PAD", () => {
    const { ctx, values } = recorder();
    paintFrame(ctx, ops, 100, 20);
    expect(values[0]).toEqual({ x: -PAD, y: -PAD, w: 100 + PAD * 2, h: 20 + PAD * 2 });
    expect(values[1]).toEqual({ x: PAD, y: PAD });
  });

  it("applies each layer's stroke, width and alpha", () => {
    const { ctx, values } = recorder();
    paintFrame(ctx, ops, 100, 20);
    expect(values[2]).toMatchObject({ lineWidth: 3, strokeStyle: "#2724d1", alpha: 1 });
    expect(values[3]).toMatchObject({ lineWidth: 2, strokeStyle: "#fff", alpha: 0.4 });
  });

  it("fills before it strokes a filled layer", () => {
    const { ctx, calls } = recorder();
    paintFrame(ctx, [ops[1]], 100, 20);
    expect(calls.indexOf("fill")).toBeGreaterThan(-1);
    expect(calls.indexOf("fill")).toBeLessThan(calls.indexOf("stroke"));
  });

  it("skips empty strokes", () => {
    const { ctx, calls } = recorder();
    paintFrame(ctx, [{ stroke: [], paint: { stroke: "#000" } }], 100, 20);
    expect(calls).not.toContain("stroke");
  });
});
