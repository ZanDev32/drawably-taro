# drawably-taro

[![npm version](https://img.shields.io/npm/v/drawably-taro.svg)](https://www.npmjs.com/package/drawably-taro)

Hand-drawn UI for Taro 4 with React 18. A port of [drawably](https://github.com/danielwh2/drawably): the same seeded pen sketches, the same controls, rasterized on a 2D canvas and shown as PNG backgrounds instead of SVG so they work where a DOM does not exist.

Every mount draws a fresh sketch from seeded randomness. The stroke boils in
three prefab frames. Nothing in the library needs a browser-specific API.

![Buttons, checkbox, radio and toggle drawn in a boiling pen stroke](assets/demo.svg)

## Why canvas and not SVG

Taro mini program targets render to a WebView without a usable DOM: no
`document`, no SVG elements, no `getClientRects`, no `ResizeObserver`. The
original library depends on all four. The port keeps the geometry, the seeds,
the boil cycle and the visual language, and replaces the renderer:

| Original | This port |
| --- | --- |
| `<button>`, `<input>`, `<select>` | Taro `View`, `Input`, `Picker` |
| SVG paths injected under the control | one offscreen canvas paints PNG frames, shown as background images behind the content |
| `style.css` keyframes swapping path opacity | the same keyframes swapping three background frames |
| `offsetWidth` / `getClientRects` | `SelectorQuery` bounding rect |
| attach functions returning a handle | React components, `seed` prop, `ref.resketch()` |

The PNG step is not cosmetic. A WeChat canvas is a native component, and on
the mini program runtime it composites above webview text: a canvas layered
under a button hides the label even where its pixels are transparent. The
canvas is therefore kept offscreen as a rasterizer, and the visible chrome is
an ordinary background image, which sits behind text everywhere.

The port is not a drop-in replacement for `drawably`. Component names match,
but a few DOM-only concepts have Taro shapes: select takes `options`, list
takes children, arrow takes element ids.

## Install

```sh
bun add drawably-taro
# or
npm i drawably-taro
# or
pnpm add drawably-taro
```

Taro 4 and React 18 are peers. Import the stylesheet once, in `app.ts`:

```ts
import "drawably-taro/style.css";
```

## Quick start

```tsx
import { DrawablyButton, DrawablyCard } from "drawably-taro";

export default function Page() {
  return (
    <DrawablyCard>
      <DrawablyButton variant="solid" onClick={submit}>Done</DrawablyButton>
    </DrawablyCard>
  );
}
```

Every component returns a sketch handle through `ref`:

```tsx
const button = useRef<ButtonHandle>(null);
button.current?.resketch();      // redraw with a new random seed
button.current?.resketch(42);    // redraw with a specific seed
```

`seed` as a prop is the reproducible path: same seed, same sketch.

## Components

| Component | Renders | Notes |
| --- | --- | --- |
| `DrawablyButton` | button | `variant`: `outline` (default), `solid`, `scribble`; `state`: `idle`, `loading`, `error`, `success`; `tone`: `neutral`, `danger` |
| `DrawablyCard` | container | |
| `DrawablyDivider` | horizontal rule | |
| `DrawablyBadge` | inline tag | `variant`: `outline` (default), `scribble` |
| `DrawablyInput` | text input | Taro `Input` props pass through; `onValueChange(text)` is the value-only shortcut |
| `DrawablyTextarea` | textarea | Taro `Textarea` props pass through; `onValueChange(text)` is the value-only shortcut |
| `DrawablyCheckbox` | checkbox | `checked`, `defaultChecked`, `onChange` |
| `DrawablyRadio` | radio | group them yourself with `checked` |
| `DrawablyToggle` | switch | `role="switch"` |
| `DrawablySelect` | picker | `options: string[]`, `value` index, `onChange(index, label)` |
| `DrawablyList` | rows with one marker each | children are rows; `marker`: `dash` (default), `check` |
| `DrawablyUnderline` | inline text | one box per phrase, not per wrapped line |
| `DrawablyHighlight` | inline text | marker wash behind the text |
| `DrawablyCircle` | inline text | ellipse loop around the text |
| `DrawablyArrow` | annotation | `from`, `to` are element ids |
| `DrawablyChip` | check chip | |
| `DrawablyTabs` | tab row | `items`, `active`, `onChange(index)` |
| `DrawablyTooltip` | tip with arrow | `to` is the target element id |
| `DrawablyAlert` | alert | `tag` renders a sketched badge |
| `DrawablySteps` | checked list | |
| `DrawablyKbd` | key cap | steadier hand |
| `DrawablyQuote` | quote | `footer` gets a divider |
| `DrawablyPager` | page buttons | children are pages; `active`, `onChange(index)` |

The real Taro field stays in the tree, so text entry, placeholders, keyboard
and the picker are the platform's own. The sketch is a PNG background painted
behind the content, so it never takes a tap or covers a label.

Controls start at a 16px font size so Taro's 40px H5 rem base does not leak
into buttons and fields. Override it with `className` or `style` when your app
sets its own type scale.

## Options

All components take the same base options:

| Option | Default | What it does |
| --- | --- | --- |
| `seed` | random | Omit for a unique sketch per mount; pass a number for a reproducible one |
| `roughness` | `1` | Wobble of the base sketch |
| `boil` | `0.3` | Px of frame-to-frame flicker; `0` renders one static sketch |
| `stroke`, `fill`, `paper` | pen blue / pen blue / white | Colours |
| `width` | `2` | Stroke width in px |

Colours are values, not CSS custom properties: a canvas cannot read them.
Set them per component or once through the provider:

```tsx
import { DrawablyProvider } from "drawably-taro";

<DrawablyProvider theme={{ stroke: "#1a1a1a", fill: "#1a1a1a", paper: "#f4f4f0" }}>
  <App />
</DrawablyProvider>
```

Type is Inter when the page has it loaded, falling back to `system-ui`. The
library loads no font. The optional pen font is described below.

## Motion

Strokes boil gently: three frames of the same sketch, micro-wobbled around a
shared base, painted once and cycled by CSS opacity at 1200ms.
`prefers-reduced-motion: reduce` freezes the cycle and every transition.

Each boiling control owns one offscreen canvas and three background frames. It
paints and encodes the three frames only when its options or size change, not
per animation step. For long pages, pass `boil={0}` on decorative pieces or on
the whole provider theme to keep one frame and one canvas.

## Server and mini program notes

- The library is client-only by construction: the sketch is measured after
  layout, so components do not render strokes during SSR.
- Canvas requires the 2D canvas API (`type="2d"`) and `toDataURL`, available in
  WeChat base library 2.9.0 and newer. Older clients show the content without
  chrome.
- A control's size is measured once, on mount and whenever its sketch
  options change and on every render, so a label that grows re-measures itself.
  If layout changes without any render, call `ref.resketch()` to force a new
  measure.
- `DrawablyArrow` draws plain CSS strokes from anchor ids. It measures both
  anchors in viewport coordinates on mount, resize and H5 scroll. Mini
  programs do not expose page scroll events to a library component, so keep
  arrows out of scrolling regions there.
- `DrawablyUnderline`, `DrawablyHighlight` and `DrawablyCircle` get one box
  for the whole phrase. Text that wraps is decorated as a block, not line by
  line.

## Font (optional)

Drawably Pen ships in `assets/DrawablyPen.ttf`, the same pen strokes built as
a typeface. Host the file yourself, then:

```ts
import { loadDrawablyFont } from "drawably-taro";

await loadDrawablyFont("https://your-origin/assets/DrawablyPen.ttf");
```

Then set `fontFamily: '"Drawably Pen", Inter, sans-serif'` through the
provider:

```tsx
<DrawablyProvider theme={{ font: '"Drawably Pen", Inter, sans-serif' }}>
```

Nothing loads it automatically, and canvas text is not drawn by the library,
so the font only affects the labels you render inside the components.

## Build your own shapes

The renderer is exported. Every generator returns stroke commands, usable on a
canvas or serialized to an SVG path:

```ts
import { roughRoundedRect, variants } from "drawably-taro";
import { tracePath } from "drawably-taro";

const frames = variants(
  (o) => roughRoundedRect(0, 0, 200, 100, 12, o),
  { seed: 7, roughness: 1, boil: 0.3 },
);
// three strokes, one per boil frame

ctx.beginPath();
tracePath(ctx, frames[0]);
ctx.stroke();
```

Also exported: `roughLine`, `roughCircle`, `roughEllipse`, `roughArrow`,
`roughCheckmark`, `scribbleFill`, `toPath`, `variants`, `arrowGeometry`,
`buildFrames`, `paintFrame`, `mulberry32`, `randomSeed`.

## Platform support

| Platform | Status |
| --- | --- |
| H5 | Works; verified in the demo |
| WeChat mini program | Verified in WeChat DevTools 2.02.2609250, base library 3.5.8; offscreen canvas needs 2.16.1+ |
| Alipay / Swan / QQ / JD | Same component set, untested |
| React Native | Not supported: Taro RN has no canvas layer |

Custom checkbox, radio and toggle controls are `View`s, not native form
fields. Mini programs have no form semantics of their own, so the components
expose `role` and `aria-*` attributes for screen readers; H5 keyboard
activation is not provided by the library.

## Releasing

The `Publish` workflow runs on a `drawably-taro-v*` tag. The fork inherited
drawably's own `v0.1.0` ... `v0.4.2` tags, so release tags need this prefix.
The package uses npm Trusted Publishing: the trusted publisher on npmjs.com
points at `ZanDev32/drawably-taro` and `.github/workflows/publish.yml`, so no
`NPM_TOKEN` secret is needed. Bump the version, then:

```sh
git tag drawably-taro-v0.1.1
git push origin drawably-taro-v0.1.1
```

The workflow installs, typechecks, tests, builds, checks that the tag matches
`package.json`, verifies the tarball contains `dist/index.js`, and publishes
through OIDC. Provenance is generated automatically. A version that is already on npm is skipped, so re-running
a tag is safe. `workflow_dispatch` runs the same pipeline as a dry run by
default.

## Development

```sh
bun install
bun run test
bun run build

# use the checkout in another app
bun link
```

The demo links this package with `link:..` and its build scripts rebuild the
library first:

```sh
cd demo
bun install
bun run build:h5      # writes demo/dist; serves the H5 demo
bun run build:weapp   # writes the mini program bundle
```

The demo is a Taro 4 app. It pins one React copy in `config/index.ts` because
the library is linked with `link:..`; without that alias the mini program chunk
split can load a second React and hooks fail with a null dispatcher. Replace
`appid` in `demo/project.config.json` with one you own before opening the
project in WeChat DevTools; 2.x rejects `touristappid`.


## License

MIT. Original library by Daniel Belyi.
