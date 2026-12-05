/**
 * @jest-environment node
 */
// Every published post reaches sitemap, llms files, RSS and the Blog JSON-LD,
// and nothing unpublished does. Derived from publishedPosts, never restated.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

import sitemap from "@/app/sitemap";
import { GET as feed } from "@/app/feed.xml/route";
import { blogListSchema } from "@/app/blogs/schema";
import { generateMetadata } from "@/app/blog/[slug]/page";
import { blogPosts, publishedPosts, BLOG_SLUGS } from "@/lib/blog-data";
import { SITE_URL } from "@/lib/blog-constants";

const read = (file: string) =>
  readFileSync(join(process.cwd(), "public", file), "utf8");
const LLMS = read("llms.txt");
const LLMS_FULL = read("llms-full.txt");
const url = (slug: string) => `${SITE_URL}/blog/${slug}`;

const unpublished = readdirSync(join(process.cwd(), "content", "blog"))
  .map((f) => f.replace(/\.mdx$/, ""))
  .filter((slug) => !publishedPosts.some((p) => p.slug === slug));

const postUrlsIn = (text: string) =>
  new Set(
    Array.from(
      text.matchAll(
        /https:\/\/shaileshchaudhari\.vercel\.app\/blog\/([a-z0-9-]+)/g
      ),
      (m) => m[1]
    )
  );

describe("published posts reach every surface", () => {
  it("has published and unpublished posts to check", () => {
    expect(publishedPosts.length).toBeGreaterThanOrEqual(16);
    expect(unpublished.length).toBeGreaterThan(0);
    expect(blogPosts.length).toBe(BLOG_SLUGS.length);
  });

  it("the sitemap lists exactly the published posts", async () => {
    const listed = (await sitemap())
      .map((e) => e.url)
      .filter((u) => u.startsWith(`${SITE_URL}/blog/`));
    expect(listed.sort()).toEqual(
      publishedPosts.map((p) => url(p.slug)).sort()
    );
  });

  it("llms.txt lists exactly the published posts, each by its own title", () => {
    expect(Array.from(postUrlsIn(LLMS)).sort()).toEqual(
      publishedPosts.map((p) => p.slug).sort()
    );
    for (const p of publishedPosts) {
      expect(LLMS).toContain(
        `- [${p.title}](${url(p.slug)}): ${p.description}`
      );
    }
  });

  it("llms-full.txt lists exactly the published posts", () => {
    expect(Array.from(postUrlsIn(LLMS_FULL)).sort()).toEqual(
      publishedPosts.map((p) => p.slug).sort()
    );
  });

  it("the RSS feed carries each published post and no other", async () => {
    const xml = await (await feed()).text();
    const links = Array.from(
      xml.matchAll(/<link>([^<]+)<\/link>/g),
      (m) => m[1]
    ).filter((u) => u.includes("/blog/"));
    expect(links.sort()).toEqual(publishedPosts.map((p) => url(p.slug)).sort());
    // RSS 2.0 <author> must be an email address; the name goes in dc:creator.
    expect(xml).not.toMatch(/<author>(?![^<]*@)/);
    expect(xml).toContain('xmlns:dc="http://purl.org/dc/elements/1.1/"');
  });

  it("the /blogs Blog JSON-LD names every post the page lists", () => {
    expect(blogListSchema.blogPost.map((p) => p.url)).toEqual(
      publishedPosts.map((p) => url(p.slug))
    );
  });

  it("no surface cites an unpublished post", async () => {
    const sitemapText = (await sitemap()).map((e) => e.url).join("\n");
    const cited = [LLMS, LLMS_FULL, sitemapText].flatMap((t) =>
      Array.from(postUrlsIn(t))
    );
    expect(cited.filter((slug) => unpublished.includes(slug))).toEqual([]);
  });
});

describe("each post's social card metadata is complete and agrees", () => {
  it.each(blogPosts.map((p) => [p.slug, p] as const))("%s", async (slug, p) => {
    const m = await generateMetadata({ params: Promise.resolve({ slug }) });
    const og = m.openGraph as {
      url?: string;
      siteName?: string;
      images?: { url: string }[];
    };
    const tw = m.twitter as { images?: string[] };
    expect(og.url).toBe(m.alternates?.canonical);
    expect(og.siteName).toBe("Shailesh Chaudhari");
    expect(og.images?.[0].url).toBe(p.image);
    expect(tw.images).toEqual([p.image]);
  });
});
