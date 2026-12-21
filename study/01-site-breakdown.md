# Deep Study: All 8 UI, Motion & Charting Libraries

A complete technical breakdown of how each of the 8 studied websites builds its UI, motion, styling, data visualization, and tactile polish.

---

## Quick Comparison Matrix

| Library | Primary Focus | Primitives / Engine | Styling | Motion Engine | Sound / Sensory | Distribution |
| --- | --- | --- | --- | --- | --- | --- |
| **Arc UI** (`uiarc.dev`) | Calm, motion-first product UI & blocks (270 components, 155 blocks) | Custom React + semantic HTML | CSS Modules + CSS Variables (`foundation.css`), **no Tailwind** | Motion (`motion/react`) + shared `motionTokens` | Visual only | shadcn CLI (`@uiarc`), MCP |
| **Transitions.dev** (`transitions.dev`) | 60+ copy-paste micro-interactions & UI transitions | Vanilla CSS + lightweight React/JS (FLIP, 3D drum) | Pure CSS custom properties & transitions | Pure CSS (`cubic-bezier`) + minimal JS for FLIP | Visual only | Copy-paste CSS/React, Agent Skill |
| **beUI** (`beui.dev`) | Animated React & React Native components, charts, micro-interactions, sounds | React + Motion (`motion`) / RN Reanimated | Tailwind CSS v4 + semantic theme tokens | Framer Motion (`motion`) + springs | **49 Web Audio synthesized sounds** (zero audio files) | shadcn CLI (`@beui`), MCP, WebMCP |
| **BoardUI** (`boardui.com`) | Data-rich dashboards, finance/analytics & agentic UI (100+ components) | **React Aria Components** + TanStack Table | Tailwind CSS v4 + Figma-synced semantic tokens | CSS + React Aria state transitions + count-up | Visual only | `boardui` CLI / shadcn CLI, MCP |
| **Bencho** (`bencho.dev`) | 212 tactile, live-tunable micro-interactions & interactive charts | React + TypeScript | Tailwind / CSS | Framer Motion (`framer-motion`) springs + SVG | **Synthesized UI sounds** (`/sounds`, pitched per slice/tick) | Copy-paste MIT + Pro, Bench canvas, MCP |
| **EvilCharts** (`evilcharts.com`) | Handcrafted, animated, glow/gradient/patterned data charts | **Recharts** (SVG) & Apache ECharts | shadcn/ui + Tailwind CSS + `chartConfig` | Recharts animations + custom SVG `<filter>`/`<pattern>` | Visual only | shadcn CLI (`@evilcharts`) |
| **affectUI** (`affectui.com`) | 328 zero-dependency single-file components for SaaS & AI products | Pure React 19 (zero external deps) | **Self-contained styles inside each `.tsx` file** (no Tailwind) | Pure CSS keyframes & transitions (120/160/220/320ms) + WebGL backdrops | Visual only | shadcn CLI (`@affectui`), MCP |
| **Kobra Systems** (`kobra.systems`) | 120+ high-craft shadcn drop-in design system components | **Base UI** (`@base-ui/react`) + Embla / Vaul / EvilCharts | Tailwind CSS v4 + pure achromatic gray tokens | Asymmetric CSS curves + Motion springs | **Built-in Web Audio cues** (`@kobra/sound`) | shadcn CLI (`@kobra`), MCP |

---

## 1. Arc UI (`https://uiarc.dev/showcase`)

### Architecture & Philosophy
- **Calm, neutral craft**: 270 components and 155 blocks (125 components + 22 blocks free MIT).
- **CSS Modules + CSS Variables** (`foundation.css`), *not* Tailwind utility classes. Dark mode uses `data-theme="dark"` on `<html>`; accents use `data-accent` (`neutral`, `violet`, `blue`, `green`, `amber`, `orange`, `coral`, `rose`).
- **Motion tokens (`components/arc/motion-tokens.ts`)**:
  - Durations: `instant: 0.1s`, `fast: 0.15s`, `exit: 0.14s`, `standard: 0.2s`, `considered: 0.36s`.
  - Easings: `enter: [0.16, 1, 0.3, 1]`, `exit: [0.7, 0, 0.84, 0]`, `standard: [0.22, 1, 0.36, 1]`, `inOut: [0.65, 0, 0.35, 1]`.
  - Critically damped springs (zero bounce / zero jitter):
    - `snappy`: `{ type: "spring", visualDuration: 0.2, bounce: 0 }` (presses, toggles, thumbs)
    - `smooth`: `{ type: "spring", visualDuration: 0.3, bounce: 0 }` (panels, height changes, layout shifts)
    - `morph`: `{ type: "spring", visualDuration: 0.3, bounce: 0 }` (shape morphs, shared layout highlights)
    - `responsive`: `{ stiffness: 520, damping: 44 }`, `gentle`: `{ stiffness: 340, damping: 34 }`.
  - Stagger steps: `char: 0.016s`, `word: 0.04s`, `line: 0.08s`, `item: 0.035s` (cap total stagger under ~0.4s).
  - Blur crossfade radii: `subtle: 2px`, `soft: 4px`, `text: 8px`.

