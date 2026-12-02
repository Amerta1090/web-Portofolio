# Motion Programme — Status

**Last updated:** 2026-12-02 · History: `archive/STATUS-history.md` (not read at resume).

## Now
- **Last DONE:** MOTION-13 (2026-12-02) — Ambient decoration audit: removed `AmbientScene`/`SceneContent` (R3F), `CustomCursor`, `body::after` noise overlay, dead `--glow-warmth` script/token, and `LanguageNebula` infinite decorative loops; replaced global `0.01ms` reduced-motion kill with explicit `animation: none` (D-04); fixed 375px Contact/FAB overlap.
- **Active / next:** **MOTION-15 `READY`** — Evidence-first project detail pages. Spec: `SPRINT_PLAN.md` `## MOTION-15`.
- **Order after:** 22 → 09 → 16 (rubric ≥ 8.5) → 23 (real recruiters + developers) → 10. Misses loop as `MOTION-L*`.

## Baseline (measured at MOTION-13 close)
| Gate | Value |
|---|---|
| Unit (`gate:full`) | **1,139 / 1,139** (102 files; −11 deleted `CustomCursor.test`, −1 `GlobalChrome`, +5 `ambient-audit.guard`) |
| `check:types` | 89 errors / 65 warnings (`scripts/astro-baseline.json`, identical) |
| Build | 72 pages · links 1,512 / 0 broken |
| Payload `/` | **150.4 KB initial / 171.1 KB reachable (−239.4 KB) / 30.3 KB HTML** · 7 islands (`3e/4d`) |
| Payload `/work/ai-quranic-tafsir` | **148.3 KB initial / 152.0 KB reachable (−239.4 KB) / 18.3 KB HTML** · 3 islands (`2e/1d`) |
| Payload `/lab` | **176.7 KB initial / 264.1 KB reachable (−238.7 KB) / 19.5 KB HTML** · 4 islands (`4e/0d`) |
| Runtime `/` | `idleFpsAtTop` **0** (was 10) · `rafCalls` **4 / 5** (was 8 / 63) · scroll listeners **7 / 8** |
| Runtime `/data` | `idleFpsAtTop` **2.5** (was 144.5) · `rafCalls` **5 / 98** (was 13 / 434) · scroll listeners **5 / 6** |
| E2E (touched, `--workers=1`) | `assistant` **7/7** · `mobile-nav` **10/10** · `motion-chapters` **7/7** (+1 skipped `prefers-reduced-data`) · 375px Contact/FAB overlap **false** |

## Open blockers / risks
- **MotionScore CLI not in PATH (`motionscore: command not found`):** `bun run score:motion` could not run here; re-run when `motionscore` binary is available (MOTION-09).
- **`prefers-reduced-data` cannot be emulated in Chromium:** 1 e2e skip; CSS rule enforced by source guard (`MOTION-09`).
- **Two-tier verification:** per-pass `gate:fast` (`vitest --changed` + `check:types`); `gate:sprint` once at sprint close / CI.

---
Update **Now** and **Baseline** here (replace, don't append). Narrative and evidence → `SESSION_LOG.md`; results → `archive/QA-results-log.md`.
