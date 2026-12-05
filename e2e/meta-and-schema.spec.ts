import { test, expect, APIRequestContext } from "@playwright/test";
import {
  ALL_ROUTES,
  ARCHIVED_BLOG_ROUTES,
  BLOG_ROUTES,
  INDEXABLE_ROUTES,
  PROJECT_ROUTES,
  STATIC_ROUTES,
} from "./routes";

/**
 * Per-route SEO contract.
 *
 * `seo.spec.ts` checks the hand-picked schema blocks; this one is the breadth
 * pass — every route the app can serve must carry a unique title, a
 * description, a self-referencing canonical, an og:type, and JSON-LD that
 * actually parses. A duplicate title across 20 blog posts, or a canonical
 * pointing at the wrong page, quietly costs search visibility.
 */

const SITE_HOST = "shaileshchaudhari.vercel.app";

async function head(request: APIRequestContext, route: string) {
  const res = await request.get(route);
  expect(res.status(), `${route} returned ${res.status()}`).toBe(200);
  const html = await res.text();
  const meta = (prop: string) =>
    html.match(
      new RegExp(
        `<meta[^>]+(?:property|name)="${prop}"[^>]*content="([^"]*)"`,
        "i"
      )
    )?.[1] ??
    html.match(
      new RegExp(
        `<meta[^>]+content="([^"]*)"[^>]*(?:property|name)="${prop}"`,
        "i"
      )
    )?.[1] ??
    null;
  // <title> in the served HTML is entity-escaped ("&quot;", "&#x27;"), which
  // inflates a length check by 5 chars per apostrophe. Measure what a human
  // (and Google) actually sees.
  const decode = (v: string | null) =>
    v === null
      ? null
      : v
          .replace(/&quot;/g, '"')
          .replace(/&#x27;|&apos;|&#39;/g, "'")
          .replace(/&lt;/g, "<")
          .replace(/&gt;/g, ">")
          .replace(/&#x2F;/g, "/")
          .replace(/&amp;/g, "&");
  return {
    html,
    title: decode(html.match(/<title>([^<]*)<\/title>/i)?.[1] ?? null),
    description: meta("description"),
    ogTitle: meta("og:title"),
    ogType: meta("og:type"),
    ogUrl: meta("og:url"),
    canonical:
      html.match(/<link[^>]+rel="canonical"[^>]*href="([^"]+)"/i)?.[1] ??
      html.match(/<link[^>]+href="([^"]+)"[^>]*rel="canonical"/i)?.[1] ??
      null,
  };
}

test.describe("Every route carries a complete head", () => {
  for (const route of ALL_ROUTES) {
    test(`${route} — title, description, canonical, og`, async ({
      request,
    }) => {
      const m = await head(request, route);

      expect(m.title, `${route} has no <title>`).toBeTruthy();
      expect(m.title!.length, `${route} title too short`).toBeGreaterThan(10);

      // The defect this catches: the root layout used to declare a
      // `%s | <siteName>` title template while every page (and both dynamic
      // routes) already branded itself, so the brand landed twice — e.g.
      // "…Algorithm Mastery | Shailesh Chaudhari's Blog | Shailesh Chaudhari's
      // Blog". Any repeat of the owner's name in one <title> is that bug back.
      const nameHits = (m.title!.match(/Shailesh/g) ?? []).length;
      expect(
        nameHits,
        `${route} repeats the brand in its <title>: ${m.title}`
      ).toBeLessThanOrEqual(1);

      // Google renders ~60 chars. Post titles are long-form by nature, so they
      // get a looser cap than the hand-written page titles.
      const cap = route.startsWith("/blog/") ? 95 : 70;
      expect(
        m.title!.length,
        `${route} title too long for SERP (${m.title!.length} > ${cap}): ${m.title}`
      ).toBeLessThanOrEqual(cap);

      expect(m.description, `${route} has no meta description`).toBeTruthy();
      expect(
        m.description!.length,
        `${route} description too short`
      ).toBeGreaterThan(50);

      expect(m.canonical, `${route} has no canonical`).toBeTruthy();
      expect(m.canonical!, `${route} canonical host`).toContain(SITE_HOST);

      expect(m.ogTitle, `${route} has no og:title`).toBeTruthy();
      expect(m.ogType, `${route} has no og:type`).toBeTruthy();
      // A page-level openGraph replaces the layout's; posts lost og:url that way.
      expect(m.ogUrl, `${route} og:url differs from canonical`).toBe(
        m.canonical
      );
      // Bing reads "nocache" as noarchive; nothing here wants that.
      expect(m.html, `${route} robots meta says nocache`).not.toMatch(
        /<meta name="robots" content="[^"]*nocache/
      );
    });
  }
});

