# drawably-taro: contributor spec

Taro 4 + React 18 port of [drawably](https://github.com/danielwh2/drawably).
Read this before changing anything. `README.md` is the consumer contract;
`.github/agent.md` is its short form.

## What this is

Hand-drawn UI where real Taro controls do the work and a hidden 2D canvas
paints the pen chrome as a PNG background behind them. Same geometry, seeds, boil cycle and palette as the
original. The renderer is the only thing that changed: mini programs have no
DOM, no SVG, no `getClientRects`, no `ResizeObserver`.

## Invariants: never break these

- **PNG chrome, Taro content.** A mini program canvas composites above
  webview text even when its pixels are transparent, so the visible sketch is a
  PNG background painted behind the content. The canvas is a single offscreen
  rasterizer per control. Nothing in the chrome receives a tap or contributes
  layout. `Input`, `Textarea` and `Picker` stay real Taro components. Checkbox,
  radio and toggle are `View`s because mini program checkboxes cannot be
  restyled, but they keep `role` and `aria-*`.
- **Zero runtime dependencies.** React, `@tarojs/taro` and
  `@tarojs/components` are peers. Nothing else.
- **Determinism.** Same seed, same stroke. All randomness goes through
  `mulberry32`; `Math.random()` exists only in `randomSeed()`.
- **Boil is CSS, not JS.** Three frames are painted and encoded once through
  one offscreen canvas, then shown as three background views whose opacity a
  single `step-end` keyframe swaps. No rAF, no interval, no redraw per frame.
  `boil: 0` renders one frame.
- **Reduced motion.** The CSS media query freezes the clock on frame 0 and
  drops transitions.
- **No DOM outside H5.** `document`, `window` and `HTMLCanvasElement` may only
  appear behind `typeof ... !== "undefined"` guards. Mini program builds must
  bundle and run with no DOM globals.
- **One measure path.** `Chrome` measures its host with a `SelectorQuery`
  bounding rect after every render (setState is a no-op when the size is
  unchanged) and acquires its one canvas with `fields({ node: true })`,
  retrying until Taro has mounted it.
- **Theme is values, not variables.** A canvas cannot read CSS custom
  properties. `DrawablyProvider` and per-component options resolve to concrete
  colours before drawing. `style.css` only handles layout and motion.
- **No layout shift.** Every control's size comes from its content. The
  canvas is drawn over the measured box plus `PAD` on each side.
- **The handle contract.** Every component takes `seed` and exposes
  `ref.resketch(seed?)`; buttons also expose `setState`. Composites group their
  strokes under one base seed so a single seed reproduces the piece.

## Architecture

| File | Owns |
| --- | --- |
| `src/prng.ts` | `mulberry32`, `randomSeed` |
| `src/rough.ts` | point sampling, jitter, stroke commands, every generator; `toPath` and `tracePath` serialize/replay the same commands |
| `src/sketch.ts` | layer/paint types, `buildFrames`, `paintFrame`, `PAD`, frame constants |
| `src/layers.ts` | per-control layer definitions, the only place colours and stroke widths are attached |
| `src/arrow.ts` | anchor-to-anchor geometry, free of Taro APIs (the component renders CSS strokes) |
| `src/chrome.tsx` | measurement, one offscreen canvas, PNG frame generation, background stack, content wrapper |
| `src/provider.tsx` | theme context |
| `src/components/*` | Taro components; no drawing logic beyond resolving options |
| `style.css` | host/content layout, frame keyframes, reduced motion |
| `demo/` | Taro 4 app used to verify H5 visually and to compile for weapp |

`dist/` is built by `bun run build` (`tsc`); the demo links the package with
`link:..` and its build scripts call the library build first, so a clean clone
is one `bun install && bun run build:h5` inside `demo/`.

## Adding a component

1. Layer factory in `src/layers.ts`, reusing existing generators. New geometry
   goes in `src/rough.ts` and returns stroke commands.
2. Component in `src/components/`, using `Chrome`, `useSketchSeed` and
   `useResolved`. Pass memoised `layers`; `Chrome` measures again whenever the
   identity changes.
3. Vitest case for geometry or state-dependent layers, in `tests/`.
4. Demo entry in `demo/src/pages/index/index.tsx`.
5. Export from `src/index.ts`, document in `README.md` and
   `.github/agent.md`.
6. `bunx tsc -p tsconfig.json --noEmit`, `bunx vitest run`, `bun run build`,
   then `cd demo && bun run build:h5` and look at the page.

## Platform notes

- `Chrome` requires the 2D canvas API (`type="2d"`), available in WeChat base
  library 2.9.0 and newer. Below that, content renders without chrome.
- H5 needs a small DOM fallback because some Taro versions return the canvas
  wrapper instead of the node from `fields({ node: true })`. It is guarded and
  lives in `chrome.tsx`.
- The demo pins one React copy (`resolve.alias` in `demo/config/index.ts`) for
  the linked package; the webpack page-chunk split otherwise loads a second
  copy and every hook call fails with a null dispatcher.
- Arrows are CSS strokes in a fixed overlay, because an arrow has no text to
  protect and a canvas would only add a native layer. H5 re-measures on scroll;
  mini programs only on resize, so arrows belong outside scrolling regions.
- Inline decorations get one box per phrase. There is no per-line
  `getClientRects` equivalent to reproduce the original wrapping behaviour.
