import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * A preconnect opens a socket (DNS + TCP + TLS) during first paint. It only
 * pays off for an origin the page then fetches from. Inter is self-hosted by
 * next/font, so the two Google Fonts preconnects in app/layout.tsx were pure
 * cost on every page.
 */
describe("resource hints in the root layout", () => {
  const layout = readFileSync(join(process.cwd(), "app/layout.tsx"), "utf8");

  it("fonts come from next/font, not the Google Fonts CDN", () => {
    expect(layout).toMatch(/from "next\/font\/google"/);
    expect(layout).not.toMatch(/fonts\.googleapis\.com\/css/);
  });

  it("does not preconnect to Google Fonts origins the page never requests", () => {
    const preconnects = Array.from(
      layout.matchAll(/rel="preconnect"\s+href="([^"]+)"/g),
      (m) => m[1]
    );
    expect(preconnects).not.toContain("https://fonts.googleapis.com");
    expect(preconnects).not.toContain("https://fonts.gstatic.com");
  });
});
