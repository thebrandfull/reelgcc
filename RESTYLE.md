# ReelGCC — Premium Restyle Rulebook (v2)

The old look was judged "cheap": too rounded, gradient-heavy, gold-everything, glow
shadows. We are moving to **Khaleeji-modernist × Gulf-luxury**: flat near-black field,
hairline borders, sharp corners, ONE brushed-brass accent used sparingly, real
photography, editorial type, negative space. NO blur, NO glow, NO gradients on UI.

Apply these EXACT swaps to every className in your assigned files. Preserve all logic,
props, structure, and behavior — this is a restyle ONLY. Do not change any data calls,
handlers, state, or routing.

## Token swaps (find → replace in className strings)

### Surfaces / containers
- `glass-strong` → `bg-ink-950 border border-[color:var(--hair-strong)]`
- `glass` → `bg-ink-850 border border-[color:var(--hair)]`
- Remove ALL `backdrop-blur-*` utilities (delete them).
- `bg-night-gradient` → `bg-ink-950`
- Any `bg-gradient-to-* from-ink-* ...` used as a *surface* → keep ONLY if it's a
  media scrim (over photos/video). Scrims stay (they add depth over photography).
  UI panels must be flat `bg-ink-850` / `bg-ink-900` / `bg-ink-950`.

### Corners (sharpen)
- `rounded-3xl` → `rounded-md`
- `rounded-2xl` → `rounded-md`
- `rounded-xl` → `rounded`
- `rounded-lg` → `rounded`
- Keep `rounded-full` ONLY for: avatars, the small chips/pills, circular icon buttons,
  and the like/dot badges. Everything else uses `rounded` / `rounded-md` / sharp.

### Accent (de-gold)
- `bg-gold-gradient text-ink-950` (primary buttons) → `bg-brass text-ink-950`
- `bg-gold-gradient` (other) → `bg-brass`
- `.btn-gold` → `btn-brass`
- `.btn-ghost` → `btn-outline`
- `text-gradient-gold` → `text-sand-50` for normal headings; for the WORDMARK only use
  `text-brass serif` (the Fraunces serif).
- `text-sand-300` (old gold-ish) → `text-brass` if it's an accent/active state,
  else `text-sand-300` is fine (it's now a warm neutral grey — keep for secondary text).
- `shadow-glow`, `shadow-glow-lg`, `shadow-card` → delete (no glow). If a lift is needed
  use `shadow-lift` sparingly, else nothing.
- `story-ring` (conic rainbow) → a thin brass ring: wrap avatar in
  `<span className="p-[1.5px] rounded-full border border-brass/70">`. Or just drop the ring.

### Jewel accents (restrain)
- `text-majlis-rose` / `bg-majlis-rose` (likes) → `text-signal-like` / `bg-signal-like`
- `text-majlis-teal` → `text-brass` (success/active) — we only keep brass + one like-red.
- `text-majlis-violet` → `text-sand-300` (neutralize).
- `bg-majlis-*` decorative fills → `bg-ink-800` (neutralize) unless semantic (then signal-like).

### Type
- Big display headings / wordmark: add `serif` class (Fraunces) + `tracking-tightest`.
- Section/eyebrow labels: convert to `label` class (uppercase, tracked, `text-sand-400`)
  where it reads as a small section header. Use judgment — don't uppercase body text.
- Replace `font-bold` on hero numerals with `font-semibold tabular-nums`.
- Active-tab underline color: `bg-brass` (not gold-gradient).

### Color literal cleanups
- `text-white` for primary text → prefer `text-sand-50` (warm off-white). Keep `text-white`
  only where it sits over photos/video for max contrast.
- `text-white/55`, `text-white/40` for secondary over UI → `text-sand-300` / `text-sand-400`.
- Focus rings: `focus:ring-sand-400/50` → `focus:ring-brass/40`. Keep ring thin.

## Media
- Anywhere a poster/thumbnail/cover image renders, it is now a REAL photo (the data already
  provides real photo URLs via `reel.poster` / `photoFor` / `avatarFor`). Make image cells
  `object-cover bg-ink-900`. Add `loading="lazy"`. Do not add gradients behind images.
- Grid cells: sharp corners (`rounded` max), 1px gap on `bg-ink-950`, hairline dividers.

## Spacing / feel
- More negative space. Increase padding on headers a touch. Hairline dividers (`border-[color:var(--hair)]`)
  between list rows instead of filled cards where it reads cleaner.

## Hard don'ts
- No `backdrop-blur`. No glow shadows. No multi-stop gradients on buttons/cards.
- No rainbow/conic anything. No `rounded-3xl`/`rounded-2xl` survivors.
- Don't touch logic, data, handlers, imports of repo functions, or routing.

After editing, the file must still compile (same imports, same JSX shape). Verify visually-neutral:
you changed classes/strings only.
