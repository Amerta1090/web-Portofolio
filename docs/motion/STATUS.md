# Motion Programme — Status

**Last updated:** 2026-12-05 · History: `archive/STATUS-history.md` (not read at resume).

## Now
- **Last DONE:** MOTION-09 (2026-12-05) — Motion QA & budget sweep: 4-route × 7-width responsive matrix + 320px wheel check (0 overflow), reduced-motion / reduced-data / no-JS paths (26/26 passed, 1 Chromium reduced-data skip guarded by `scroll-animations.guard.test.ts` 23/23), runtime probe across 5 canonical routes, MotionScore S-tier (87/100, 0 D/F), Emil `review-animations` + GSAP `gsap-performance` + `web-design-guidelines` audit, fixes (`CodeDNAHelix` `useRafGuard` + staggered tween, `Contact.astro` `<p>` caption + reduced-motion + `h2` display cap, `CreativeLabTeaser` no-JS `.lab-ctl` + hover gating, `e2e/contact.spec.ts` MOTION-28 parity, `e2e/craft.spec.ts` global scrollbar selector), and full E2E `--workers=1` (336/336 runnable passed, 1 skipped).
- **Active / next:** **MOTION-16 `READY`** — Rating gate (KKM 8.5). Spec: `SPRINT_PLAN.md` `## MOTION-16`.
- **Order after:** 23 (real recruiters + developers) → 10 (programme release). Misses loop as `MOTION-L*`.

## Baseline (measured at MOTION-09 close)
| Gate | Value |
|---|---|
| Unit (`gate:full`) | **1,162 / 1,162** (104 files) |
| `check:types` | 89 errors / 64 warnings (`scripts/astro-baseline.json`, identical) |
| Build | 73 pages · links 1,789 / 0 broken |
| Payload `/` | **150.4 KB initial / 171.1 KB reachable / 30.4 KB HTML** · 7 islands (`3e/4d`) |
| Payload `/work/ai-quranic-tafsir` | **148.3 KB initial / 152.1 KB reachable / 18.7 KB HTML** · 3 islands (`2e/1d`) |
| Payload `/lab` | **176.8 KB initial / 264.1 KB reachable / 19.5 KB HTML** · 4 islands (`4e/0d`) |
| Payload `/data` | **154.0 KB initial / 496.9 KB reachable / 56.5 KB HTML** · 8 islands (`3e/5d`) |
| Payload `/design` | **148.3 KB initial / 148.3 KB reachable / 22.8 KB HTML** · 2 islands (`2e/0d`, 0 page islands) |
| Payload `/about` | **148.3 KB initial / 195.0 KB reachable / 25.8 KB HTML** · 3 islands (`2e/1d`) |
| Runtime `/` (MOTION-09) | `idleFpsAtTop` **0** · `rafCalls` **8 / 9** · scroll listeners **7 / 8** · `rectReads` **0 / 63** |
| Runtime `/work/ai-quranic-tafsir` | `idleFpsAtTop` **0** · `rafCalls` **15 / 15** · scroll listeners **3 / 4** · `rectReads` **0 / 0** |
| Runtime `/lab` | `idleFpsAtTop` **10** · `rafCalls` **5 / 68** · scroll listeners **4 / 5** · `rectReads` **0 / 0** |
| Runtime `/design` | `idleFpsAtTop` **0** · `rafCalls` **12 / 12** · scroll listeners **3 / 3** · `rectReads` **0 / 0** |
| Runtime `/data` | `idleFpsAtTop` **74** (non-gated) · `rafCalls` **38 / 438** · scroll listeners **6 / 11** · `rectReads` **0 / 3** |
| MotionScore `/` (MOTION-09) | **S-tier (87/100)** — Desktop S (Anim S, Scroll A, Thrash S, GPU A 127 MB) · Mobile S (GPU B 275 MB) · **0 D/F findings** |
| E2E full (`--workers=1`) | **336 / 336 runnable passed**, 1 skipped (`prefers-reduced-data` Chromium limitation) |

## Open blockers / risks
- **`prefers-reduced-data` cannot be emulated in Chromium:** 1 e2e skip; CSS rule enforced by `scroll-animations.guard.test.ts` (23/23).
- **`/data` post-scroll `idleFpsAtTop` (~74):** `CodeDNAHelix` dot loop now pauses off-screen via `useRafGuard`; remaining ticker activity comes from `BootSequence`/GSAP/Motion on `/data` (recorded, non-gated per `QA_CHECKLIST.md` §0.2).
- **Two-tier verification:** per-pass `gate:fast` (`vitest --changed` + `check:types`); `gate:sprint` once at sprint close / CI.

---
Update **Now** and **Baseline** here (replace, don't append). Narrative and evidence → `SESSION_LOG.md`; results → `archive/QA-results-log.md`.