### Strict Design Rules
- **No eyebrow/kicker labels, no ALL CAPS, no em dashes in UI copy.**
- **Weights**: Regular (400) and Medium (500) only. Hierarchy comes from size, spacing, and contrast.
- **No nested cards** and no decorative gradients/glows inside standard controls.
- **In-place confirmation**: Prefer `confirm-morph` or `hold-to-confirm` over modals for destructive actions; confirm saves in place on the button/row rather than relying only on a toast.
- **Async-aware callbacks**: Callbacks typed `void | Promise<...>` automatically drive pending, success, and error states inside the component.

### Standout Showcase Components
- Cover Flow depth rail, Morphing Donut & Line Charts (arcs morph smoothly while center numbers roll), Billing Toggles, Wallet Stacks, Orbit Logos, `sortable-data-table`, `metric-card`, `segmented-control`, `confirm-morph`, `hold-to-confirm`.

---

## 2. Transitions.dev (`https://transitions.dev/`)

### Architecture & Philosophy
- Created by Jakub Antalik. Focuses on **pure, compositor-friendly CSS transitions** (`transform`, `opacity`, `filter`) and minimal JS (such as FLIP) rather than heavy animation runtimes.
- Every single transition is copy-pasteable in CSS + React with `@media (prefers-reduced-motion: reduce)` built in.
- Primary signature curve across almost all transitions: `cubic-bezier(0.22, 1, 0.36, 1)` (fast response, long silky deceleration), plus specialized curves like `cubic-bezier(0.35, -0.02, 0.43, 1)` for 3D drum spinning counters.

### Complete Transition Patterns Catalog (60+ patterns)
- **Layout & Data**: `card-resize`, `table-sort-reorder` (FLIP — First, Last, Invert, Play), `list-row-enter-and-exit`, `to-do-reorder`, `accordion`, `sidebar-collapse`, `drawer-sheet`, `panel-reveal`, `page-side-by-side`.
- **Navigation & Overlays**: `tabs-sliding` (pill indicator), `menu-dropdown`, `dropdown-menu-morph`, `modal-open-close`, `tooltip-open-close`, `toast-open-close`, `banner-stacking`, `carousel`, `pagination`.
- **Numbers & Text**: `spinning-counter` (3D drum digits), `number-pop-in`, `number-subtle-change`, `text-states-swap`, `texts-reveal`, `shimmer-text`, `pro-gradient-text`, `streaming-text`.
- **Controls & Feedback**: `button-press-and-hover`, `button-loading`, `spinner-to-check-morph`, `checkbox-check`, `toggle`, `radio`, `focus-ring`, `floating-label`, `magnetic-slider`, `chip-add-and-remove`, `copy-to-clipboard`, `error-state-shake`, `success-check`, `input-clear-with-dissolve`, `delete-with-smoky-dissolve`, `icon-swap`, `icon-morph`.
- **Loading & Media**: `skeleton-loader-and-reveal`, `organic-shimmer`, `matrix-dot-loader`, `image-open-tilt`, `3d-tilt`, `card-stack-hover`, `avatar-group-hover`, `confetti-burst`, `gooey-plus-menu`.

---

## 3. beUI (`https://beui.dev/`)

### Architecture & Philosophy
- Free, open-source animated React (+ React Native via Reanimated 4) component library installed as copy-paste source via shadcn CLI (`@beui/<slug>`), styled with Tailwind CSS v4 + Framer Motion (`motion`).
- **4-Question Motion Decision Framework**:
  1. *Check frequency*: Repeated actions should feel nearly instant (<200ms); save expressive motion for rare moments.
  2. *Name the purpose*: Explain space, confirm input, show state, or soften a change.
  3. *Choose physics*: Ease-out for entrances, ease-in-out for on-screen movement, linear for progress, springs for gestures.
  4. *Design the fallback*: Reduced motion keeps opacity/color feedback while removing travel, scale, parallax, and overshoot.
- **Exiting Overlay Pitfall (`useIsPresent` + `inert`)**: An overlay animating out inside `<AnimatePresence>` still intercepts clicks during its exit duration unless disabled with `useIsPresent()` + `inert` / `pointer-events-none`.

