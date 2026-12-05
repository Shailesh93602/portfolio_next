import { test, expect, Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { PROJECT_ROUTES, STATIC_ROUTES } from "./routes";

/**
 * WCAG 2.1 AA accessibility gate.
 *
 * Runs @axe-core/playwright against every public route × light + dark
 * themes. Any new WCAG 2.0/2.1 A or AA violation on any page/theme
 * fails the build.
 *
 * Equivalent to the EduScale `accessibility.spec.ts` — mirrored here so
 * the public-facing portfolio carries the same bar.
 *
 * Why block on this:
 *   - Stripe, Vercel, Supabase all hire for a11y awareness
 *   - A "failing WCAG AA on hire me page" finding in a recruiter's
 *     Lighthouse run is an instant disqualifier
 *   - Catches regressions like "swapped a `<div>` for a click target"
 *     before they ship.
 */

// Derived from the app's own data (see e2e/routes.ts) rather than hand-listed:
// the previous list covered 5 of the 13 project pages, so a contrast or
// landmark regression on any of the other 8 shipped unchecked. Blog posts all
// share one template, so three representatives cover the prose body, code
// blocks and the author/share box.
const ROUTES = [
  ...STATIC_ROUTES,
  ...PROJECT_ROUTES,
  "/blog/building-inventory-engine-never-oversells-concurrency",
  "/blog/solving-700-dsa-problems",
  "/blog/introduction-to-nestjs-for-backend-development",
];

const THEMES: Array<"light" | "dark"> = ["light", "dark"];

// 2.2 adds target-size (2.5.8) for axe; 2.4.11 is checked in "keyboard" below.
const WCAG_TAGS = [
  "wcag2a",
  "wcag2aa",
  "wcag21a",
  "wcag21aa",
  "wcag22a",
  "wcag22aa",
];

async function setTheme(page: Page, theme: "light" | "dark") {
  await page.evaluate((t) => {
    localStorage.setItem("theme", t);
  }, theme);
  await page.reload({ waitUntil: "networkidle" });
  // Give next-themes a moment to apply the class before axe scans
  await page.waitForTimeout(200);
  await settleAnimations(page);
}

/**
 * Force every framer-motion fade/slide-in to its final resting state before
 * axe scans. Without this, axe occasionally samples a card mid-fade: the
 * partially-transparent element blends with the white page so a `text-white`
 * badge on `--primary-solid` reads as a lighter purple (#ad77f7 ≈ 3.1:1)
 * and trips a *flaky* serious color-contrast failure — even though the badge
 * clears AA (≥4.5:1) once opacity hits 1. Settling first removes the flake
 * without masking any genuine at-rest contrast regression.
 */
async function settleAnimations(page: Page) {
  await page.addStyleTag({
    content: `
      *, *::before, *::after {
        animation-duration: 0.001ms !important;
        animation-delay: 0.001ms !important;
        transition-duration: 0.001ms !important;
        transition-delay: 0.001ms !important;
      }
    `,
  });
  await page.evaluate(() => {
    document.querySelectorAll<HTMLElement>("[style]").forEach((el) => {
      if (el.style.opacity && Number(el.style.opacity) < 1)
        el.style.opacity = "1";
      if (el.style.transform && el.style.transform !== "none")
        el.style.transform = "none";
    });
  });
  await page.waitForTimeout(150);
}

test.describe("WCAG 2.2 AA — axe-core scan across public routes", () => {
  for (const route of ROUTES) {
    for (const theme of THEMES) {
      test(`${route} — ${theme} theme has no axe violations`, async ({
        page,
      }) => {
        await page.goto(route, { waitUntil: "networkidle" });
        await setTheme(page, theme);

        const results = await new AxeBuilder({ page })
          .withTags(WCAG_TAGS)
          // color-contrast is now ENFORCED (POR-1): the purple brand was
          // decoupled into `--primary` (tuned for text/accents on the page
          // background) and `--primary-solid` (dark enough for white text on
          // buttons/badges) so both directions clear AA. Re-add a rule here
          // only with a written justification.
          .analyze();

        // Group violations by impact for friendlier CI output
        const serious = results.violations.filter(
          (v) => v.impact === "critical" || v.impact === "serious"
        );
        const moderate = results.violations.filter(
          (v) => v.impact === "moderate"
        );

        expect
          .soft(
            serious.map((v) => ({
              id: v.id,
              impact: v.impact,
              help: v.help,
              nodes: v.nodes.length,
            })),
            `serious/critical violations on ${route} (${theme})`
          )
          .toEqual([]);

        expect
          .soft(
            moderate.map((v) => ({
              id: v.id,
              impact: v.impact,
              help: v.help,
              nodes: v.nodes.length,
            })),
            `moderate violations on ${route} (${theme})`
          )
          .toEqual([]);

        // Hard fail only on critical/serious — moderate are surfaced
        // as soft failures (visible in report, don't block merge yet)
        expect(serious.length).toBe(0);
      });
    }
  }
});

// "covered": every sample point hits the fixed navbar or nothing (sr-only).
async function focusedVisibility(page: Page) {
  return page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body) return null;
    const nav = Array.from(document.querySelectorAll("nav")).find(
      (n) => getComputedStyle(n).position === "fixed"
    );
    const label = (el.textContent || el.getAttribute("aria-label") || "")
      .trim()
      .slice(0, 50);
    if (nav?.contains(el)) return { label, covered: false };
    const r = el.getBoundingClientRect();
    const xs = [r.left + 2, r.left + r.width / 2, r.right - 2];
    const ys = [r.top + 2, r.top + r.height / 2, r.bottom - 2];
    let seen = 0;
    for (const x of xs)
      for (const y of ys) {
        if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue;
        const hit = document.elementFromPoint(x, y);
        if (hit && !nav?.contains(hit)) seen++;
      }
    return { label, covered: seen === 0 };
  });
}

