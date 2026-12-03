# Motion Programme — Status

**Last updated:** 2026-12-03 · History: `archive/STATUS-history.md` (not read at resume).

## Now
- **Last DONE:** MOTION-15 (2026-12-03) — Evidence-first project detail pages: added `src/lib/project-detail.ts` + `ProjectEvidence.astro` (owned responsive WebP/SVG or zero-JS data-derived SVG timeline + stack plate), structured highlights where source text has labelled parts, 65ch reading measure across all 22 `/work/<slug>` pages, and MOTION-12 + MOTION-25 display hierarchy + wide `.text-numeral` metrics.
- **Active / next:** **MOTION-22 `READY`** — Design notes (colophon). Spec: `SPRINT_PLAN.md` `## MOTION-22`.
- **Order after:** 09 → 16 (rubric ≥ 8.5) → 23 (real recruiters + developers) → 10. Misses loop as `MOTION-L*`.

## Baseline (measured at MOTION-15 close)
| Gate | Value |
|---|---|
| Unit (`gate:full`) | **1,150 / 1,150** (103 files; +11 `project-detail.test`; `projects-detail.dead-control.test` 5/5) |
| `check:types` | 89 errors / 64 warnings (`scripts/astro-baseline.json`, −1 warning: unused `headings` in `CaseStudyArticle.astro`) |
| Build | 72 pages · links 1,537 / 0 broken |
| Payload `/` | **150.4 KB initial / 171.1 KB reachable / 30.3 KB HTML** · 7 islands (`3e/4d`) |
| Payload `/work/ai-quranic-tafsir` | **148.3 KB initial / 152.0 KB reachable / 18.6 KB HTML (+0.3 KB HTML, 0 B JS)** · 3 islands (`2e/1d`) |
| Payload `/lab` | **176.7 KB initial / 264.1 KB reachable / 19.5 KB HTML** · 4 islands (`4e/0d`) |
| Runtime `/` (MOTION-13) | `idleFpsAtTop` **0** · `rafCalls` **4 / 5** · scroll listeners **7 / 8** |
| Runtime `/data` (MOTION-13) | `idleFpsAtTop` **2.5** · `rafCalls` **5 / 98** · scroll listeners **5 / 6** |
| MotionScore `/` (MOTION-13) | **S-tier (87/100)** — Desktop S (Anim S, Scroll A, Thrash S, GPU A 127 MB) · Mobile S · **0 D/F findings** |
| Detail pages (MOTION-15) | Evidence above fold **22/22** @1440 & @375 (was 2/22) · prose ≤ 65ch (`596px`) **22/22** (was 2/22) · overflow **0/22** · no-JS + reduced-motion verified |
| E2E (touched, `--workers=1`) | `projects-detail` **10/10** · `work` **32/32** |

## Open blockers / risks
- **`prefers-reduced-data` cannot be emulated in Chromium:** 1 e2e skip; CSS rule enforced by source guard (`MOTION-09`).
- **Two-tier verification:** per-pass `gate:fast` (`vitest --changed` + `check:types`); `gate:sprint` once at sprint close / CI.

---
Update **Now** and **Baseline** here (replace, don't append). Narrative and evidence → `SESSION_LOG.md`; results → `archive/QA-results-log.md`.
