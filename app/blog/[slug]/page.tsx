import { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlogLayout } from "@/components/blog/blog-layout";
import { ArrowLeftIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { getPostBySlug, getRelatedPosts, blogPosts } from "@/lib/blog-data";
import { renderPostHtml } from "@/lib/blog-html";
import { SITE_URL, META_DEFAULTS } from "@/lib/blog-constants";
import { ReadingProgressBar } from "@/components/ReadingProgressBar";
import { personRef } from "@/lib/structured-data";

const getPostData = (slug: string) => {
  const post = getPostBySlug(slug);
  if (!post) return null;

  const relatedPosts = getRelatedPosts(slug, 3).map(({ slug, title }) => ({
    slug,
    title,
  }));

  return {
    ...post,
    relatedPosts,
  };
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = (await params)?.slug;
  const post = await getPostData(slug);
  // `{}` fell through to the root default title; give the 404 its own, and
  // keep the brand to one mention.
  if (!post) return { title: "Post Not Found | Shailesh Chaudhari" };

  // Short brand suffix: post titles here run 45-70 chars on their own, and
  // Google only renders ~60. "| Shailesh Chaudhari" keeps the personal-brand
  // signal without pushing the whole tag past the point of truncation.
  const title = `${post.title} | Shailesh Chaudhari`;
  // The post's own summary. A fixed byline suffix pushed every description
  // past 300 characters, so Google never showed it.
  const description = post.description;

  return {
    title,
    description,
    keywords: [
      ...post.tags,
      "Shailesh Chaudhari",
      "Shaileshbhai",
      "Full Stack Developer",
      "Software Engineer",
    ],
    authors: [{ name: "Shailesh Chaudhari", url: `${SITE_URL}/about` }],
    // A page's openGraph replaces the layout's whole object, so url/siteName/locale
    // are restated. One card per post: post.image, as twitter:image and the JSON-LD use.
    openGraph: {
      title,
      description,
      type: "article",
      url: `${SITE_URL}/blog/${slug}`,
      siteName: META_DEFAULTS.siteName,
      locale: "en_US",
      publishedTime: post.date,
      modifiedTime: post.lastModified || post.date,
      authors: [`${SITE_URL}/about`],
      tags: post.tags,
      images: [
        {
          url: post.image,
          // Only the generated card has a known size; a real cover might not.
          ...(post.image.startsWith("/api/og")
            ? { width: 1200, height: 630 }
            : {}),
          alt: post.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      creator: META_DEFAULTS.twitterHandle,
      site: META_DEFAULTS.twitterHandle,
      images: [post.image],
    },
    alternates: {
      canonical: `${SITE_URL}/blog/${slug}`,
    },
    // Archived posts stay at their URLs (200) but leave the index. This is
    // the server-rendered tag, and the post is NOT disallowed in robots.txt:
    // a crawler that may not fetch the page never reads the noindex, so
    // Disallow + noindex keeps the URL indexed forever. Paired with the
    // sitemap, which lists only publishedPosts.
    ...(post.archived ? { robots: { index: false, follow: true } } : {}),
  };
}

interface Props {
  params: Promise<{ slug: string }>;
}

export default async function Page({ params }: Props) {
  const slug = (await params)?.slug;
  const post = await getPostData(slug);

  if (!post) {
    notFound();
  }

  // Strip HTML for word-count — Google uses wordCount + timeRequired as
  // ranking signals for in-depth articles, and AI summarizers use them to
  // decide how much of the post to quote.
  const plain = post.content
    .replaceAll(/<[^>]+>/g, " ")
    .replaceAll(/\s+/g, " ")
    .trim();
  const wordCount = plain ? plain.split(" ").length : 0;
  // ISO 8601 duration — readTime in frontmatter is "16 min read"; extract digits.
  const readMin = Number.parseInt(post.readTime?.match(/\d+/)?.[0] || "5", 10);
  const articleSection = post.tags?.[0] || "Software Engineering";

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${SITE_URL}/blog/${slug}#article`,
    mainEntityOfPage: { "@type": "WebPage", "@id": `${SITE_URL}/blog/${slug}` },
    headline: post.title,
    description: post.description,
    author: personRef,
    datePublished: post.date,
    dateModified: post.lastModified || post.date,
    image: `${SITE_URL}${post.image}`,
    keywords: [...post.tags, "Shailesh Chaudhari", "Full Stack Development"],
    publisher: personRef,
    inLanguage: "en-US",
    wordCount,
    timeRequired: `PT${readMin}M`,
    articleSection,
    url: `${SITE_URL}/blog/${slug}`,
    isAccessibleForFree: true,
  };

  // BreadcrumbList — Google uses this for the search result breadcrumb trail.
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      {
        "@type": "ListItem",
        position: 2,
        name: "Blog",
        item: `${SITE_URL}/blogs`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: post.title,
        item: `${SITE_URL}/blog/${slug}`,
      },
    ],
  };

  return (
    <>
      <ReadingProgressBar />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />

      <div className="min-h-screen">
        <div className="container mx-auto px-4 py-8">
          <Link href="/blogs" className="mb-8 inline-block">
            <Button variant="ghost" className="group">
              <ArrowLeftIcon className="mr-2 h-4 w-4 transition-transform group-hover:-translate-x-1" />
              Back to Blogs
            </Button>
          </Link>
          {post.archived && (
            <p
              role="note"
              className="mt-2 max-w-3xl rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm text-muted-foreground"
            >
              <strong className="font-semibold text-foreground">
                From the archive ({post.date.slice(0, 4)}).
              </strong>{" "}
              An early post, kept online for the record. It is not listed on the
              blog index; the current writing is{" "}
              <Link href="/blogs" className="underline underline-offset-4">
                here
              </Link>
              .
            </p>
          )}
        </div>

        {/* BlogLayout is a client component: every prop is serialised into
            the page's RSC payload. Passing `post` whole shipped the raw body
            a second time, unescaped, and its code-sample paths were crawled
            as 404s. Give it only the fields it renders. */}
        <BlogLayout
          post={{
            title: post.title,
            description: post.description,
            date: post.date,
            readTime: post.readTime,
            tags: post.tags,
            author: post.author,
            relatedPosts: post.relatedPosts,
          }}
        >
          <div
            className="prose prose-lg max-w-none dark:prose-invert"
            dangerouslySetInnerHTML={{
              __html: renderPostHtml(post.content),
            }}
          />
        </BlogLayout>
      </div>
    </>
  );
}

export function generateStaticParams() {
  return blogPosts.map((post) => ({
    slug: post.slug,
  }));
}
