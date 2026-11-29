import { type PathSink, type RoughOptions, type Stroke, tracePath } from "./rough.js";

// the canvas is drawn this many px larger than the host on every side so a
// stroke sitting on the edge (or an underline under the text box) is not cut
export const PAD = 14;

export interface Paint {
  stroke?: string;
  fill?: string;
  lineWidth?: number;
  opacity?: number;
  dash?: number[];
  composite?: "multiply" | "source-over";
}

export interface SketchLayer {
  paint: Paint;
  gen(w: number, h: number, o: RoughOptions): Stroke;
}

export interface DrawOp {
  stroke: Stroke;
  paint: Paint;
}

export interface CanvasSink extends PathSink {
  save(): void;
  restore(): void;
  beginPath(): void;
  stroke(): void;
  fill(): void;
  clearRect(x: number, y: number, w: number, h: number): void;
  translate(x: number, y: number): void;
  scale(x: number, y: number): void;
  setTransform?(a: number, b: number, c: number, d: number, e: number, f: number): void;
  setLineDash?(segments: number[]): void;
  lineWidth: number;
  strokeStyle: string;
  fillStyle: string;
  globalAlpha: number;
  globalCompositeOperation?: string;
}

export function frameCount(boil: number): number {
  return boil > 0 ? 3 : 1;
}

// one entry per boil frame; each entry carries every layer already generated
// at that frame's jitter, so painting is pure replay
export function buildFrames(
  layers: SketchLayer[],
  w: number,
  h: number,
  o: RoughOptions,
): DrawOp[][] {
  const count = frameCount(o.boil ?? 0);
  return Array.from({ length: count }, (_, frame) => {
    const frameOptions: RoughOptions =
      count === 1
        ? { ...o, boilSeed: undefined }
        : { ...o, boilSeed: o.seed + (frame + 1) * 7919 };
    return layers.map((layer) => ({
      stroke: layer.gen(w, h, frameOptions),
      paint: layer.paint,
    }));
  });
}

export function paintFrame(
  ctx: CanvasSink,
  ops: DrawOp[] | undefined,
  w: number,
  h: number,
): void {
  ctx.clearRect(-PAD, -PAD, w + PAD * 2, h + PAD * 2);
  if (!ops) return;
  ctx.save();
  ctx.translate(PAD, PAD);
  for (const { stroke, paint } of ops) {
    if (!stroke.length) continue;
    ctx.save();
    ctx.beginPath();
    tracePath(ctx, stroke);
    ctx.lineWidth = paint.lineWidth ?? 2;
    ctx.strokeStyle = paint.stroke ?? paint.fill ?? "#000";
    ctx.fillStyle = paint.fill ?? paint.stroke ?? "#000";
    ctx.globalAlpha = paint.opacity ?? 1;
    if (paint.composite && "globalCompositeOperation" in ctx) {
      ctx.globalCompositeOperation = paint.composite;
    }
    if (paint.dash && ctx.setLineDash) ctx.setLineDash(paint.dash);
    // fill first so a shape with both (the solid button blob) keeps its
    // outline on top of its own fill
    if (paint.fill) ctx.fill();
    if (paint.stroke) ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}