test.describe("404 pages name the brand once", () => {
  // head() requires a 200, and routes.ts lists only pages that exist, so the
  // brand-once check above never saw a 404. The root default title used to
  // read "Shailesh Chaudhari | Shailesh Chaudhari's Blog".
  for (const route of ["/blog/does-not-exist", "/no-such-page"]) {
    test(`${route} title`, async ({ request }) => {
      const res = await request.get(route);
      expect(res.status()).toBe(404);
      const title = (await res.text()).match(/<title>([^<]*)<\/title>/)?.[1];
      expect(title, `${route} has no <title>`).toBeTruthy();
      expect((title!.match(/Shailesh/g) ?? []).length).toBe(1);
    });
  }
});

test.describe("Canonicals are self-referencing and unique", () => {
  test("no two routes share a canonical or a title", async ({ request }) => {
    // Walks every route serially; the 30s default is not enough under load.
    test.setTimeout(180_000);
    const seenCanonical = new Map<string, string>();
    const seenTitle = new Map<string, string>();
    const canonicalMismatch: string[] = [];
    const duplicateCanonical: string[] = [];
    const duplicateTitle: string[] = [];

    for (const route of ALL_ROUTES) {
      const m = await head(request, route);
      const path = new URL(m.canonical!).pathname.replace(/\/$/, "") || "/";
      const expected = route.replace(/\/$/, "") || "/";
      if (path !== expected) {
        canonicalMismatch.push(`${route} → canonical ${path}`);
      }
      const prevC = seenCanonical.get(m.canonical!);
      if (prevC)
        duplicateCanonical.push(`${route} shares canonical with ${prevC}`);
      else seenCanonical.set(m.canonical!, route);

      const prevT = seenTitle.get(m.title!);
      if (prevT) duplicateTitle.push(`${route} shares <title> with ${prevT}`);
      else seenTitle.set(m.title!, route);
    }

    expect(
      canonicalMismatch,
      "canonical does not point at its own URL"
    ).toEqual([]);
    expect(duplicateCanonical, "duplicate canonicals").toEqual([]);
    expect(duplicateTitle, "duplicate <title> tags").toEqual([]);
  });
});

test.describe("JSON-LD parses everywhere", () => {
  for (const route of [...STATIC_ROUTES, ...PROJECT_ROUTES, BLOG_ROUTES[0]]) {
    test(`${route} — every ld+json block is valid JSON`, async ({ page }) => {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      const bad = await page.evaluate(() =>
        Array.from(
          document.querySelectorAll('script[type="application/ld+json"]')
        )
          .map((s, i) => {
            try {
              const parsed = JSON.parse(s.textContent ?? "");
              return parsed && typeof parsed === "object" ? null : `block ${i}`;
            } catch (e) {
              return `block ${i}: ${(e as Error).message}`;
            }
          })
          .filter(Boolean)
      );
      expect(bad, `invalid JSON-LD on ${route}`).toEqual([]);
    });
  }

  test("project detail pages describe themselves as a SoftwareApplication", async ({
    page,
  }) => {
    const missing: string[] = [];
    for (const route of PROJECT_ROUTES) {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      const types = await page.evaluate(() =>
        Array.from(
          document.querySelectorAll('script[type="application/ld+json"]')
        ).flatMap((s) => {
          try {
            const parsed = JSON.parse(s.textContent ?? "{}");
            const nodes = parsed["@graph"] ?? [parsed];
            return nodes.map((n: { "@type"?: string }) => n["@type"] ?? "");
          } catch {
            return [];
          }
        })
      );
      if (
        !types.some((t) => /SoftwareApplication|CreativeWork|WebPage/.test(t))
      )
        missing.push(`${route} (types: ${types.join(",") || "none"})`);
    }
    expect(missing, "project pages without descriptive JSON-LD").toEqual([]);
  });
});

