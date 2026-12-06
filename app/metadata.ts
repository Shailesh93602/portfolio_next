import { PROFILE, PROFILE_META } from "@/lib/profile";
import type { Metadata } from "next";
import { SITE_URL, META_DEFAULTS } from "@/lib/blog-constants";

// Point OG at the dynamic /api/og route which returns a true 1200×630 card.
// The old /Images/shailesh.webp is a 615×614 portrait photo — valid as an
// avatar but produced pillar-boxed previews on Twitter/LinkedIn because the
// declared meta dimensions (1200×630) didn't match the actual pixels.
export const HOME_DESCRIPTION = `${PROFILE.name.full} is a ${PROFILE.role.title.toLowerCase()} at ${PROFILE.role.company} in ${PROFILE.location.currentCity}, India, building LLM agents and Node.js backends. Projects, write-ups and résumé.`;

const ogImageUrl = `${SITE_URL}/api/og?title=${encodeURIComponent(
  "Shailesh Chaudhari"
)}&type=page&description=${encodeURIComponent(
  "Software Engineer at ContextQA · AI agents and backend systems"
)}`;

export const metadata: Metadata = {
  // PROFILE_META.titleTag composes exactly this from PROFILE, and existed
  // unused while the same string sat here as a literal. A name and a job title
  // that appear in two places drift the day one of them changes.
  title: PROFILE_META.titleTag,
  // Leads with the name and fits in ~160 chars (seo-identity.test.ts).
  description: HOME_DESCRIPTION,
  metadataBase: new URL(SITE_URL),
  alternates: {
    canonical: `${SITE_URL}/`,
  },
  openGraph: {
    title: "Shailesh Chaudhari — Software Engineer",
    description:
      "Software Engineer at ContextQA: AI agents and backend systems. Built and owns a multi-tenant integrations service; runs KhataGO, a live WhatsApp AI bookkeeping agent.",
    url: SITE_URL,
    siteName: META_DEFAULTS.siteName,
    images: [
      {
        url: ogImageUrl,
        width: 1200,
        height: 630,
        alt: "Shailesh Chaudhari — Software Engineer at ContextQA",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Shailesh Chaudhari — Software Engineer",
    description:
      "Software Engineer at ContextQA. AI agents and backend systems in TypeScript and Node.js.",
    images: [ogImageUrl],
    site: META_DEFAULTS.twitterHandle,
    creator: META_DEFAULTS.twitterHandle,
  },
  // A page's keywords REPLACE the layout's, so this list must carry the same
  // positioning: it still said "Full Stack Developer" after layout.tsx dropped it.
  keywords: [
    "Shailesh Chaudhari",
    "Software Engineer",
    "AI Agents",
    "LLM Tool Calling",
    "Backend Engineer",
    "TypeScript",
    "Node.js",
    "Distributed Systems",
  ],
};
