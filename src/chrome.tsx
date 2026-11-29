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
import { buildFrames, type CanvasSink, PAD, paintFrame, type SketchLayer } from "./sketch.js";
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

// H5 puts the real <canvas> inside Taro's custom element; the query returns
// the wrapper on some versions, so unwrap it before giving up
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
  const frames = boil > 0 ? 3 : 1;

  const [box, setBox] = useState<Box | null>(null);
  const [nodes, setNodes] = useState<CanvasNode[]>([]);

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
      const query = Taro.createSelectorQuery();
      for (let f = 0; f < frames; f++) {
        query.select(`#${hostId}-frame-${f}`).fields({ node: true, size: true });
      }
      query.exec((res) => {
        if (!alive) return;
        const resolved = Array.from({ length: frames }, (_, f) => {
          const entry = res?.[f];
          const node =
            entry && typeof entry === "object" && "node" in entry ? entry.node : undefined;
          // older H5 builds return size but no node; fall back to the DOM
          return asCanvasNode(node) ?? h5Canvas(`${hostId}-frame-${f}`);
        });
        if (resolved.every((node) => node !== null)) {
          setNodes(resolved.filter((node): node is CanvasNode => node !== null));
        } else if (attempts++ < 40) {
          timer = setTimeout(acquire, 50);
        }
      });
    };

    acquire();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [box, frames, hostId]);

  const ratio = useRef<number>();
  if (ratio.current === undefined) ratio.current = pixelRatio();

  useEffect(() => {
    if (!box || nodes.length !== frames) return;
    const dpr = ratio.current ?? 1;
    const cellW = box.w + PAD * 2;
    const cellH = box.h + PAD * 2;
    const ops = buildFrames(layers, box.w, box.h, { seed, roughness, boil });
    nodes.forEach((node, frame) => {
      // canvas width assignment resets the context, so sizes and scale are
      // re-applied before every paint
      node.width = Math.max(1, Math.round(cellW * dpr));
      node.height = Math.max(1, Math.round(cellH * dpr));
      const ctx = node.getContext("2d");
      if (!ctx) return;
      ctx.scale(dpr, dpr);
      paintFrame(ctx, ops[frame], box.w, box.h);
    });
  }, [box, nodes, frames, layers, seed, roughness, boil]);

  // stable objects keep Taro's Canvas element from re-rendering: its H5
  // implementation rewrites the backing-store size on every render
  const canvasStyle = useMemo(() => {
    if (!box) return undefined;
    return {
      position: "absolute" as const,
      left: `${-PAD}px`,
      top: `${-PAD}px`,
      width: `${box.w + PAD * 2}px`,
      height: `${box.h + PAD * 2}px`,
    };
  }, [box]);

  const hostClass = inline ? `drawably-host drawably-host--inline ${className ?? ""}` : `drawably-host ${className ?? ""}`;

  return (
    <View id={hostId} className={hostClass} style={style} {...rest}>
      {box &&
        Array.from({ length: frames }, (_, frame) => (
          <Canvas
            key={frame}
            id={`${hostId}-frame-${frame}`}
            type="2d"
            ariaHidden
            className={frames > 1 ? `drawably-canvas drawably-boil drawably-boil--${frame}` : "drawably-canvas"}
            style={canvasStyle}
          />
        ))}
      <View className="drawably-content">{children}</View>
    </View>
  );
});