test.describe("Sitemap and robots agree with what is actually servable", () => {
  test("every sitemap URL resolves to a 200 on this build", async ({
    request,
  }) => {
    // Walks every route serially; the 30s default is not enough under load.
    test.setTimeout(120_000);
    const res = await request.get("/sitemap.xml");
    expect(res.status()).toBe(200);
    const xml = await res.text();
    const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) =>
      new URL(m[1]).pathname.replace(/\/$/, "")
    );
    expect(paths.length, "sitemap is empty").toBeGreaterThan(10);

    const broken: string[] = [];
    for (const p of paths) {
      const r = await request.get(p === "" ? "/" : p, { maxRedirects: 0 });
      if (r.status() !== 200) broken.push(`${r.status()} ${p || "/"}`);
    }
    expect(broken, "sitemap entries that do not return 200").toEqual([]);
  });

  test("every indexable route is in the sitemap, and no archived post is", async ({
    request,
  }) => {
    const xml = await (await request.get("/sitemap.xml")).text();
    const paths = new Set(
      [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
        (m) => new URL(m[1]).pathname.replace(/\/$/, "") || "/"
      )
    );
    const missing = INDEXABLE_ROUTES.filter((r) => !paths.has(r));
    expect(missing, "routes missing from the sitemap").toEqual([]);
    const leaked = ARCHIVED_BLOG_ROUTES.filter((r) => paths.has(r));
    expect(leaked, "archived posts advertised in the sitemap").toEqual([]);
  });

  test("archived posts are served, noindexed, and crawlable", async ({
    request,
  }) => {
    // The 2024 batch kept ranking for his name because it sat in the sitemap
    // with no robots directive. The fix has three parts and each is asserted:
    // the URL still answers (inbound links keep working), the served HTML
    // carries the noindex — server-rendered, not injected on the client —
    // and robots.txt does NOT disallow it, or the tag would never be read.
    expect(ARCHIVED_BLOG_ROUTES.length).toBeGreaterThan(0);
    const robots = await (await request.get("/robots.txt")).text();
    const disallows = [...robots.matchAll(/Disallow:\s*(\S*)/gi)].map(
      (m) => m[1]
    );
    for (const route of ARCHIVED_BLOG_ROUTES) {
      const res = await request.get(route, { maxRedirects: 0 });
      expect(res.status(), `${route} status`).toBe(200);
      const html = await res.text();
      expect(html, `${route} lacks a server-rendered noindex`).toMatch(
        /<meta[^>]+name="robots"[^>]+content="noindex,\s*follow"/i
      );
      expect(
        disallows.some((d) => d && route.startsWith(d)),
        `${route} is disallowed in robots.txt, which cancels its noindex`
      ).toBe(false);
    }
  });

  test("published posts carry no noindex", async ({ request }) => {
    // The complement: the directive must not leak onto the posts the site
    // wants indexed. Checks the newest three rather than all of them — one
    // wrong conditional would hit every post, so three is enough to catch it.
    const sample = INDEXABLE_ROUTES.filter((r) => r.startsWith("/blog/")).slice(
      0,
      3
    );
    expect(sample.length).toBe(3);
    for (const route of sample) {
      const html = await (await request.get(route)).text();
      expect(html, `${route} is noindexed`).not.toMatch(
        /<meta[^>]+name="robots"[^>]+content="[^"]*noindex/i
      );
    }
  });

  test("robots.txt allows crawling and points at the sitemap", async ({
    request,
  }) => {
    const res = await request.get("/robots.txt");
    expect(res.status()).toBe(200);
    const txt = await res.text();
    expect(txt).toMatch(/User-Agent:\s*\*/i);
    expect(txt).toMatch(/Allow:\s*\//i);
    expect(txt).toContain(`https://${SITE_HOST}/sitemap.xml`);
    // Nothing indexable should be disallowed on a portfolio. `/api/` is the
    // one deliberate exception — JSON/POST endpoints with nothing to index —
    // and app/robots.ts pairs it with an explicit `Allow: /api/og` so the
    // sitemap's OG images stay fetchable (asserted in __tests__/robots.test.ts).
    const disallows = [...txt.matchAll(/Disallow:\s*(\S*)/gi)].map((m) => m[1]);
    expect(
      disallows.filter((d) => d && d !== "" && d !== "/api/"),
      "robots.txt disallows an indexable path"
    ).toEqual([]);
    expect(txt).toMatch(/Allow:\s*\/api\/og/i);
  });

  test("redirect targets are not advertised in the sitemap", async ({
    request,
  }) => {
    const xml = await (await request.get("/sitemap.xml")).text();
    for (const legacy of ["/hire", "/hire-me", "/blog"]) {
      expect(
        xml.includes(`>https://${SITE_HOST}${legacy}<`),
        `${legacy} (a redirect) is listed in the sitemap`
      ).toBe(false);
    }
  });
});

/**
 * The name query, on the built site.
 *
 * __tests__/seo-identity.test.ts holds the source objects; this holds what
 * `next start` actually serves, because a unit test of an object proves
 * nothing about whether the layout still renders it.
 */