### Standout Features
- **62 Motion Components**: Dynamic Island, Animated Sidebar (`Cmd+B`), iOS 3D `rotateX` Wheel Picker, Sliding Tabs (`layoutId`), Animated Toast Stack (hover pause + swipe dismiss), Reorderable Lists, Command Palette (`Cmd+K`).
- **17 Animated Charts**: Activity, returns, price targets, order books.
- **28 Micro-Interactions**: Like, bookmark, upvote, copy, follow, star rating, add-to-cart.
- **49 Synthesized Web Audio Sounds (`sound-kit`)**: Pure Web Audio API synthesis (zero `.mp3`/`.wav` files) with `useSound` hook and `SoundProvider` for app-wide volume/mute (`tap`, `press`, `type`, `select`, `toggle`, `open`, `close`, `success`, `error`, `coin`, `check`, `pop`, `tick`, `trash`, etc.).

---

## 4. BoardUI (`https://www.boardui.com/`)

### Architecture & Philosophy
- React + Tailwind CSS v4 design system specifically engineered for **data-rich dashboards, finance apps, and agentic interfaces**.
- Built on **React Aria Components** (rock-solid accessibility, keyboard navigation, focus management, locale-aware number/date formatting, RTL support) and **TanStack Table** for data tables.
- Figma-first semantic tokens (`text`, `background`, `border`, `foreground`, `chart`) + composite typography utilities (`text-{family}-{weight}`). Dark mode flips via `.dark`.

### Standout Dashboard & Finance Components
- **Data Grid**: Virtualized spreadsheet with editable cells, range selection, filters, resizable columns, undo/redo, summaries, and CSV export.
- **Data Table**: TanStack-powered sorting, selection, pagination.
- **Financial & Analytics Chart Cards**:
  - `Revenue Chart Card` (year-over-year area with count-up headline, delta chip, hover readout)
  - `Orders Chart Card` (grouped year-over-year bars)
  - `Earnings Chart Card` (bar chart with period switcher + hover outline)
  - `Sankey Chart Card` (cash-flow pill nodes, target-tinted links, hover isolation)
  - `Bar List Card` (ranked rows with share bars behind labels + show-more pill)
  - `Heatmap Chart Card` & `Contributions Card` (daily spending / activity grids)
  - `Activity Rings Card`, `Radial Chart Card`, `Combo Chart Card` (bar + line dual axis), `Scatter Chart Card`, `Funnel Chart Card`.
- **Inputs & Controls**: `Number Field` (locale-aware currency/percent steppers), `Date Range Picker`, `Segmented Control` (Weekly / Monthly / Yearly), `Stat Cards`, `Theme Toggle` (click-origin circular reveal), `Command Palette`, `Drawer`, `Modal`, `Notification Center`.

---

## 5. Bencho (`https://bencho.dev/`)

### Architecture & Philosophy
- Created by Lorenzo Cabra. 212 live, tactile React + TypeScript + Framer Motion micro-interaction blocks where every block has **live tuning knobs** (speed, radius, depth, color/mono) and a side-by-side **Bench** canvas.
- Heavy focus on **physicality, playfulness, and synchronized audio-visual feedback**: interactions pair soft springs with subtle pitched sounds (e.g., rising strum per ring, pitched pat per pie slice).

### Standout Interactive Blocks (Especially for Finance/Logs)
- **3D Budget Donut**: Plain SVG donut that tilts between 3D (with extruded walls) and Flat view; tapping a slice pulls it forward on a spring, grays out others, rolls the center total, and plays a pitched pat.
- **Ring Chart**: Concentric radial bars that ripple outward on Week/Month switch with a rising strum and rolling digits.
- **Dot Chart**: One dot per order/item; switching grouping (Day vs Type) flies each individual dot on its own staggered spring to its new clump instead of redrawing.
- **Week Planner & Task Board**: Drag-and-drop cards that tilt on pickup and smoothly make room for neighbors.
- **Tactile Controls**: Dynamic Islands, Jelly Tabs (segmented control that stretches & wobbles), Liquid Toggles, Magnetic Selects, Slide-to-Confirm, Range Dials, Signature Pads, Progress Tracker checklists, Genie Effect photo viewers.

---

## 6. EvilCharts (`https://evilcharts.com/`)

### Architecture & Philosophy
- Open-source, handcrafted, aesthetic-first chart components built for **shadcn/ui + Tailwind CSS**, using **Recharts** (SVG) as the installable engine (with a shared `chartConfig` contract designed to mirror Apache ECharts).
- Solves the "generic boring Recharts" problem by layering **custom SVG `<defs>`** (`<filter>`, `<linearGradient>`, `<pattern>`, `<mask>`) directly inside Recharts components.

