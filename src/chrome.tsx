import Taro from "@tarojs/taro";
import { View } from "@tarojs/components";
import type { ViewProps } from "@tarojs/components/types/View";
import {
  forwardRef,
  type ReactNode,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { buildFrames, type CanvasSink, frameCount, PAD, paintFrame, type SketchLayer } from "./sketch.js";
import { nextId } from "./ids.js";

export interface ChromeHandle {
  remeasure(): void;
}

export interface ChromeProps extends Omit<ViewProps, "id"> {
  id?: string;
  layers: SketchLayer[];
  seed: number;
  roughness: number;
  boil: number;
  inline?: boolean;
  children?: ReactNode;
}

interface Box {
  w: number;
  h: number;
}

interface RasterNode {
  width: number;
  height: number;
  getContext(type: "2d"): CanvasSink | null;
  toDataURL?(type?: string): string;
}

function pixelRatio(): number {
  try {
    return Taro.getWindowInfo?.().pixelRatio || Taro.getSystemInfoSync().pixelRatio || 1;
  } catch {
    return 1;
  }
}

// The sketch is rasterized on an offscreen surface: a visible mini program
// canvas composites above webview text, and a hidden one is not reliably
// initialized on first open. OffscreenCanvas is not a component at all, so
// neither problem applies.
function createRaster(): RasterNode | null {
  // H5 has a real detached canvas; mini programs have no DOM and use the
  // offscreen canvas API. Neither is part of the component tree, so neither
  // can cover text or be culled for being offscreen.
  if (typeof document !== "undefined") {
    const canvas = document.createElement("canvas");
    // a DOM canvas has a wider strokeStyle union than the painter writes to
    return canvas as unknown as RasterNode;
  }
  const createOffscreen = (Taro as { createOffscreenCanvas?: (o: unknown) => unknown })
    .createOffscreenCanvas;
  if (typeof createOffscreen === "function") {
    try {
      const canvas = createOffscreen.call(Taro, { type: "2d", width: 1, height: 1 });
      if (canvas && typeof canvas === "object" && "getContext" in canvas) {
        return canvas as RasterNode;
      }
    } catch {
      return null;
    }
  }
  return null;
}

export const Chrome = forwardRef<ChromeHandle, ChromeProps>(function Chrome(props, ref) {
  const { id, layers, seed, roughness, boil, inline, className, style, children, ...rest } = props;
  const autoId = useRef<string>();
  if (!autoId.current) autoId.current = nextId("drawably");
  const hostId = id ?? autoId.current;
  const frameTotal = frameCount(boil);

  const [box, setBox] = useState<Box | null>(null);
  const rasterRef = useRef<RasterNode | null>(null);
  // A visible mini program canvas composites above webview text and a hidden
  // one is not reliably initialized on first open, so the chrome is a PNG
  // background painted behind the content and the rasterizer is offscreen.
  const [frameUrls, setFrameUrls] = useState<string[]>([]);

  const measure = useCallback(() => {
    Taro.createSelectorQuery()
      .select(`#${hostId}`)
      .boundingClientRect()
      .exec((res) => {
        const rect = res?.[0];
        if (!rect || typeof rect !== "object" || !("width" in rect) || !("height" in rect)) return;
        const w = Number(rect.width);
        const h = Number(rect.height);
        if (!w || !h) return;
        setBox((prev) => (prev && prev.w === w && prev.h === h ? prev : { w, h }));
      });
  }, [hostId]);

  useImperativeHandle(ref, () => ({ remeasure: measure }), [measure]);

  useEffect(() => {
    // after every render: labels change width without changing layers, and
    // setBox is a no-op when the size is unchanged, so this settles at once
    const timer = setTimeout(measure, 0);
    return () => clearTimeout(timer);
  });

  useEffect(() => {
    const onResize = () => measure();
    if (typeof Taro.onWindowResize === "function") Taro.onWindowResize(onResize);
    return () => {
      if (typeof Taro.offWindowResize === "function") Taro.offWindowResize(onResize);
    };
  }, [measure]);

  const ratio = useRef<number>();
  if (ratio.current === undefined) ratio.current = pixelRatio();

  useEffect(() => {
    if (!box) return;
    const raster = rasterRef.current ?? (rasterRef.current = createRaster());
    if (!raster) return;
    const dpr = ratio.current ?? 1;
    const cellW = Math.max(1, Math.round((box.w + PAD * 2) * dpr));
    const cellH = Math.max(1, Math.round((box.h + PAD * 2) * dpr));
    const ops = buildFrames(layers, box.w, box.h, { seed, roughness, boil });
    const urls: string[] = [];

    for (const frame of ops) {
      // Reusing one canvas for several frames needs an explicit reset: some
      // mini program runtimes keep the transform when width/height are
      // assigned, so a plain scale() would compound per frame and draw the
      // second frame at dpr^2. Zero first forces the size to change.
      raster.width = 0;
      raster.height = 0;
      raster.width = cellW;
      raster.height = cellH;
      const ctx = raster.getContext("2d");
      if (!ctx) return;
      if (typeof ctx.setTransform === "function") ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      else ctx.scale(dpr, dpr);
      paintFrame(ctx, frame, box.w, box.h);
      const url = raster.toDataURL?.("image/png");
      urls.push(url ?? "");
    }

    if (urls.length === frameTotal && urls.every(Boolean)) {
      setFrameUrls((prev) =>
        prev.length === urls.length && prev.every((u, i) => u === urls[i]) ? prev : urls,
      );
    }
  }, [box, frameTotal, layers, seed, roughness, boil]);

  const frameStyle = useMemo(() => {
    if (!box) return undefined;
    return {
      position: "absolute" as const,
      left: `${-PAD}px`,
      top: `${-PAD}px`,
      width: `${box.w + PAD * 2}px`,
      height: `${box.h + PAD * 2}px`,
      backgroundSize: "100% 100%",
      backgroundRepeat: "no-repeat",
    };
  }, [box]);

  const hostClass = inline
    ? `drawably-host drawably-host--inline ${className ?? ""}`
    : `drawably-host ${className ?? ""}`;

  return (
    <View id={hostId} className={hostClass} style={style} {...rest}>
      {frameUrls.map((url, frame) => (
        <View
          key={`frame-${frame}`}
          className={
            frameUrls.length > 1
              ? `drawably-frame drawably-boil drawably-boil--${frame}`
              : "drawably-frame"
          }
          style={{ ...frameStyle, backgroundImage: `url("${url}")` }}
        />
      ))}
      <View className="drawably-content">{children}</View>
    </View>
  );
});
