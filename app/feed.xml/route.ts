import { NextResponse } from "next/server";
import { publishedPosts } from "@/lib/blog-data";
import { BLOG_DESCRIPTION, SITE_URL } from "@/lib/blog-constants";

const BASE_URL = SITE_URL;
const AUTHOR = "Shailesh Chaudhari";

function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  const sorted = [...publishedPosts].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  // RSS 2.0's <author> must be an email address; a bare name made every item
  // invalid for validators. The author's name goes in dc:creator instead.
  const items = sorted
    .map((post) => {
      const pubDate = new Date(post.date).toUTCString();
      const link = `${BASE_URL}/blog/${post.slug}`;
      return `
    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      <description>${escapeXml(post.description)}</description>
      <pubDate>${pubDate}</pubDate>
      <dc:creator>${escapeXml(AUTHOR)}</dc:creator>
      ${post.tags.map((t) => `<category>${escapeXml(t)}</category>`).join("\n      ")}
    </item>`;
    })
    .join("");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>${escapeXml(AUTHOR)} — Blog</title>
    <link>${BASE_URL}/blogs</link>
    <description>${escapeXml(BLOG_DESCRIPTION)}</description>
    <language>en-us</language>
    <managingEditor>${escapeXml("shailesh93602@gmail.com")} (${escapeXml(AUTHOR)})</managingEditor>
    <atom:link href="${BASE_URL}/feed.xml" rel="self" type="application/rss+xml"/>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    ${items}
  </channel>
</rss>`;

  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
