# Motion Programme — Status

**Last updated:** 2026-12-01 · History: `archive/STATUS-history.md` (not read at resume).

## Now
- **Last DONE:** MOTION-28 (2026-12-01) — Journey time-axis record (`HomeRecord.astro`), 27-still Lab row (`CreativeLabTeaser.astro`), dark Contact visit card (`Contact.astro` + `ngrowo.webp`), juror panel + baseline measurements.
- **Active / next:** **MOTION-13 `READY`** — ambient decoration audit (runs on the final home after MOTION-28). Spec: `SPRINT_PLAN.md` `## MOTION-13`.
- **Order after:** 15 → 22 → 09 → 16 (rubric ≥ 8.5) → 23 (real recruiters + developers) → 10. Misses loop as `MOTION-L*`.

## Baseline (measured at MOTION-28 close)
| Gate | Value |
|---|---|
| Unit (touched) | 47 / 47 (`scroll-animations.guard`, `theme-tokens`, `lab-gallery`) |
| `check:types` | 89 errors / 65 hints (`scripts/astro-baseline.json`) |
| Build | 72 pages · links 1,512 / 0 broken |
| Payload `/` | **151.2 KB initial / 410.5 KB reachable / 30.7 KB HTML** · 8 islands (`3e/5d`) |
| Runtime `/` | scroll listeners **6 afterLoad / 7 afterScroll**, `rectReads` **0 / 0** |
| Home length | **9,530 px (10.59 screens @1440×900)** · **9,431 px (11.61 screens @375×812)** |
| Taste `/` | **5 FAIL** (`mono`, `hairline`, `few-pictures`, `off-centre`, `blank-gap`) |
| E2E (touched) | `motion-chapters` **7/7** (+1 skipped `prefers-reduced-data`); `creative-lab` + `career-spine` + `accessibility` verified |

## Open blockers / risks
- **MotionScore CLI not in PATH (`motionscore: command not found`):** `bun run score:motion` could not run here; re-run when `motionscore` binary is available (MOTION-13 / MOTION-09).
- **Floating chat FAB overlap on 375px Contact:** bottom-right `GlobalChrome` chat button overlaps the top-right corner of the `Email me` CTA at 375px (`m28-contact-375.jpg`) → owner MOTION-13 (ambient/chrome audit).
- **`prefers-reduced-data` cannot be emulated in Chromium:** 1 e2e skip; CSS rule enforced by source guard (`MOTION-09`).
- **Two-tier verification:** per-pass `gate:fast` (`vitest --changed` + `check:types`); `gate:sprint` once at sprint close / CI.

---
Update **Now** and **Baseline** here (replace, don't append). Narrative and evidence → `SESSION_LOG.md`; results → `archive/QA-results-log.md`.
