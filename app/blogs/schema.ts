import { SITE_URL, BLOG_AUTHOR, BLOG_DESCRIPTION } from "@/lib/blog-constants";
import { publishedPosts } from "@/lib/blog-data";
import { personRef } from "@/lib/structured-data";

/** Blog JSON-LD for /blogs, in its own module because a page file may not export it. */
export const blogListSchema = {
  "@context": "https://schema.org",
  "@type": "Blog",
  "@id": `${SITE_URL}/blogs`,
  url: `${SITE_URL}/blogs`,
  name: `${BLOG_AUTHOR.name}'s Blog`,
  description: BLOG_DESCRIPTION,
  author: personRef,
  breadcrumb: {
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      {
        "@type": "ListItem",
        position: 2,
        name: "Blog",
        item: `${SITE_URL}/blogs`,
      },
    ],
  },
  // Every post the page lists (its sr-only index renders all), not the first ten.
  blogPost: publishedPosts.map((p) => ({
    "@type": "BlogPosting",
    headline: p.title,
    description: p.description,
    url: `${SITE_URL}/blog/${p.slug}`,
    datePublished: p.date,
    author: personRef,
    keywords: p.tags.join(", "),
  })),
};