test.describe("keyboard — focus is never hidden (WCAG 2.4.7 / 2.4.11)", () => {
  // Shift+Tab scrolls the target to the top edge, under the 64px fixed navbar
  // unless <html> has scroll-padding-top.
  for (const route of ["/about", "/contact", "/engineering"]) {
    test(`${route}: reverse tabbing never parks focus under the navbar`, async ({
      page,
    }) => {
      await page.goto(route, { waitUntil: "networkidle" });
      await settleAnimations(page);
      await page.evaluate(() => {
        const all = Array.from(
          document.querySelectorAll<HTMLElement>("main a[href], main button")
        );
        all[all.length - 1]?.focus();
      });
      const hidden: string[] = [];
      for (let i = 0; i < 40; i++) {
        await page.keyboard.press("Shift+Tab");
        const v = await focusedVisibility(page);
        if (!v) break;
        if (v.covered) hidden.push(v.label);
      }
      expect(hidden).toEqual([]);
    });
  }

  // /blogs' sr-only crawler index used to take six invisible Tab stops.
  test("/blogs: forward tabbing never lands on an invisible link", async ({
    page,
  }) => {
    await page.goto("/blogs", { waitUntil: "networkidle" });
    await settleAnimations(page);
    const hidden: string[] = [];
    for (let i = 0; i < 30; i++) {
      await page.keyboard.press("Tab");
      const v = await focusedVisibility(page);
      if (v?.covered) hidden.push(v.label);
    }
    expect(hidden).toEqual([]);
  });
});

test.describe("contact form — error state", () => {
  // Validation messages only exist after a failed submit, so the route scan
  // above never saw them. text-red-500 on white is 3.76:1 (AA needs 4.5:1).
  for (const theme of THEMES) {
    test(`errors meet contrast and are tied to their fields (${theme})`, async ({
      page,
    }) => {
      await page.goto("/contact", { waitUntil: "networkidle" });
      await setTheme(page, theme);
      await page.getByRole("button", { name: "Send Message" }).click();
      const name = page.locator("#fullName");
      await expect(name).toHaveAttribute("aria-invalid", "true");
      await expect(name).toHaveAttribute("aria-required", "true");
      await expect(name).toHaveAttribute("aria-describedby", "fullName-error");
      await expect(page.locator("#fullName-error")).toBeVisible();

      const results = await new AxeBuilder({ page })
        .include("form")
        .withTags(WCAG_TAGS)
        .analyze();
      expect(
        results.violations.map((v) => `${v.id}: ${v.nodes.length}`)
      ).toEqual([]);
    });
  }
});
