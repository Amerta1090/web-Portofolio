# Motion Programme — Status

**Last updated:** 2026-12-04 · History: `archive/STATUS-history.md` (not read at resume).

## Now
- **Last DONE:** MOTION-22 (2026-12-04) — Living design notes / colophon at `/design` (`src/lib/design-tokens.ts` + `src/pages/design.astro`): build-time token reader parsing `theme.css`, `global.css`, `motion.ts`, `check-performance-budget.mjs`, and `public/` assets; OKLCH + WCAG 2.1 contrast computed at build time; zero-JS reduced-motion-aware duration/easing curve demos; all 5 design principles (chunking, hierarchy, 60/30/10, Von Restorff, Doherty); stylesheet-sync + no-hardcoded-token unit guard (`design-tokens.test.ts` 11/11, mutation killed).
- **Active / next:** **MOTION-09 `READY`** — Motion QA & budget sweep. Spec: `SPRINT_PLAN.md` `## MOTION-09`.
- **Order after:** 16 (rubric ≥ 8.5) → 23 (real recruiters + developers) → 10. Misses loop as `MOTION-L*`.

## Baseline (measured at MOTION-22 close)
| Gate | Value |
|---|---|
| Unit (`gate:full`) | **1,162 / 1,162** (104 files; +11 `design-tokens.test.ts`) |
| `check:types` | 89 errors / 64 warnings (`scripts/astro-baseline.json`, identical) |
| Build | 73 pages (+1 `/design`, +`/og/design.png`) · links 1,789 / 0 broken |
| Payload `/` | **150.4 KB initial / 171.1 KB reachable / 30.4 KB HTML** · 7 islands (`3e/4d`) |
| Payload `/work/ai-quranic-tafsir` | **148.3 KB initial / 152.1 KB reachable / 18.7 KB HTML** · 3 islands (`2e/1d`) |
| Payload `/lab` | **176.8 KB initial / 264.1 KB reachable / 19.5 KB HTML** · 4 islands (`4e/0d`) |
| Payload `/design` | **22.8 KB HTML gz** · 2 global chrome islands (0 page islands, 0 B page JS) |
| Runtime `/` (MOTION-13) | `idleFpsAtTop` **0** · `rafCalls` **4 / 5** · scroll listeners **7 / 8** |
| Runtime `/data` (MOTION-13) | `idleFpsAtTop` **2.5** · `rafCalls` **5 / 98** · scroll listeners **5 / 6** |
| MotionScore `/` (MOTION-13) | **S-tier (87/100)** — Desktop S (Anim S, Scroll A, Thrash S, GPU A 127 MB) · Mobile S · **0 D/F findings** |
| E2E (touched, `--workers=1`) | `design` **3/3** (footer nav, live token parity, reduced motion + positive control, 0 overflow @375 & @1440) |

## Open blockers / risks
- **`prefers-reduced-data` cannot be emulated in Chromium:** 1 e2e skip; CSS rule enforced by source guard (`MOTION-09`).
- **Two-tier verification:** per-pass `gate:fast` (`vitest --changed` + `check:types`); `gate:sprint` once at sprint close / CI.

---
Update **Now** and **Baseline** here (replace, don't append). Narrative and evidence → `SESSION_LOG.md`; results → `archive/QA-results-log.md`.
