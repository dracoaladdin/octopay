# Unified UI, Motion, Sound & Chart Craft Playbook

Distilled engineering recipes and design laws shared across all 8 studied libraries (`uiarc.dev`, `transitions.dev`, `beui.dev`, `boardui.com`, `bencho.dev`, `evilcharts.com`, `affectui.com`, `kobra.systems`).

---

## 1. The Universal Motion Token System

Almost every top-tier library converged on the exact same timing and physics rules:

### Durations (Always Under 300ms for Routine UI)
| Role | Duration | Examples |
| --- | --- | --- |
| **Instant / Press** | `100ms – 150ms` | Button tap, icon swap, tooltip fade, chevron turn |
| **Exit** | `120ms – 150ms` | Always *faster* than entrance — departures shouldn't linger |
| **Standard Enter** | `160ms – 220ms` | Popovers, dropdowns, tab glides, accordion reveals, card swaps |
| **Considered / Spatial** | `250ms – 360ms` | Modals, side drawers, height morphs, FLIP table reorders |
| **Stagger Step** | `30ms – 60ms` / item | Cap total list stagger under `~400ms` so lists never feel sluggish |

### Proven Cubic-Bezier Curves (CSS)
```css
:root {
  /* Fast start, silky long deceleration (Arc, Transitions.dev, Kobra) */
  --ease-out-expo: cubic-bezier(0.16, 1, 0.3, 1);
  --ease-out-quint: cubic-bezier(0.22, 1, 0.36, 1);
  --ease-out-kobra: cubic-bezier(0.23, 1, 0.32, 1);

  /* Crisp exits */
  --ease-exit: cubic-bezier(0.4, 0, 0.6, 1);
  --ease-exit-sharp: cubic-bezier(0.7, 0, 0.84, 0);

  /* Elements moving while already on screen */
  --ease-in-out: cubic-bezier(0.65, 0, 0.35, 1);

  /* 3D rolling digit drum (Transitions.dev) */
  --ease-drum: cubic-bezier(0.35, -0.02, 0.43, 1);
}
```

### Proven Spring Presets (Framer Motion / `motion/react`)
Use **critically damped springs (`bounce: 0`)** for productivity/dashboard UI so nothing jitters; reserve slight bounce only for playful or gesture-driven widgets:
```ts
export const springs = {
  // Presses, toggles, checkboxes — instant, physical, zero overshoot
  snappy: { type: "spring", visualDuration: 0.2, bounce: 0 } as const,
  // Panels, accordions, height/width morphs — calm and smooth
  smooth: { type: "spring", visualDuration: 0.3, bounce: 0 } as const,
  // Shared layoutId highlights (tabs, segmented controls, active pills)
  morph: { type: "spring", visualDuration: 0.28, bounce: 0 } as const,
  // Gesture / drag / playful card lifts (Bencho-style)
  playful: { type: "spring", stiffness: 420, damping: 28 } as const,
};
```

---

## 2. Core Micro-Interaction Recipes

### A. Tactile Button Press & Loading State (Kobra + beUI + Arc)
- Scale down subtly on press: `scale: 0.97` to `0.99` (never jump or shift layout).
- **Keep button width stable when loading**: Fade/blur the label out and fade a spinner in over the center — never swap text to `"Saving..."` (which shifts layout) and never dim the spinner with `disabled` opacity.
- **In-place confirmation**: For quick saves or deletes, morph the button state (`Save → Checkmark`) or use a `hold-to-confirm` fill bar instead of popping a modal for every minor action.

### B. Sliding Indicator / Segmented Control (beUI + Arc + Transitions.dev)
- Render a shared `<motion.span layoutId="active-pill" transition={springs.morph} />` behind the active tab/segment.
- Always pair with `tabular-nums` if counts appear inside tabs.
- Ensure keyboard roving `tabindex` + arrow key navigation (or build on React Aria / Base UI).

### C. Rolling Numbers / Odometer Counter (Arc + Bencho + affectUI + Transitions.dev)
- **Rule #1**: Always apply `font-variant-numeric: tabular-nums` (`tabular-nums` in Tailwind) so digits share equal width and never jitter horizontally.
- **Technique**: Render a vertical strip of digits `0–9` inside an `overflow: hidden` window of height `1em`, and translate `Y` to `-${digit * 10}%` with a smooth spring or `--ease-drum`. Format currency symbols and commas statically outside the digit columns.

