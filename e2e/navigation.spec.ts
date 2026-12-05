import { type Page, expect, test } from "@playwright/test";

/**
 * Q4.3 — navigation hierarchy on `/`.
 *
 * The home page used to render a second navigation in the top-right corner
 * (`MorphingNavigation`): dots below 100px of scroll, a text list below 300px,
 * and a hamburger button past 600px. It duplicated the header nav, duplicated
 * the right-middle position readout, and — measured in Chromium at 375x812 —
 * its hamburger at x=311,y=24 was painted on top of the header theme toggle at
 * x=319,y=12. It is removed from the markup, not hidden.
 *
 * Every assertion below is pinned to one of those measurements.
 */

/**
 * Arrival-polled, not settle-polled. The old helper returned the target's top
 * once two reads landed within 1px, which reads frame starvation as "stable":
 * in a full-suite run the smooth scroll paused for >100ms before it started, so
 * two reads at the *pre-scroll* position looked settled and the test measured
 * 11636px (the section's document offset) as if the click had done nothing.
 * Polling the distance to the known target cannot pass early; it can only time
 * out on a real miss (same class as `career-spine.spec.ts`, MOTION-03).
 */
const arriveTop = async (
  page: Page,
  selector: string,
  { limit = 120, absolute = true, timeoutMs = 15000 } = {},
): Promise<number> => {
  const read = () => page.locator(selector).evaluate((el) => el.getBoundingClientRect().top);
  let observed = await read();
  await expect
    .poll(
      async () => {
        observed = await read();
        return absolute ? Math.abs(observed) : observed;
      },
      { timeout: timeoutMs },
    )
    .toBeLessThan(limit);
  return observed;
};

/**
 * Interactive controls painted inside the header band that are NOT the header's
 * own. Only overlay-positioned ones (`fixed`/`sticky`) qualify: in-flow links
 * legitimately transit the band while scrolling — beneath the fixed header,
 * which wins by z-index — and snapshotting them there proves only that a scroll
 * (or an early-load layout before above-fold images arrive) was in flight.
 * Since M1.6.1 that includes the About metric cards, which used to be blind
 * `<div>`s to this helper. The removed morphing nav failed this because its
 * hamburger was `position: fixed` at (1378,16) on desktop, over the theme
 * toggle on mobile — a shape this filter still catches.
 */
const foreignControlsInHeaderBand = (page: Page) =>
  page.evaluate(() => {
    const out: { name: string; x: number; y: number }[] = [];
    for (const el of document.querySelectorAll<HTMLElement>("a,button")) {
      if (el.closest("header")) continue;
      const s = window.getComputedStyle(el);
      if (s.display === "none" || s.visibility === "hidden") continue;
      if (s.position !== "fixed" && s.position !== "sticky") continue;
      if (el.closest("[aria-hidden='true']")) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.top < 0 || r.top > 70) continue;
      out.push({
        name: (el.getAttribute("aria-label") ?? el.textContent ?? "").trim().replace(/\s+/g, " "),
        x: Math.round(r.x),
        y: Math.round(r.y),
      });
    }
    return out;
  });

