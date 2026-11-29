import Taro from "@tarojs/taro";
import { Canvas, View } from "@tarojs/components";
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

interface CanvasNode {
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

// a selector query result names the canvas node only by its API; width,
// height and a 2d context are what the painter needs
function asCanvasNode(value: unknown): CanvasNode | null {
  if (!value || typeof value !== "object") return null;
  if (!("getContext" in value) || typeof value.getContext !== "function") return null;
  return value as CanvasNode;
}

// H5 puts the real <canvas> inside Taro's custom element; some versions
// return the wrapper, so unwrap it before giving up
function h5Canvas(id: string): CanvasNode | null {
  if (typeof document === "undefined") return null;
  const host = document.getElementById(id);
  if (!host) return null;
  const canvas = host instanceof HTMLCanvasElement ? host : host.querySelector("canvas");
  // a DOM canvas has a wider strokeStyle union than the painter writes to
  if (!(canvas instanceof HTMLCanvasElement)) return null;
  return canvas as unknown as CanvasNode;
}

export const Chrome = forwardRef<ChromeHandle, ChromeProps>(function Chrome(props, ref) {
  const { id, layers, seed, roughness, boil, inline, className, style, children, ...rest } = props;
  const autoId = useRef<string>();
  if (!autoId.current) autoId.current = nextId("drawably");
  const hostId = id ?? autoId.current;
  const canvasId = `${hostId}-paint`;
  const frameTotal = frameCount(boil);

  const [box, setBox] = useState<Box | null>(null);
  const [node, setNode] = useState<CanvasNode | null>(null);
  // A mini program canvas is a native component that composites above webview
  // text, so the visible chrome is a PNG background painted behind the
  // content. The canvas only exists to produce those images.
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

  useEffect(() => {
    if (!box) return;
    let alive = true;
    let attempts = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const acquire = () => {
      Taro.createSelectorQuery()
        .select(`#${canvasId}`)
        .fields({ node: true, size: true })
        .exec((res) => {
          if (!alive) return;
          const entry = res?.[0];
          const found =
            entry && typeof entry === "object" && "node" in entry
              ? asCanvasNode(entry.node)
              : null;
          const resolved = found ?? h5Canvas(canvasId);
          if (resolved) setNode(resolved);
          else if (attempts++ < 40) timer = setTimeout(acquire, 50);
        });
    };

    acquire();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [box, canvasId]);

  const ratio = useRef<number>();
  if (ratio.current === undefined) ratio.current = pixelRatio();

  useEffect(() => {
    if (!box || !node) return;
    const dpr = ratio.current ?? 1;
    const cellW = Math.max(1, Math.round((box.w + PAD * 2) * dpr));
    const cellH = Math.max(1, Math.round((box.h + PAD * 2) * dpr));
    const ops = buildFrames(layers, box.w, box.h, { seed, roughness, boil });
    const urls: string[] = [];

    for (const frame of ops) {
      // canvas width assignment resets the context, so sizes and scale are
      // re-applied before every paint
      node.width = cellW;
      node.height = cellH;
      const ctx = node.getContext("2d");
      if (!ctx) return;
      ctx.scale(dpr, dpr);
      paintFrame(ctx, frame, box.w, box.h);
      const url = node.toDataURL?.("image/png");
      urls.push(url ?? "");
    }

    if (urls.length === frameTotal && urls.every(Boolean)) {
      setFrameUrls((prev) =>
        prev.length === urls.length && prev.every((u, i) => u === urls[i]) ? prev : urls,
      );
    }
  }, [box, node, frameTotal, layers, seed, roughness, boil]);

  const canvasStyle = useMemo(
    () => ({
      position: "absolute" as const,
      left: "-9999px",
      top: "0px",
      width: "1px",
      height: "1px",
      opacity: 0,
    }),
    [],
  );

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
      {box && (
        <Canvas
          id={canvasId}
          type="2d"
          ariaHidden
          className="drawably-canvas"
          style={canvasStyle}
        />
      )}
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
