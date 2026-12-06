"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  SiLeetcode,
  SiGeeksforgeeks,
  SiCodechef,
  SiHackerrank,
  SiLinkedin,
  SiGithub,
  SiX,
} from "react-icons/si";
import { Download, Mail } from "lucide-react";
import SocialLink from "./components/SocialLink";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SOCIAL_LINKS } from "@/lib/constants";
import { PROFILE, PROFILE_META } from "@/lib/profile";
import { KHATAGO_TOOL_COUNT } from "@/lib/claims";

// Lead with what the resume leads with (AI agents, backend). Every entry is
// on the canonical resume's Skills line; the full list lives on /about.
const skills = [
  "TypeScript",
  "Node.js",
  "LLM tool calling",
  "MCP",
  "PostgreSQL",
  "Redis",
  "WebSockets",
  "Next.js",
];

interface Props {
  featuredPosts: {
    slug: string;
    title: string;
    description: string;
    image: string;
    readTime: string;
    tags: string[];
    date: string;
  }[];
}

export default function HomeContent({ featuredPosts }: Props) {
  return (
    <div>
      <section className="container mx-auto px-4 py-12">
        <div className="flex flex-col items-center justify-between gap-12 lg:flex-row">
          {/* Hero column intentionally NOT wrapped in motion.* — the LCP <p>
              lives here. Wrapping in framer-motion delays paint by ~2.6s
              while the bundle hydrates and the opacity:0 → 1 transition
              runs. The CSS entrance is transform-only (see globals.css). */}
          <div className="space-y-6 motion-safe:animate-[rise-in_0.5s_ease-out] lg:w-1/2">
            <div className="space-y-2">
              <Badge variant="outline" className="text-sm font-medium">
                {PROFILE.availability.line}
              </Badge>
              <h1 className="text-4xl font-bold text-foreground lg:text-6xl">
                Hi, I&apos;m Shailesh Chaudhari
              </h1>
              <h2 className="bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-2xl font-semibold leading-tight text-transparent sm:text-3xl lg:text-3xl">
                {PROFILE.role.positioning}
              </h2>
            </div>

            <p className="text-lg leading-relaxed text-muted-foreground">
              I build LLM agents that take real actions, and the multi-tenant
              backends under them: {PROFILE_META.yearsApprox}. At ContextQA, an
              AI-native test-automation platform, I built and own the
              multi-tenant integrations service (GitHub App, GitLab and Linear
              OAuth, Slack bot, webhooks) and work across the session control
              plane that runs concurrent browser test sessions on GKE. On the
              side I run KhataGO, a live WhatsApp bookkeeping agent with{" "}
              {KHATAGO_TOOL_COUNT} function-calling tools.
            </p>

            <div className="flex flex-wrap gap-2">
              {skills.map((skill) => (
                <Badge key={skill} variant="secondary" className="text-sm">
                  {skill}
                </Badge>
              ))}
            </div>

            <p className="mt-3 text-sm text-muted-foreground">
              The problems I like most: agents whose tool calls must not run
              twice, multi-tenant isolation, and concurrency bugs that pass
              every test. Want to compare notes?
              <Link href="/contact" className="ml-1 text-primary underline">
                Get in touch
              </Link>
            </p>

            <div className="flex flex-wrap items-center gap-6">
              <Button
                asChild
                size="lg"
                className="rounded-full bg-gradient-to-r from-primary to-purple-600 shadow-lg transition-all duration-300 hover:opacity-90 hover:shadow-primary/25"
              >
                <Link href="/contact">
                  <Mail className="mr-2 inline-block h-4 w-4" />
                  Get in touch
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="rounded-full border-2 transition-all duration-300 hover:bg-primary/10"
              >
                <a
                  href="/Shailesh_Chaudhari_Resume.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  download
                >
                  <Download className="mr-2 inline-block h-4 w-4" />
                  Download Resume
                </a>
              </Button>
            </div>

            <div className="flex flex-wrap gap-4 pt-4">
              <SocialLink
                href={SOCIAL_LINKS.LINKEDIN}
                icon={<SiLinkedin className="h-5 w-5" />}
                label="LinkedIn"
              />
              <SocialLink
                href={SOCIAL_LINKS.GITHUB}
                icon={<SiGithub className="h-5 w-5" />}
                label="GitHub"
              />
              <SocialLink
                href={SOCIAL_LINKS.TWITTER}
                icon={<SiX className="h-5 w-5" />}
                label="X"
              />
              <SocialLink
                href={SOCIAL_LINKS.CODECHEF}
                icon={<SiCodechef className="h-5 w-5" />}
                label="CodeChef"
              />
              <SocialLink
                href={SOCIAL_LINKS.HACKERRANK}
                icon={<SiHackerrank className="h-5 w-5" />}
                label="HackerRank"
              />
              <SocialLink
                href={SOCIAL_LINKS.LEETCODE}
                icon={<SiLeetcode className="h-5 w-5" />}
                label="LeetCode"
              />
              <SocialLink
                href={SOCIAL_LINKS.GEEKSFORGEEKS}
                icon={<SiGeeksforgeeks className="h-5 w-5" />}
                label="GeeksforGeeks"
              />
            </div>
          </div>

          <div className="flex justify-center motion-safe:animate-[settle-in_0.5s_ease-out] lg:w-1/2 lg:justify-end">
            <div className="relative h-72 w-72 overflow-hidden rounded-full lg:h-[500px] lg:w-[500px]">
              <div className="absolute inset-0 rounded-full bg-gradient-to-r from-primary/20 to-purple-600/20 blur-3xl" />
              <Image
                src="/Images/shailesh.webp"
                alt="Shailesh Chaudhari"
                fill
                priority
                fetchPriority="high"
                sizes="(max-width: 768px) 288px, 500px"
                className="profile-glow rounded-full border-4 border-primary/20 object-cover shadow-2xl"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Side projects I'm building */}
      <section className="container mx-auto px-4 py-16">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mb-10 text-center"
        >
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.3em] text-primary">
            Side projects
          </p>
          <h2 className="text-3xl font-bold text-foreground lg:text-4xl">
            Things I&apos;m building to learn
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-muted-foreground">
            Outside of my day job, these are the small-to-medium projects I work
            on to explore specific backend patterns end-to-end.
          </p>
        </motion.div>

        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              tag: "khatago",
              title: "AI bookkeeping agent, in production",
              proof: `An LLM agent with ${KHATAGO_TOOL_COUNT} function-calling tools (Gemini) that turns WhatsApp messages and bill photos into ledger entries. Meta delivers at least once, so idempotency is enforced in Postgres — a unique message id plus an atomic PENDING→PROCESSING claim. Proven under a real race against Postgres: 8 simultaneous deliveries of one message collapse to one stored row; 8 concurrent executors of one agent write step commit exactly one ledger row.`,
              href: "/portfolio/khatago",
              cta: "See how KhataGO works",
            },
            {
              tag: "eduscale",
              title: "Real-time quiz battles",
              proof:
                "Side project with 1v1 quiz battles, proven end to end locally (the hosted realtime server is not live yet). Uses Redlock over Redis to prevent duplicate battle starts, @socket.io/redis-adapter for horizontal scaling, opossum circuit breaker, and prom-client /metrics.",
              href: "/portfolio/eduscale",
              cta: "See how EduScale works",
            },
            {
              tag: "devtrack",
              title: "Dev-productivity dashboard",
              proof:
                // 2026-09-20: this said "optimistic UI with rollback on auth
                // failure, and sub-second multi-tab sync indicator". DevTrack
                // has neither. `useOptimistic` appears nowhere in the repo and
                // neither does "rollback" or "revert": handleDelete awaits the
                // server action and then calls router.refresh(), which is a
                // pessimistic re-fetch — the repo's own comment in
                // useRealtimeLogs.ts says so. "Sub-second" is an unmeasured
                // latency claim of exactly the kind no-unmeasured-claims.test.ts
                // exists to keep off this site; nothing in DevTrack times the
                // round trip. What is real is the subscription itself.
                "Tracks coding time + streaks with a Supabase Realtime postgres_changes subscription on the DailyLog table for the live activity feed, so other open tabs update from the change feed instead of polling.",
              href: "/portfolio/devtrack",
              cta: "See DevTrack's realtime",
            },
          ].map((card, index) => (
            <motion.div
              key={card.tag}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
            >
              <Link
                href={card.href}
                className="group block h-full rounded-2xl border border-border bg-card p-8 transition-all hover:-translate-y-1 hover:border-primary/50 hover:shadow-xl"
              >
                <div className="mb-4 flex items-center gap-2">
                  <span className="inline-flex h-2 w-2 rounded-full bg-primary" />
                  <span className="text-xs font-bold uppercase tracking-widest text-primary">
                    {card.tag}
                  </span>
                </div>
                <h3 className="mb-3 text-xl font-bold text-foreground transition-colors group-hover:text-primary">
                  {card.title}
                </h3>
                <p className="mb-6 text-sm leading-relaxed text-muted-foreground">
                  {card.proof}
                </p>
                <span className="inline-flex items-center gap-1 text-sm font-semibold text-primary">
                  {card.cta}
                  <span
                    aria-hidden
                    className="transition-transform group-hover:translate-x-1"
                  >
                    →
                  </span>
                </span>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Featured Posts Section */}
      <section className="container mx-auto px-4 py-16">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="mb-12 text-center"
        >
          <h2 className="mb-4 text-3xl font-bold text-foreground lg:text-4xl">
            Featured Articles
          </h2>
          <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
            Write-ups of real bugs from my own projects: what looked correct,
            what was actually wrong, and the test that now catches it.
          </p>
        </motion.div>

        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {featuredPosts.slice(0, 3).map((post, index) => (
            <motion.div
              key={post.slug}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="group"
            >
              <Link href={`/blog/${post.slug}`} className="block">
                <div className="rounded-xl border border-border bg-card p-6 transition-all duration-300 hover:border-primary/50 hover:shadow-lg group-hover:scale-105">
                  <div className="mb-3 flex items-center gap-2">
                    <Badge variant="secondary" className="text-xs">
                      Featured
                    </Badge>
                    <span className="text-sm text-muted-foreground">
                      {post.readTime}
                    </span>
                  </div>
                  <h3 className="mb-3 line-clamp-2 text-xl font-semibold text-foreground transition-colors group-hover:text-primary">
                    {post.title}
                  </h3>
                  <p className="mb-4 line-clamp-3 text-sm text-muted-foreground">
                    {post.description}
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {post.tags.slice(0, 3).map((tag) => (
                      <Badge key={tag} variant="outline" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.5 }}
          className="mt-12 text-center"
        >
          <Button asChild size="lg" variant="outline" className="rounded-full">
            <Link href="/blogs">View All Articles</Link>
          </Button>
        </motion.div>
      </section>
    </div>
  );
}
