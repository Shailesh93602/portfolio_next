/**
 * The site's headline positioning matches the canonical resume: "Software
 * Engineer - AI Agents & Backend Systems". A 2026-12-06 recruiter pass found
 * "Backend & full-stack engineering" still in the home hero's eyebrow, the
 * contact page's meta description and the /portfolio CollectionPage schema,
 * and "payment infrastructure" on /now, though the resume claims neither.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PROFILE } from "@/lib/profile";

const read = (...p: string[]) =>
  readFileSync(join(process.cwd(), ...p), "utf8");

const surfaces = [
  ["app", "HomeContent.tsx"],
  ["app", "contact", "metadata.ts"],
  ["app", "contact", "page.tsx"],
  ["app", "portfolio", "page.tsx"],
  ["app", "now", "page.tsx"],
];

describe("headline positioning", () => {
  it.each(surfaces)("%s/%s does not position him as full-stack", (...p) => {
    expect(read(...p)).not.toMatch(
      /full-stack (?:engineering|web development)/i
    );
  });

  it("no surface or bio claims payments as a domain", () => {
    expect(read("app", "now", "page.tsx")).not.toMatch(
      /payment infrastructure/i
    );
    expect(PROFILE.bio.oneLine).not.toMatch(/payment/i);
    expect(PROFILE.availability.line).not.toMatch(/full-stack/i);
  });

  it("the home hero renders the eyebrow from PROFILE, not a literal", () => {
    expect(read("app", "HomeContent.tsx")).toContain(
      "{PROFILE.availability.line}"
    );
  });

  it("the work line leads with what he built and owns", () => {
    expect(PROFILE.role.focus).toMatch(
      /built and owns the multi-tenant integrations service/
    );
  });
});

describe("home page keywords", () => {
  it("carry the resume positioning (a page's list replaces the layout's)", () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { metadata } = require("@/app/metadata");
    const kw = (metadata.keywords as string[]).join(",");
    expect(kw).not.toMatch(/full[- ]stack|chrome extension developer/i);
    expect(kw).toMatch(/AI Agents/);
  });
});

describe("EduScale battles", () => {
  // Multiple-choice quiz battles (BattleQuestion: options + correct_answer),
  // not coding battles. Every surface a visitor or crawler reads.
  const files = [
    ["app", "HomeContent.tsx"],
    ["constants", "projects.ts"],
    ["lib", "structured-data.ts"],
    ["public", "llms.txt"],
    ["public", "llms-full.txt"],
    ["resume", "resume.json"],
    ["resume", "resume.txt"],
  ];
  it.each(files)("%s/%s never calls them coding battles", (...p) => {
    expect(read(...p)).not.toMatch(/coding (?:battle|showdown)/i);
  });
});
