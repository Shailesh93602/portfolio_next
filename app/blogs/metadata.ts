import type { Metadata } from "next";
import {
  BLOG_DESCRIPTION,
  SITE_URL,
  META_DEFAULTS,
} from "@/lib/blog-constants";
import { PROFILE_META } from "@/lib/profile";

// True 1200×630 social card (the shailesh.webp portrait pillar-boxes).
const ogImageUrl = `${SITE_URL}/api/og?title=${encodeURIComponent(
  "Blog — Shailesh Chaudhari"
)}&type=page&description=${encodeURIComponent(
  "Real bugs from his own projects, and the fixes"
)}`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Blog — Shailesh Chaudhari",
  // A fifth hand-typed copy of the years figure, and the one that had drifted
  // furthest: "2+" against 2.5 everywhere else. Rendered from PROFILE now.
  description: `Technical writing from ${PROFILE_META.yearsFloor} of shipping production software: webhook idempotency, concurrency, RAG guardrails and tests that prove real outcomes.`,
  alternates: {
    canonical: `${SITE_URL}/blogs`,
  },
  applicationName: META_DEFAULTS.siteName,
  authors: [
    {
      name: "Shailesh Chaudhari",
      url: `${SITE_URL}/about`,
    },
  ],
  generator: "Next.js",
  keywords: [
    "Shailesh Chaudhari Blog",
    "Software Engineering Blog",
    "Backend Engineering",
    "Idempotency",
    "Concurrency",
    "PostgreSQL",
    "Node.js",
    "TypeScript",
    "Testing",
  ],
  referrer: "origin-when-cross-origin",
  creator: "Shailesh Chaudhari",
  publisher: "Shailesh Chaudhari",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    url: `${SITE_URL}/blogs`,
    title: "Blog — Shailesh Chaudhari",
    description: BLOG_DESCRIPTION,
    siteName: META_DEFAULTS.siteName,
    images: [
      {
        url: ogImageUrl,
        width: 1200,
        height: 630,
        alt: "Shailesh Chaudhari Blog",
      },
    ],
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "Blog — Shailesh Chaudhari",
    description: BLOG_DESCRIPTION,
    images: [ogImageUrl],
    site: META_DEFAULTS.twitterHandle,
    creator: META_DEFAULTS.twitterHandle,
  },
  category: "Technology",
  classification: "Software Engineering Blog",
};
