import { PROFILE } from "./profile";

export const BLOG_AUTHOR = {
  name: PROFILE.name.full,
  role: PROFILE.role.positioning,
  bio: PROFILE.bio.short,
  avatar: "/Images/shailesh.webp",
  social: {
    twitter: "https://twitter.com/ShaileshWork",
    github: "https://github.com/Shailesh93602",
    linkedin: "https://linkedin.com/in/shaileshbhaichaudhari",
  },
};

export const SEO_KEYWORDS = [
  "Shailesh Chaudhari",
  "Shaileshbhai",
  "Shaileshbhai Chaudhari",
  "Full Stack Developer",
  "Software Engineer",
  "Web Development",
  "Next.js Developer",
  "React Developer",
  "Portfolio",
  "Blog",
];

export const SITE_URL = "https://shaileshchaudhari.vercel.app";

/** What the blog is about, said once: /blogs og/twitter, its Blog JSON-LD and the RSS channel. */
export const BLOG_DESCRIPTION =
  "Engineering write-ups by Shailesh Chaudhari on real bugs from his own projects: idempotency, concurrency, job queues, LLM tool calls, deploys and test safety.";

export const BLOG_CATEGORIES = [
  "Web Development",
  "Full Stack",
  "Frontend",
  "Backend",
  "DevOps",
  "Career",
  "Tutorial",
  "Case Study",
];

export const META_DEFAULTS = {
  // Site name for og:site_name and WebSite JSON-LD; the two used to disagree.
  siteName: PROFILE.name.full,
  description:
    "Projects, engineering write-ups and résumé of Shailesh Chaudhari, a software engineer in Ahmedabad, India",
  locale: "en-US",
  type: "website",
  twitterHandle: "@ShaileshWork",
  twitterCardType: "summary_large_image",
};