test.describe("A search for the owner's name finds a page about him", () => {
  const NAME = "Shailesh Chaudhari";
  const VARIANTS = ["Shailesh Chaudhary", "Shaileshbhai Chaudhari"];
  const ldBlocks = (html: string) =>
    [
      ...html.matchAll(
        /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g
      ),
    ].map((m) => JSON.parse(m[1]));

  test("home: title, H1, canonical and Person entity carry the name", async ({
    request,
  }) => {
    const m = await head(request, "/");
    expect(m.title).toContain(NAME);
    expect(m.description!.startsWith(NAME)).toBe(true);
    expect(m.canonical).toBe(`https://${SITE_HOST}`);
    const h1 = m.html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? "";
    expect(h1.replace(/<[^>]+>/g, "")).toContain(NAME);

    const person = ldBlocks(m.html).find((b) => b["@type"] === "Person");
    expect(person?.name).toBe(NAME);
    // Scripts stripped: the JSON-LD itself contains every variant, so
    // searching the raw HTML would pass on the claim it is meant to check.
    const visible = m.html.replace(/<script[\s\S]*?<\/script>/g, "");
    for (const v of VARIANTS) {
      expect(person.alternateName).toContain(v);
      // Structured data must match the rendered page: each spelling the
      // markup claims is also visible text (the "Who is" FAQ answer).
      expect(visible, `"${v}" is in the markup but not on the page`).toContain(
        v
      );
    }
    expect(person.seeks, "Person.seeks announces a job search").toBeUndefined();

    const site = ldBlocks(m.html).find((b) => b["@type"] === "WebSite");
    expect(site?.name).toBe(NAME);
  });

  test("about: H1 names him and ProfilePage.mainEntity has a name", async ({
    request,
  }) => {
    const m = await head(request, "/about");
    const h1 = m.html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? "";
    expect(h1.replace(/<[^>]+>/g, "")).toContain(NAME);
    const profile = ldBlocks(m.html).find((b) => b["@type"] === "ProfilePage");
    expect(profile?.mainEntity?.name).toBe(NAME);
  });
});

// Google's documented structured-data requirements, on the built pages:
// BreadcrumbList needs at least two ListItems; Article author should carry
// name and url; ProfilePage recommends dateModified. Found missing by the
// 2026-10-19 crawl of the live site.
test.describe("Structured data meets Google's documented requirements", () => {
  type Node = Record<string, unknown>;
  const nodesOf = (html: string): Node[] =>
    [
      ...html.matchAll(
        /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g
      ),
    ].flatMap((m) => {
      const parsed = JSON.parse(m[1]);
      return parsed["@graph"] ?? [parsed];
    });
  const breadcrumbsOf = (nodes: Node[]): Node[] =>
    nodes.flatMap((n) => [
      ...(n["@type"] === "BreadcrumbList" ? [n] : []),
      ...(n.breadcrumb ? [n.breadcrumb as Node] : []),
    ]);

  test("every BreadcrumbList has at least two items", async ({ request }) => {
    const short: string[] = [];
    for (const route of [...STATIC_ROUTES, ...PROJECT_ROUTES, ...BLOG_ROUTES]) {
      const { html } = await head(request, route);
      for (const b of breadcrumbsOf(nodesOf(html)))
        if ((b.itemListElement as unknown[]).length < 2) short.push(route);
    }
    expect(short, "single-item breadcrumbs").toEqual([]);
  });

  test("every BlogPosting names its author with a url", async ({ request }) => {
    const bad: string[] = [];
    for (const route of ["/blogs", ...BLOG_ROUTES]) {
      const { html } = await head(request, route);
      const posts = nodesOf(html).flatMap((n) =>
        n["@type"] === "BlogPosting"
          ? [n]
          : ((n.blogPost as Node[] | undefined) ?? [])
      );
      for (const p of posts) {
        const a = p.author as { name?: string; url?: string } | undefined;
        if (!a?.name || !a?.url) bad.push(`${route}: ${p.headline}`);
      }
    }
    expect(bad, "BlogPosting without author.name/url").toEqual([]);
  });

  test("/about ProfilePage carries dateModified", async ({ request }) => {
    const { html } = await head(request, "/about");
    const profile = nodesOf(html).find((n) => n["@type"] === "ProfilePage");
    expect(String(profile?.dateModified)).toMatch(/^\d{4}-\d{2}-\d{2}/);
  });

  test("/now is reachable by a crawlable link (not an orphan)", async ({
    request,
  }) => {
    const { html } = await head(request, "/");
    expect(html).toMatch(/<a[^>]+href="\/now"/);
  });
});