### D. FLIP Table Row Reordering & Filtering (Transitions.dev)
When sorting or filtering a table (e.g., sorting commissions by price or date):
1. **First**: Measure each row's `getBoundingClientRect().top` before the state update.
2. **Last**: Update React state (sort/filter) and measure new `top` inside `useLayoutEffect`.
3. **Invert**: Apply `transform: translateY(${oldTop - newTop}px)` with `transition: none`.
4. **Play**: Force reflow / next animation frame, set `transform: translateY(0)` with `transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1)`.
*(Or use Motion's `layout="position"` on rows for automatic FLIP.)*

### E. Blur-Crossfade Content Swap & Smooth Height Resize (Arc + affectUI + Transitions.dev)
- Measure inner content height with `ResizeObserver` and animate the outer wrapper height on `springs.smooth`.
- Crossfade swapping content with `opacity: 0, filter: blur(4px), y: 4` → `opacity: 1, filter: blur(0px), y: 0`. Keep blur small (`2px–4px`) and brief (`150ms–220ms`).

### F. Exiting Overlays Must Not Eat Clicks (beUI)
When animating a modal, dropdown, or drawer out with `<AnimatePresence>`:
- The exiting DOM node remains on top for ~150–250ms and will swallow pointer events if you only gate on `open`.
- Fix: Use `const isPresent = useIsPresent()` from `motion/react` and apply `pointerEvents: isPresent ? "auto" : "none"` (plus the HTML `inert` attribute when exiting).

### G. Accessibility & Reduced Motion (All 8 Sites)
- **Never animate layout-thrashing properties** (`top`, `left`, `margin`, `width` on every frame) when `transform` / `opacity` / `clip-path` can do the job.
- **Reduced motion is a designed state, not broken UI**:
  - In CSS: `@media (prefers-reduced-motion: reduce)` turns travel/scale/blur into clean, fast opacity fades (`100ms`).
  - In Framer Motion: Wrap app in `<MotionConfig reducedMotion="user">` AND use `useReducedMotion()` for custom `whileTap` / JS springs, because CSS media queries do not stop JS spring animations.

---

## 3. Visual Polish & Design System Laws

1. **Concentric Border Radii (Kobra)**: `innerRadius = outerRadius - padding`. If a card has `rounded-2xl` (`16px`) and `p-2` (`8px`), an inner pill or chart container gets `rounded-lg` (`8px`).
2. **One Hairline, Then Depth (Kobra + Arc)**: Use a single subtle `1px` border at ~8–12% opacity. Create elevation with soft layered shadows, not thicker or double borders.
3. **Achromatic Neutrals, Semantic Color (Kobra + Arc + BoardUI)**: Keep backgrounds, surfaces, and borders pure neutral gray (light & dark mode via CSS variables). Reserve color for *data* (charts), *status* (paid / in-progress / pending / cancelled), and *primary interactive accents*.
4. **Two Font Weights (Kobra + Arc)**: Stick to `400` + `500` (or `400` + `700`). Let size, opacity/contrast, and spacing create hierarchy.
5. **Click-Origin Theme Toggle (BoardUI)**: Use the View Transitions API (`document.startViewTransition`) with a circular `clip-path: circle(...)` expanding from the toggle button's `(x, y)` coordinates for an unforgettable light/dark switch.

---

## 4. Handcrafted Data Visualization Techniques (EvilCharts + BoardUI + Bencho)

### A. SVG Glow Filter (EvilCharts)
Drop inside Recharts `<defs>` and apply `filter="url(#chart-glow)"` to bars, lines, or active segments:
```xml
<filter id="chart-glow" x="-100%" y="-100%" width="300%" height="300%">
  <feGaussianBlur in="SourceGraphic" stdDeviation="8" result="blur" />
  <feColorMatrix
    in="blur"
    type="matrix"
    values="1 0 0 0 0
            0 1 0 0 0
            0 0 1 0 0
            0 0 0 0.5 0"
    result="glow"
  />
  <feMerge>
    <feMergeNode in="glow" />
    <feMergeNode in="SourceGraphic" />
  </feMerge>
</filter>
```

### B. Hover Isolation (BoardUI + Bencho + EvilCharts)
- When hovering a bar, donut slice, Sankey link, or legend item: highlight/thicken the active item and smoothly dim sibling series to `opacity: 0.25–0.35`.
- Link the card's **headline figure** to the hovered data point (rolling smoothly to that month/category's value, then returning to the total on mouse leave).

### C. Rich Chart Surfaces
- **Area gradients**: Vertical `<linearGradient>` fading from `0.35` opacity at the stroke down to `0.0` at the baseline.
- **Patterned bars / backgrounds**: Subtle SVG diagonal hatch or dot-grid `<pattern>` fills for visual texture without clutter.
- **Calendar Heatmaps**: GitHub-style daily grid colored by spending intensity or commission activity, with hover tooltips showing exact date + count + total spent.

---

## 5. Synthesized Web Audio Micro-Interactions (beUI + Bencho + Kobra)

Zero `.mp3`/`.wav` assets required — synthesize crisp, subtle UI sounds live with `AudioContext`:
- **Tap / Select**: Short sine/triangle oscillator (`~600–900Hz` dropping quickly over `20–40ms`) + exponential gain ramp to `0.001` (prevents audio clicks).
- **Toggle**: Two-stage snap — rising pitch for ON, falling pitch for OFF.
- **Success / Paid**: Two soft mallet-like sine notes rising a musical fifth (e.g., `C5 → G5` with `120ms` decay).
- **Tick (Counters / Sliders)**: Ultra-short filtered noise burst (`5–10ms`) pitched slightly higher as values rise.
- **Always provide an app-wide mute toggle** (`SoundProvider`), default to gentle volume (`0.15–0.25`), and initialize `AudioContext` lazily on the first user gesture.
