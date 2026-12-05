export { metadata } from "./metadata";
import BlogsContent from "./BlogsContent";
import { publishedPosts, getAllTags, withoutBody } from "@/lib/blog-data";
import { blogListSchema } from "./schema";

export default function BlogPage() {
  const allTags = getAllTags();
  // Archived posts (the 2024 batch) still render at /blog/<slug> and stay in
  // the sitemap, but they are not what the listing should lead with.
  const posts = [...publishedPosts];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(blogListSchema) }}
      />
      {/*
        SEO-only index of every post. Rendered server-side so crawlers (and
        recruiters) see every title + link even when the client-side filter
        view only paginates a subset. Visually hidden with sr-only, so its
        links are out of the tab order (WCAG 2.4.7); the cards repeat them.
      */}
      <nav aria-label="All blog posts" className="sr-only">
        <h2>All blog posts</h2>
        <ul>
          {posts.map((p) => (
            <li key={p.slug}>
              <a href={`/blog/${p.slug}`} tabIndex={-1}>
                {p.title}
              </a>
              <time dateTime={p.date}>{p.date}</time>
              <p>{p.description}</p>
            </li>
          ))}
        </ul>
      </nav>
      <BlogsContent posts={posts.map(withoutBody)} allTags={allTags} />
    </>
  );
}
