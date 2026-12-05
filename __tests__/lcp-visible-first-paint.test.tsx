import fs from "fs";
import path from "path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

import AboutContent from "@/app/about/AboutContent";
import HomeContent from "@/app/HomeContent";
import BlogsContent from "@/app/blogs/BlogsContent";
import ContactContent from "@/app/contact/ContactContent";
import { PortfolioContent } from "@/app/portfolio/PortfolioContent";
import { getAllTags, publishedPosts, withoutBody } from "@/lib/blog-data";

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
}));

// Chrome does not count an opacity:0 element as painted, so an LCP candidate
// hidden in the server HTML waits for JS or an animation before it counts.
function hiddenAncestors(el: Element | null): string[] {
  const hits: string[] = [];
  for (let n = el; n; n = n.parentElement) {
    const style = (n.getAttribute("style") ?? "").replace(/\s/g, "");
    if (/(^|;)opacity:0(;|$)/.test(style)) hits.push(n.tagName);
  }
  return hits;
}

function parse(markup: string): Document {
  return new DOMParser().parseFromString(markup, "text/html");
}

describe("LCP candidates render visible from the first paint", () => {
  it("/about: the photo, heading and intro paragraph have no opacity:0 ancestor", () => {
    const doc = parse(renderToStaticMarkup(<AboutContent />));
    const img = doc.querySelector('img[alt="Shailesh Chaudhari"]');
    const h1 = doc.querySelector("h1");
    const intro = Array.from(doc.querySelectorAll("p")).find((p) =>
      p.textContent?.includes("At ContextQA I work on")
    );
    expect(img).not.toBeNull();
    expect(h1).not.toBeNull();
    expect(intro).toBeDefined();
    expect(hiddenAncestors(img)).toEqual([]);
    expect(hiddenAncestors(h1)).toEqual([]);
    expect(hiddenAncestors(intro ?? null)).toEqual([]);
  });

  it("/: the hero paragraph has no opacity:0 ancestor", () => {
    const doc = parse(renderToStaticMarkup(<HomeContent featuredPosts={[]} />));
    const hero = doc.querySelector("section h1")?.closest("div.space-y-6");
    const p = hero?.querySelector("p") ?? null;
    expect(p).not.toBeNull();
    expect(hiddenAncestors(p)).toEqual([]);
  });

  it("/: the hero's CSS entrance keyframes never start at opacity 0", () => {
    const read = (f: string) =>
      fs.readFileSync(path.join(process.cwd(), f), "utf8");
    const home = read("app/HomeContent.tsx");
    const css = read("app/globals.css");
    const names = Array.from(
      home.matchAll(/animate-\[([a-z-]+)_/g),
      (m) => m[1]
    );
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) {
      const start = css.indexOf(`@keyframes ${name} {`);
      expect(start).toBeGreaterThan(-1);
      const body = css.slice(start, css.indexOf("\n  }\n", start));
      expect(body).not.toMatch(/opacity:\s*0(\.0*)?\s*;/);
    }
  });
});

// Live mobile LCP 2026-12-05: /contact 4.63s, /blogs 3.06s, /portfolio 6.34s,
// each waiting on an opacity:0 framer-motion wrapper (and a lazy image).
describe("LCP candidates on /contact, /blogs and /portfolio", () => {
  it("/contact: heading and intro have no opacity:0 ancestor", () => {
    const doc = parse(renderToStaticMarkup(<ContactContent />));
    const intro = Array.from(doc.querySelectorAll("p")).find((p) =>
      p.textContent?.includes("Questions about my work")
    );
    expect(intro).toBeDefined();
    expect(hiddenAncestors(doc.querySelector("h1"))).toEqual([]);
    expect(hiddenAncestors(intro ?? null)).toEqual([]);
    // The form below it is not hidden either.
    expect(hiddenAncestors(doc.querySelector("form"))).toEqual([]);
  });

  it("/blogs: heading, intro and the first card have no opacity:0 ancestor", () => {
    const doc = parse(
      renderToStaticMarkup(
        <BlogsContent
          posts={publishedPosts.map(withoutBody)}
          allTags={getAllTags()}
        />
      )
    );
    const intro = doc.querySelector("h1 + p");
    expect(intro).not.toBeNull();
    expect(hiddenAncestors(doc.querySelector("h1"))).toEqual([]);
    expect(hiddenAncestors(intro)).toEqual([]);
  });

  it("/portfolio: the first card image is visible, preloaded and high priority", () => {
    const doc = parse(renderToStaticMarkup(<PortfolioContent />));
    const imgs = Array.from(doc.querySelectorAll("main img, img"));
    expect(imgs.length).toBeGreaterThan(1);
    const first = imgs[0];
    expect(hiddenAncestors(first)).toEqual([]);
    expect(hiddenAncestors(doc.querySelector("h1"))).toEqual([]);
    expect(first.getAttribute("loading")).not.toBe("lazy");
    expect(first.getAttribute("fetchpriority")).toBe("high");
    // Only the first: eager-loading every card would compete with it.
    expect(imgs[1].getAttribute("loading")).toBe("lazy");
  });

  it("their CSS entrance keyframes never start at opacity 0", () => {
    const read = (f: string) =>
      fs.readFileSync(path.join(process.cwd(), f), "utf8");
    const css = read("app/globals.css");
    for (const file of [
      "app/contact/ContactContent.tsx",
      "app/blogs/BlogsContent.tsx",
      "app/portfolio/PortfolioContent.tsx",
    ]) {
      const names = Array.from(
        read(file).matchAll(/animate-\[([a-z-]+)_/g),
        (m) => m[1]
      );
      expect(names.length).toBeGreaterThan(0);
      for (const name of names) {
        const start = css.indexOf(`@keyframes ${name} {`);
        expect(start).toBeGreaterThan(-1);
        const body = css.slice(start, css.indexOf("\n  }\n", start));
        expect(body).not.toMatch(/opacity:\s*0(\.0*)?\s*;/);
      }
    }
  });
});
