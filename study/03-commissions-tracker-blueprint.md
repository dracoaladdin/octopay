# Future Project Blueprint: Commissions & Spending Log Website

How the exact patterns, components, and craft from all 8 studied sites combine into a polished personal **Commissions & Spending Log** web app.

---

## 1. Recommended Architecture & Stack
- **Framework**: Next.js (App Router) or Vite + React 19 + TypeScript.
- **Styling**: Tailwind CSS v4 + semantic CSS variables (pure achromatic light/dark surfaces + 4 equal-lightness status tokens: `Paid/Completed`, `In Progress`, `Pending/Waitlist`, `Cancelled/Refunded`).
- **Accessibility Primitives**: Base UI (`@base-ui/react`, Kobra-style) or React Aria (BoardUI-style) for dialogs, drawers, selects, date pickers, and keyboard nav.
- **Motion**: `motion/react` (`MotionConfig reducedMotion="user"`) + CSS `--ease-out` / `--ease-exit` tokens from Arc, Transitions.dev, and Kobra.
- **Charts**: Recharts enhanced with EvilCharts SVG glow/gradients/patterns + BoardUI hover-linked headlines + Bencho-style interactive breakdowns.
- **Optional Sensory Layer**: Toggleable Web Audio sound kit (`SoundProvider`) for subtle tactile clicks, filter snaps, and payment-logged chimes.

---

## 2. Screen-by-Screen Mapping to Studied Patterns

### A. App Shell & Navigation
- **Collapsible Animated Sidebar** *(beUI / BoardUI)*: Floating or docked sidebar with `Cmd+B` toggle, quick search trigger (`Cmd+K`), and active sliding pill (`layoutId`).
- **Command Palette (`Cmd+K`)** *(BoardUI / Kobra / beUI)*: Instant search across artists, commission titles, tags, and quick actions ("+ Log Commission", "Filter: Unpaid", "Export CSV").
- **Click-Origin Theme Toggle** *(BoardUI)*: Circular reveal light/dark switch.

### B. Top KPI Stat Row
- **4 Metric Cards** *(BoardUI Stat Cards + Arc Metric Card + affectUI Number Ticker)*:
  1. **Total Spent** (All-time or selected period, rolling odometer digits with `tabular-nums`, period-over-period delta chip)
  2. **Active Commissions** (count + pending balance owed)
  3. **Average Commission Cost** (with trend sparkline)
  4. **Completed Works** (count + average turnaround days)
- **Period Switcher** *(Arc / BoardUI Segmented Control)*: `This Month | This Year | All Time` with a shared-layout sliding pill that smoothly morphs every KPI and chart below.

### C. Spending & Commission Analytics (Charts Section)
1. **Monthly Spending Area / Bar Chart** *(EvilCharts + BoardUI Revenue Chart Card)*:
   - Smooth gradient area or glowing rounded bars showing monthly spend (with optional year-over-year comparison).
   - Hovering any month rolls the card's headline figure to that month's exact spend and dims other bars.
2. **Spending Breakdown by Category / Artist** *(Bencho 3D/Flat Budget Donut + BoardUI Bar List Card)*:
   - Interactive donut chart (e.g., Character Art, Rigging, Emotes, Reference Sheets, Scenes) where clicking a slice pulls it forward, grays out the rest, and filters the log table below.
   - Companion **Bar List Card** showing Top Artists by total spent with proportional background share bars.
3. **Commission Activity Calendar Heatmap** *(EvilCharts / BoardUI Contributions Card)*:
   - GitHub-style daily grid showing when commissions were ordered or delivered, colored by spend intensity.
4. **Optional Cash-Flow Sankey** *(EvilCharts / BoardUI Finance Dashboard)*:
   - Flows from Payment Method / Budget Bucket → Category → Status (Paid / Deposit / Remaining).

### D. The Commissions Log Table (Core Workspace)
- **Sortable & Filterable Data Table** *(BoardUI Data Table / Kobra CRM Table + Transitions.dev FLIP)*:
  - Columns: Thumbnail/Avatar, Commission Title & Artist, Category Tag, Status Pill (`Waitlist`, `Sketch`, `In Progress`, `Completed`, `Cancelled`), Total Price / Paid / Balance (`tabular-nums`), Order Date, Delivery Date.
  - **FLIP Row Transitions**: Sorting by price/date or toggling filter chips smoothly glides rows into their new positions.
  - **Conjoined Filter Chips** *(Kobra `filter-chips`)*: Multi-select status/category chips that fuse cleanly into a track.
  - **Inline Quick Actions**: Hover row reveals quick "Mark Paid" (with `confirm-morph` + subtle success chime) or "Open Details".

### E. Commission Detail Slide-Over Drawer & Add/Edit Form
- **Slide-Over Drawer** *(Arc / BoardUI Drawer)*: Clicking any commission row opens a smooth right-side drawer (keeping the table context visible) showing:
  - Artist info, contact/social link, gallery of WIP/final artwork thumbnails (with **Lightbox** / **Image Gallery** ripple zoom from Kobra).
  - Payment milestone ledger (Deposit paid, Final payment, Tip, Currency conversion).
  - Timeline / activity log of status changes.
  - Notes & reference links.
- **Add Commission Form**:
  - Locale-aware `Number Field` for currency (`$`, `€`, `¥`) *(BoardUI)*.
  - `Date Picker` for order & due dates *(BoardUI / Kobra)*.
  - `Magnetic Dropzone` for attaching receipts or reference images *(Kobra)*.
  - Busy Save Button that morphs label → spinner → checkmark in place without shifting width *(Kobra / Arc)*.

---

## 3. Design Quality Checklist Before Shipping
- [ ] All money/count values use `tabular-nums` (zero layout jitter when rolling or filtering).
- [ ] Every entrance is `150–250ms` (`--ease-out`), every exit is faster (`120–150ms`, `--ease-exit`).
- [ ] Exiting modals/drawers/popovers set `pointer-events: none` / `inert` so they never swallow clicks.
- [ ] Concentric border radii across cards, inner badges, buttons, and inputs.
- [ ] Pure neutral surfaces in both light & dark mode; color reserved for data and status.
- [ ] Full keyboard navigation + `:focus-visible` ring + `prefers-reduced-motion` fallback.
- [ ] Designed empty states (e.g., first-time user or zero filter matches) and content-shaped shimmer skeletons.
