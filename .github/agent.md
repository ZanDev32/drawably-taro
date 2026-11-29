# drawably-taro

Hand-drawn UI for Taro 4 + React 18. Real Taro controls with a seeded pen
sketch painted as a PNG background behind them. No DOM or SVG is required at
runtime.

```
bun add drawably-taro
```

```ts
// app.ts
import "drawably-taro/style.css";
```

```tsx
import { DrawablyButton, DrawablyCard } from "drawably-taro";

<DrawablyCard>
  <DrawablyButton variant="solid" onClick={submit}>Done</DrawablyButton>
</DrawablyCard>
```

## Components

`DrawablyButton`, `DrawablyCard`, `DrawablyDivider`, `DrawablyBadge`,
`DrawablyInput`, `DrawablyTextarea`, `DrawablyCheckbox`, `DrawablyRadio`,
`DrawablyToggle`, `DrawablySelect`, `DrawablyList`, `DrawablyUnderline`,
`DrawablyHighlight`, `DrawablyCircle`, `DrawablyArrow`, `DrawablyChip`,
`DrawablyTabs`, `DrawablyTooltip`, `DrawablyAlert`, `DrawablySteps`,
`DrawablyKbd`, `DrawablyQuote`, `DrawablyPager`.

## Options

Every component: `seed`, `roughness`, `boil`, `stroke`, `fill`, `paper`,
`width`, `className`, `style`.

- `seed`: omit for a fresh sketch per mount, pass a number to reproduce.
- `boil`: pixel flicker per frame; `0` renders one static sketch.
- Button extras: `variant` (`outline` | `solid` | `scribble`), `state`
  (`idle` | `loading` | `error` | `success`), `tone` (`neutral` | `danger`).
- Badge: `variant` (`outline` | `scribble`). List: `marker` (`dash` | `check`).
- Select: `options: string[]`, `value` index, `onChange(index, label)`;
  renders a `Picker`.
- Tabs: `items`, `active`, `onChange(index)`. Pager: children are pages,
  `active`, `onChange(index)`.
- Arrow: `from` and `to` are element ids, with or without `#`.
- Tooltip: `to` is the target element id.
- Alert: `tag` renders a badge. Quote: `footer` renders a divider.

`ref` exposes `resketch(seed?)`; buttons also expose `setState(state)`.

## Theme

```tsx
<DrawablyProvider theme={{ stroke: "#1a1a1a", width: 2, boil: 0 }}>
```

Colours are values because the canvas cannot read CSS custom properties.

## Rules

- Do not draw the sketch with CSS borders. Use the components.
- Do not rely on the sketch for semantics; controls carry `role`, `aria-*`
  and Taro's own fields.
- Inline decorations cover a whole phrase as one box, not one drawing per
  wrapped line.
- Keep arrows out of scrolling containers on mini programs.
- `boil={0}` for long static pages: each boiling control owns one hidden
  canvas and three background frames.
- Font is opt-in: `loadDrawablyFont(url)` then set `theme.font`. The library
  never loads it.

MIT.
