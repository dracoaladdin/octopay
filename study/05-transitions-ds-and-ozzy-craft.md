# Study Supplement: Jakub Antalik `transitions-ds` & Ozzy `ozzyx.xyz/craft`

Captured verbatim motion rules and micro-interaction craft from:
- `https://x.com/Jakubantalik/status/2134676447864459376` (`github.com/Jakubantalik/transitions.dev/tree/main/skills/transitions-ds`)
- `https://x.com/ozzyxs1a/status/2134354831590769081` (`https://ozzyx.xyz/craft`)

---

## 1. Jakub Antalik's `transitions-ds` Motion Laws
- **Exact Semantic Token Scale**:
  - Pointer: `--motion-hover-in: 120ms`, `--motion-hover-out: 200ms` (gated strictly inside `@media (hover: hover) and (pointer: fine)` so touch devices never get stuck hover).
  - Press: `--motion-press: 80ms` down (`0.97` text buttons, `0.95` icon buttons — never below `0.95`), `--motion-release: 150ms` back on `cubic-bezier(0.22, 1, 0.36, 1)`.
  - Overlays: `250ms` in → `150ms` out (`--scale-large: 0.96`, `--scale-medium: 0.97`, `--scale-small: 0.98`).
  - Sheets/Drawers: `400ms` in → `250ms` out on `--motion-ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)`.
  - Focus: `:focus-visible` ring is **0ms instant** (never animate outline).
  - Loading buttons: Lock width by keeping the label in flow; cross-blur (`blur(2px)`, `scale: 0.6`) into spinner → check.
  - Copy-to-clipboard: Cross-blur icon swap (`scale: 0.25`, `blur(4px)`) + smoothly width-easing floating tooltip (`"Copy" → "Copied"`).
  - Shared-travel tooltips: One single bubble per toolbar group that tweens its position & width (`160ms cubic-bezier(0.22, 1, 0.36, 1)`) as the pointer moves between sibling triggers, with zero delay on retarget and `50ms` instant exit.
  - Error shake: 4-leg multi-segment percussive shake (`80ms + 60ms + 80ms + 60ms = 280ms`, `+6px → -6px → +4px → 0`, each leg eased with `cubic-bezier(0.22, 1, 0.36, 1)`).
  - List row arrival: Unfold at top + subtle arrival highlight flash (`1200ms`) so the eye immediately finds the newly inserted row.
  - Avatar stacks: Bouncy spread & lift (`--ease-bounce: cubic-bezier(0.34, 1.36, 0.64, 1)`).

## 2. Ozzy's `ozzyx.xyz/craft` Tactile Experiments Applied
- **Hold to Confirm, but Billiards**: Destructive delete buttons roll a glossy cue ball across a recessed pill rail into a dark pocket while holding, with subtle audio ticks and a clean pocket drop on completion.
- **Pixel-Dying Toasts**: Organic 24-pixel matrix decay strip along the bottom edge of Dynamic Island alerts that extinguishes pixel-by-pixel across the timer duration.
- **Effort, All the Way to Galaxy**: Luminous shimmering pixel cells lighting up along the Share `%` split track when splits hit `100% ✓`.
- **PlayStation XMB-style Floating Nav**: Open-sky icon rail with a single smoothly travelling glass tooltip bubble.
