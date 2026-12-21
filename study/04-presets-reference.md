# Presets Reference Across All 8 Studied Websites

A breakdown of the exact theme, accent, density, motion, chart, and interactive presets exposed by each website.

---

## 1. Arc UI (`uiarc.dev`)
- **Accent Presets (`data-accent="..."`)**: 8 built-in accents — `neutral`, `violet`, `blue`, `green`, `amber`, `orange`, `coral`, `rose`.
- **Theme Presets (`data-theme="..."`)**: Light (default) and `dark`.
- **Density Presets**: Default vs `data-arc-density="comfortable"`.
- **Motion Presets (`motion-tokens.ts`)**:
  - Springs: `snappy` (fast, zero-bounce or slight 0.12 bounce), `smooth` (critically damped, zero overshoot for panels/height), `morph` (shared `layoutId` highlights & width morphs), `responsive` (`stiffness: 520, damping: 44`), `gentle` (`stiffness: 340, damping: 34`).
  - Durations: `instant`, `fast`, `exit`, `standard`, `considered`, plus CSS `--duration-spring` (`580ms`).
  - Easings: `enter`, `exit`, `standard`, `inOut`.
  - Blur presets: `subtle` (`2px`), `soft` (`4px`), `text` (`8px`).
  - Stagger presets: `char`, `word`, `line`, `item`.

## 2. Transitions.dev (`transitions.dev`)
- **Transition Curves & Feel Presets**:
  - Core smooth deceleration curve: `cubic-bezier(0.22, 1, 0.36, 1)` used across card resize, tabs sliding, FLIP table reorder, modals, and drawers.
  - 3D spinning drum curve: `cubic-bezier(0.35, -0.02, 0.43, 1)`.
  - Per-transition CSS custom properties (e.g. `--p9-dur`, `--p12-shake-ease`) that let you tune anticipation, spring overshoot, and shake timing live.

## 3. beUI (`beui.dev`)
- **Motion Token Presets**: `EASE_OUT`, `EASE_IN_OUT`, `SPRING_PRESS`, `SPRING_LAYOUT`.
- **Sound Kit Presets (`@beui/sound-kit`)**: 49 named synthesized audio presets (`tap`, `press`, `type`, `select`, `toggle`, `open`, `close`, `navigate`, `success`, `error`, `warning`, `notify`, `copy`, `delete`, `drop`, `tick`, `coin`, `check`, `pop`, etc.) controlled globally via `SoundProvider`.
- **Tab Style Presets**: `pill`, `segment`, `underline`.

## 4. BoardUI (`boardui.com`)
- **Two-Tier Color & Theme Presets**: OKLCH primitives mapped to semantic tokens (`text/*`, `background/*`, `border/*`, `foreground/*`, `chart/*`), with `.dark` remapping every token automatically and a single accent token driving every CTA.
- **Density Presets**: Roomy vs compact density (e.g. Dropdowns, Tables).
- **Dashboard Domain Presets (Templates)**: Home/Analytics, Finance (cash-flow Sankey, spending rings, daily spending heatmap, transactions table), Marketing, HR, Medical, Project Board (Kanban), AI Chat.

## 5. Bencho (`bencho.dev`)
- **Color Palette Presets**: Almost every block switches between `Colour` and `Mono` (and multi-series blocks like Dot Chart offer `Colour`, `Warm`, `Cool`, `Mono`).
- **Live Interactive Knob Presets**: Every block exposes live tuning controls—e.g. speed, wobble/spring strength, corner radius, 3D depth, donut hole size, dot size, snap step, letter spacing, fill/stroke—and lets you arrange & compare multiple blocks on the **Bench** canvas.
- **View Mode Presets**: e.g. `3D` vs `Flat` on Budget Donut, `Day` vs `Type` on Dot Chart, `Day / Week / Month` on Week Planner.

## 6. EvilCharts (`evilcharts.com`)
- **Chart Config Presets (`chartConfig`)**: Solid colors or multi-stop gradient arrays + icons per series.
- **Curve Presets**: `bump`, `step`, `monotoneY`, `natural`, `linear`.
- **Visual Treatment Presets**: SVG glow (`feGaussianBlur` + `feColorMatrix`), hatched/dotted `<pattern>` fills, gradient-masked areas, stacked / overlapping / 100% stack modes, full vs semi-circle radial gauges.

## 7. affectUI (`affectui.com`)
- **4-Tier Timing Presets**: `120ms` (quick fades), `160ms` (standard popovers/glides), `220ms` (calm morphs/resizes), `320ms` (staggered list entrances).
- **Named Effect Presets**: `Rise`, `Pop`, `Glide`, `Sheen`, `Blur Crossfade`, `Number Ticker`, `Tilt Card`.
- **WebGL Backdrop Presets**: `Apricot Gradient`, `Iris Gradient`, `Lagoon Gradient`, `Gradient Floor`, `Grid Background` (each with light & dark mode versions).

## 8. Kobra Systems (`kobra.systems`)
- **OKLCH Hue Presets (`--accent-hue`)**: Swappable single-hue accent presets (e.g., `15`, `48`, `80`, `118`, `158`, `190`, `215`, `255`, `285`, `315`) layered over pure achromatic grays.
- **Concentric Radius Scale**: `--radius` (`0.625rem` / `10px`) with `sm`, `md`, `lg`, `xl` stepping `4px` each way.
- **Asymmetric Motion Presets**: `--ease-out` (`cubic-bezier(0.23, 1, 0.32, 1)`) for entrances and `--ease-exit` (`cubic-bezier(0.4, 0, 0.6, 1)`) for faster exits.
- **RTL Direction Preset**: Global `DirectionProvider` flipping layout, icons, and gestures automatically.