### Key Visual & Technical Craft
- **Shared `chartConfig`**: Single declarative object defining `label`, `colors` (solid or gradient arrays), and optional `icon` per data series.
- **SVG Glow Filters**: Uses `<filter>` with `<feGaussianBlur stdDeviation="8" result="blur" />`, `<feColorMatrix>` (50% alpha glow), and `<feMerge>` to make bars, lines, and active segments softly glow without canvas overhead.
- **SVG Pattern & Mask Fills**: Hatched, dotted, and gradient-masked `<pattern>` fills for bars, areas, and backgrounds.
- **Chart Catalog**: Area (bump/step/monotone, stacked, gradient), Bar (hatched, glowing, highlighted, negative), Line (glowing, dashed, dots), Composed (bar + line), Pie/Donut (glow, gradient), Radar (filled/lines/glow), Radial (full & semi-circle gauges), **GitHub-style Calendar Heatmap**, and **Sankey Flow Charts**.
- **Composable Chart UI**: Custom `Background` patterns, draggable zoom `Brush`, custom `Dots`, `Legend`, and rich interactive `Tooltip`.

---

## 7. affectUI (`https://www.affectui.com/`)

### Architecture & Philosophy
- Created by Florian Höller. 328 components, screens, blocks, illustrations, and motion effects for AI products and SaaS.
- **Zero Dependencies, Single-File `.tsx` Architecture**: Every component is one self-contained `.tsx` file with its own CSS inside — **no Tailwind, no Framer Motion, no external dependencies**. React 19, dark mode via CSS variables, and `prefers-reduced-motion` built in.

### Standardized Motion System
- **4 Strict Duration Tiers**:
  - `120ms` — Quick fades, tooltips, chevron rotations.
  - `160ms` — Standard popovers, menus, gliding highlights, branch folds.
  - `220ms` — Calm morphs, card relocations, panel resizes.
  - `320ms` — Slow staggered entrances (30–60ms per item).
- **Named Micro-Interaction Primitives**:
  - **Rise**: Fade in + subtle upward `translateY`.
  - **Pop**: Subtle overshoot scale (`0.86 → 1`) for selections.
  - **Glide**: Sliding highlight across tabs/menus.
  - **Sheen**: Synchronized light sweep across skeleton placeholders (`background-position`).
  - **Blur Crossfade**: Content swaps with a soft blur while the container smoothly resizes.
  - **Number Ticker**: Odometer digits rolling from 0 when scrolled into view.
  - **Tilt Card**: 3D pointer tilt + following glare + spring return.
  - **WebGL Gradients**: Live folded-color backdrops (`Apricot`, `Iris`, `Lagoon`) with dedicated dark-mode variants.

---

## 8. Kobra Systems (`https://kobra.systems/`)

### Architecture & Philosophy
- 120+ application components built on **Base UI** (`@base-ui/react`) + **Tailwind CSS v4** + shadcn CLI (`@kobra/<name>`).
- Designed as a quiet, ultra-disciplined production design system with full **RTL support** (`DirectionProvider` + logical CSS properties `ms-*`, `pe-*`, `start-*`, `text-start`, `rtl:-scale-x-100`).

### Kobra's 11-Rule House Style
1. **Color is information**: Pure achromatic gray neutrals; color arrives only through content and 4 equal-lightness status hues (`--error`, `--warning`, `--success`, `--info`).
2. **Two weights only**: `400` (regular) and `700` (bold). Size and color carry hierarchy.
3. **Dense interface typography**: `14px` body, `13px` secondary labels, headings rarely exceed `20px`, line length capped ~60ch.
4. **Concentric radii**: `--radius: 0.625rem` (10px), stepping 4px (`sm`/`md`/`lg`/`xl`). Child radius = parent radius minus padding between them (`r_inner = r_outer - gap`).
5. **One hairline, then depth**: A single ~10% opacity border/ring; further separation comes from shadow, never a heavier border.
6. **Short, asymmetric motion**: Entrances `150–250ms` on `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`; exits shorter on `--ease-exit: cubic-bezier(0.4, 0, 0.6, 1)`.
7. **Press gives, does not jump**: Pressed surface scales to `~0.99` while the label stays steady.
8. **One focus ring**: `focus-visible:ring-3 ring-ring/50` clearing 3:1 contrast.
9. **Busy button keeps its word**: Pass `loading` so the label transitions out and a spinner transitions in — never swap text to `"Saving..."` and never dim/disable the spinner.
10. **Changing numbers use `tabular-nums`**: Prevents horizontal layout jitter when counters update.
11. **Designed empty & loading states**: Content-shaped skeletons and actionable empty states.

### Standout Kobra Components
- `crm-table` (resizable columns), `grouped-table` (folds cleanly on narrow viewports), `kanban-board`, `chart` (powered by EvilCharts), `filter-chips` (neighboring active chips fuse into one track), `magnetic-dropzone`, `input-dissolve`, `morphing-icons`, `sound` (Web Audio press cues), `payment-card` (pointer tilt), `image-gallery` (ripple zoom).