test.describe("Navigation hierarchy — one primary nav, one position readout", () => {
  test("the home page renders exactly the header's two navs, not a third", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("load");

    // Primary (desktop list) + Mobile (burger sheet). The removed nav was #3.
    await expect(page.locator("nav")).toHaveCount(2);
    await expect(page.locator("nav[aria-label='Primary']")).toHaveCount(1);
    await expect(page.locator("nav[aria-label='Mobile']")).toHaveCount(1);

    // Nothing in the old nav's markup survives in the DOM either.
    await expect(page.locator("nav.fixed")).toHaveCount(0);
  });

  test("past the old 600px threshold no extra control is painted over the header", async ({
    page,
  }) => {
    await page.goto("/");
    // Instant, then confirmed settled: `scroll-behavior: smooth` makes a plain
    // `scrollTo` animate, and a fixed `waitForTimeout(600)` snapshots mid-flight
    // under load — in-flow content (now including the About metric links from
    // M1.6.1, previously blind divs) passing y∈[0,70] reads as "painted over".
    // Settled at 1200 the cards sit at y≈206, far from the band.
    await page.evaluate(() => window.scrollTo({ top: 1200, behavior: "instant" }));
    await page.waitForFunction(() => Math.abs(window.scrollY - 1200) < 2, undefined, {
      timeout: 10_000,
    });

    // Before: a second hamburger at (1378,16) on desktop.
    expect(await foreignControlsInHeaderBand(page)).toEqual([]);

    // The header's own menu affordance is still the only one, and it works.
    const gameMenu = page.getByRole("button", { name: "Open Menu", exact: true });
    await expect(gameMenu).toBeVisible();
    await gameMenu.click();
    await expect(page.getByRole("dialog", { name: /Game|Lab|Panel|Menu/i }).first()).toBeVisible();
    await page.keyboard.press("Escape");
  });

  test("the position readout is the single secondary indicator and counts real sections", async ({
    page,
  }) => {
    await page.goto("/");
    await page.waitForTimeout(400);

    const counter = page.locator("[data-section-counter]");
    await expect(counter).toHaveCount(1);

    // It reported "01 / 11" on a 14-section page: `systems-in-motion` and
    // `testimonials` were missing because the id list was hard-coded inside the
    // component instead of coming from the page that renders the sections.
    //
    // Recomputed, never assumed (the third time this number moved — see the
    // ledger below). A wrong pin here is a *correct* test reporting a real
    // change, which is exactly why it is worth pinning at all.
    //
    //   14 → 13  Task 0.3  removed the fabricated testimonials section
    //   13 → 14  Task 1.2  added #career (the Career Spine), M1.2.1
    //   14 → 12  Task 1.4  folded #honors + #volunteering into the spine, M1.4.1
    //   12 → 10  Task 1.5  retired #experience + #journey, M1.5.1
    //   10 →  6  MOTION-19 the six-chapter home (about/skills/certs/github moved
    //                     to `/about` and `/data` by MOTION-18, then the career
    //                     chapter became the six-record Journey highlight)
    //
    // `main > section[id]`, not `section[id]`: M2.1.2 once pointed the hero's
    // evidence row at `#github-metrics`, a `Section` nested *inside* `#github`,
    // and the bare selector started counting an in-phase link target as a
    // navigation section. MOTION-19 removed that anchor, but the scoping stays:
    // it is the selector the page-owned `sectionIds` list enumerates, and a
    // future nested anchor must not be able to inflate the count again.
    const sectionCount = await page.locator("main > section[id]").count();
    expect(sectionCount).toBe(6);
    await expect(counter.locator("[data-section-dot]")).toHaveCount(sectionCount);
    // MOTION-12 removed the `01 / 06` numerals above the dots (decorative index
    // numbers restating the dot column). The position and total are still
    // asserted — from the component's own data attributes, not from pixels.
    await expect(counter).toHaveAttribute("data-section-total", String(sectionCount));
    await expect(counter).toHaveAttribute("data-section-current", "1");
    await expect(counter).toHaveText("");

    // Pins the decision above so it cannot be "fixed" the other way. A nested
    // section with an id is a link target, not a navigation step, and MOTION-19
    // left none on the home: the GitHub telemetry and its in-phase anchor live
    // on `/data` now. If a nested anchor ever appears, it has to be added here
    // and argued for, rather than silently inflating the count.
    expect(
      await page
        .locator("section[id]:not(main > section[id])")
        .evaluateAll((els) => els.map((e) => e.id)),
    ).toEqual([]);

    // Decorative: it duplicates section landmarks, and the old 11 `aria-label`s
    // on role=generic dots were prohibited by ARIA 1.2.
    await expect(counter).toHaveAttribute("aria-hidden", "true");
    expect(await counter.locator("[aria-label]").count()).toBe(0);
    await expect(counter).toHaveCSS("pointer-events", "none");
  });

  test("the readout tracks scrolling, and the header nav still drives section jumps", async ({
    page,
  }) => {
    await page.goto("/");
    const counter = page.locator("[data-section-counter]");
    const start = await counter.getAttribute("data-section-current");
    expect(start).toBe("1");
    expect(await counter.getAttribute("data-section-total")).toBe("6");

    // MOTION-18: the nav's one in-page jump is Contact (Work/About/Lab/Data are
    // pages now).
    await page.locator("nav[aria-label='Primary'] a[href='/#contact']").click();
    const top = await arriveTop(page, "#contact", { limit: 900, absolute: false });

    // #contact sits under the 65px fixed header, so its top settles just above 0
    // (or the page bottoms out first — the last chapter cannot scroll past it).
    expect(top).toBeLessThan(900);

    // contact is the 6th and last declared chapter, but it is shorter than the
    // viewport, so the page bottoms out with an earlier chapter still crossing
    // the observer line: the readout settles on one of the last three. It must
    // have left 1 and kept the total. The IntersectionObserver path can stall
    // >5s under memory pressure on this 3 GB machine (Q4.2), hence the larger
    // budget.
    await expect(counter).toHaveAttribute("data-section-current", /^(4|5|6)$/, { timeout: 15000 });
  });
});

test.describe("Navigation hierarchy — below lg", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("no overlay control collides with the header, and the burger sheet still navigates", async ({
    page,
  }) => {
    await page.goto("/");
    await page.waitForTimeout(400);

    // Before: dots at (343,24) then a hamburger at (311,24) — both on top of the
    // header theme toggle at (319,12), and a 7-item text list at (278,24) in the
    // 100–300px band. All three states are covered by scrolling past 600px.
    await page.evaluate(() => window.scrollTo({ top: 1200, behavior: "instant" }));
    await page.waitForFunction(() => Math.abs(window.scrollY - 1200) < 2);
    expect(await foreignControlsInHeaderBand(page)).toEqual([]);

    // The readout is a desktop-only affordance (hidden lg:flex), unchanged.
    await expect(page.locator("[data-section-counter]")).toBeHidden();

    // Responsive menu: open, navigate to a section, sheet closes.
    const trigger = page.getByRole("button", { name: "Menu", exact: true });
    await expect(trigger).toBeVisible();
    await trigger.click();
    const sheet = page.getByRole("dialog", { name: "Menu navigasi", exact: true });
    await expect(sheet).toBeVisible();
    await sheet.getByRole("link", { name: "Contact", exact: true }).click();
    const mobileTop = await arriveTop(page, "#contact", { limit: 812, absolute: false });
    await expect(sheet).toBeHidden();
    expect(mobileTop).toBeLessThan(812);
  });
});
