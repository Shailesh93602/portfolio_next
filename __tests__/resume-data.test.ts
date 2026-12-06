/**
 * Resume regression guard (the site served a 2-year-stale resume and nothing
 * noticed). Asserts the resume SOURCE stays current and honest, and that the
 * built PDF artifact is the new pipeline's output, not the 2024 file.
 */
import { execFileSync } from "child_process";
import fs from "fs";
import path from "path";
import resume from "../resume/resume.json";
import { PROFILE, PROFILE_META } from "@/lib/profile";
import { experiences } from "@/constants";

/**
 * The ownership clause, read from the /about ContextQA entry so the resume is
 * held to the page rather than to a third copy of the sentence.
 */
const OWNERSHIP_CLAUSE = experiences
  .find((e) => e.company === "ContextQA")!
  .description.split(":")[0];

describe("resume.json — currency and honesty", () => {
  it("lists ContextQA as the single current employer", () => {
    const current = resume.experience.filter((e) => e.end === "Present");
    expect(current).toHaveLength(1);
    expect(current[0].company).toBe("ContextQA");
    expect(current[0].title).toBe("Software Engineer");
  });

  it("contains none of the known-stale or banned claims", () => {
    const raw = JSON.stringify(resume);
    for (const banned of [
      "Holdfast",
      "MrEngineer",
      "mrengineers",
      "Redis-backed idempotency",
      "microservices architecture",
      // Dropped on the owner's call (2026-09-03): the cross-platform "700+"
      // problem count and the CodeChef line are not reproducible by any one
      // command, unlike the GfG figure.
      "700+",
      "CodeChef",
      // 2026-09-05 second recruiter pass: the GfG figure was stale, and
      // "zero production incidents" is unverifiable
      // and sat beside "Resolved critical production bugs" on /about.
      "604+",
      "final year",
      "zero production incidents",
      "no production incidents",
      // The public HackerRank badges are C++ 5-star only.
      "Problem Solving and Python",
      // 2026-09-06: the Java/Python clause is gone. He can ship that code
      // with AI help but has said he cannot answer interview questions on
      // it; an ATS gain that is marginal for a TypeScript/Node target does
      // not pay for a line that invites the question. Verbal, not on paper.
      "Spring Boot",
      "AI-assisted development",
      // The rank framing went with the same pass — volume only, because
      // "Institute Rank 1" resolves on click to a former employer's cohort
      // of unknown size.
      "Institute Rank",
      // Two spellings were live; eSparkBiz is the company's own.
      "EsparkBiz",
      "Esparkbiz",
      // 2026-12-06, the consistency pass against the canonical LaTeX resume
      // (career_kit/latex/resume.tex in the hub; CONSISTENCY.md rows 6, 7,
      // 10, 12). Each was on the served PDF and is off the canonical resume:
      // the presign / PR-impact work and the pod pool wait on his call; the
      // KhataGO webhook path is not a reconciliation; the executors figure is
      // defense-gated; BALLAST waits on a recorded defense and a fresh run;
      // "on schedule" and the CPLEX optimizer had no evidence behind them.
      "Presigned",
      "PR-impact",
      "pre-warmed",
      "reconciliation",
      "concurrent executors",
      "BALLAST",
      "on schedule",
      "CPLEX",
      // The headline is AI agents and backend systems, not MERN/full-stack.
      "MERN",
    ]) {
      expect(raw).not.toContain(banned);
    }
  });

  it("leads with the same positioning as the site", () => {
    // Held to PROFILE.role.positioning (the home hero), not to a literal: the
    // two are written in different shapes, so the join is the two phrases.
    for (const phrase of ["ai agents", "backend systems"]) {
      expect(resume.title.toLowerCase()).toContain(phrase);
      expect(PROFILE.role.positioning.toLowerCase()).toContain(phrase);
    }
    expect(resume.title).toMatch(new RegExp(`^${PROFILE.role.title} - `));
    expect(resume.summary).not.toMatch(/full-stack/i);
  });

  it("states years on the full-time base, from PROFILE", () => {
    expect(resume.summary).toContain(`${PROFILE_META.yearsFloor} full-time`);
  });

  it("keeps ContextQA claims at the pattern level — no company metrics", () => {
    const contextqa = resume.experience.find((e) => e.company === "ContextQA")!;
    const text = contextqa.bullets.join(" ");
    // Percentages, currency and "N customers/users" are the company's numbers
    // to publish, not his — and the ones he can least defend in a room.
    expect(text).not.toMatch(/\d+\s?%/);
    expect(text).not.toMatch(/[$₹]\s?\d/);
    expect(text).not.toMatch(/\d+\s?(customers|users|clients|teams)\b/i);
    // The Java/Python clause stays off (see the banned list), although the
    // canonical LaTeX resume now carries one: that is the owner's call to
    // bring here, not a sync to make silently.
    expect(text).not.toMatch(/\bJava\b/);
    // 2026-12-06: he owns the integrations service, not the whole backend.
    // Same clause as /about, read from it.
    expect(contextqa.bullets[0].startsWith(OWNERSHIP_CLAUSE)).toBe(true);
    expect(text).not.toMatch(/\bOwn the Node\.js\/TypeScript backend/i);
    // And the skills block no longer carries the "Working exposure" row.
    expect(resume.skills.map((s) => s.label)).not.toContain("Working exposure");
  });

  it("is ASCII-only, which the ATS scan also enforces on the PDF", () => {
    // resume/scan.py rejects non-ASCII glyphs in the text layer (em dashes,
    // curly quotes). Catch it at the source so the PDF never has to.
    const raw = JSON.stringify(resume);
    expect(raw).toMatch(/^[\x20-\x7E]*$/);
  });

  it("achievements are the PROFILE lines, verbatim — one source for each number", () => {
    expect(resume.achievements).toEqual([
      PROFILE_META.gfgLine,
      PROFILE.achievements.hackerrank,
      PROFILE.achievements.hackathon,
    ]);
    // Held to PROFILE, not to a literal: a literal here is a second place
    // the number lives, and the point of PROFILE_META.gfgLine is that there
    // is only one. (It read "650+" while the profile showed 649.)
    expect(resume.achievements[0]).toBe(PROFILE_META.gfgLine);
  });

  it("the eSparkBiz bullets claim neither an incident record nor a schedule record", () => {
    // "all on schedule" had no evidence behind it (CONSISTENCY.md row 12).
    const spark = resume.experience.filter((e) => /eSparkBiz/.test(e.company));
    expect(spark).toHaveLength(2);
    expect(JSON.stringify(spark)).not.toMatch(/on schedule/i);
  });

  it("features exactly the canonical resume's projects", () => {
    // BALLAST is off until its defense is recorded and `npm test` re-run.
    expect(resume.projects.map((p) => p.name)).toEqual(["KhataGO", "EduScale"]);
  });

  it("EduScale claims a design for horizontal scaling, not a multi-instance deployment", () => {
    // Fact-check 2026-09-05 (INTERVIEW_PREP/resume-lines.md): the backend is
    // multi-instance-SAFE by design — Redis adapter, Redlock, per-key breakers —
    // but there is no deployment record of it ever running as more than one
    // instance (it is on Vercel serverless). "2+ instances" asserted a
    // deployment; the true claim is the design. A recruiter will not catch the
    // difference; an interviewer will, on the first follow-up.
    const edu = resume.projects.find((p) => p.name === "EduScale")!;
    const text = [edu.tagline, ...edu.bullets].join(" ");
    expect(text).not.toMatch(/\d\s*\+\s*(Node\.js\s+)?(server\s+)?instances/i);
    expect(text).not.toMatch(/multiple\s+(Node\.js\s+)?(server\s+)?instances/i);
    expect(text).not.toMatch(/across\s+\d+/i);
    expect(text).toMatch(/horizontal scaling across Node\.js instances/);
  });

  it("EduScale does not link the hosted site, where battles do not run", () => {
    // Vercel serverless holds no socket; a live link beside "real-time coding
    // battles" implied they run there (CONSISTENCY.md row 11).
    const edu = resume.projects.find((p) => p.name === "EduScale")!;
    expect(edu.links.filter((l) => /vercel\.app/.test(l))).toEqual([]);
    expect(edu.tagline).not.toMatch(/over Socket\.io/);
  });

  it("KhataGO's race numbers say exactly what the named tests assert", () => {
    // whatsapp-webhook.integration.test.ts (CONCURRENCY = 8) asserts one
    // WhatsappMessage row and eight 202s — NOT a ledger entry. The ledger-level
    // guarantee is agent-run.integration.test.ts (CONCURRENCY = 8): eight
    // executors of one planned write step, one Transaction row. The bullet
    // must attribute each number to the property its test proves; "8
    // deliveries → one ledger write" had no assertion behind it.
    const kg = resume.projects.find((p) => p.name === "KhataGO")!;
    const text = kg.bullets.join(" ");
    expect(text).not.toMatch(
      /deliveries[^.]*produce exactly one ledger write/i
    );
    expect(text).toMatch(
      /8 simultaneous deliveries of one message store one row/
    );
    // The executors claim (P14) is defense-gated and off the canonical resume.
    expect(text).not.toMatch(/concurrent executors/i);
    // The webhook-to-ledger path is not a reconciliation.
    expect(text).not.toMatch(/reconcil/i);
  });

  it("keeps contact identity intact", () => {
    expect(resume.contact.email).toBe("shailesh93602@gmail.com");
    expect(resume.contact.github).toBe("github.com/Shailesh93602");
    expect(resume.contact.portfolio).toBe("shaileshchaudhari.vercel.app");
  });

  it("uses consistent 'Mon YYYY' dates", () => {
    for (const e of resume.experience) {
      expect(e.start).toMatch(/^[A-Z][a-z]{2} \d{4}$/);
      expect(e.end).toMatch(/^([A-Z][a-z]{2} \d{4}|Present)$/);
    }
  });

  it("has no empty bullets", () => {
    const bullets = [
      ...resume.experience.flatMap((e) => e.bullets),
      ...resume.projects.flatMap((p) => p.bullets),
    ];
    expect(bullets.length).toBeGreaterThan(5);
    for (const b of bullets) expect(b.trim().length).toBeGreaterThan(20);
  });
});

describe("built resume artifacts", () => {
  const pdf = path.join(
    __dirname,
    "..",
    "public",
    "Shailesh_Chaudhari_Resume.pdf"
  );

  it("PDF exists and is the pipeline's output, not the 37KB 2024 file", () => {
    const stat = fs.statSync(pdf);
    // The stale 2024 resume was 37,693 bytes; the compiled one is ~90KB+.
    expect(stat.size).toBeGreaterThan(50_000);
    const head = fs.readFileSync(pdf).subarray(0, 5).toString("latin1");
    expect(head).toBe("%PDF-");
  });

  it("DOCX was rebuilt from the current resume.json", () => {
    const docx = path.join(
      __dirname,
      "..",
      "resume",
      "Shailesh_Chaudhari_Resume.docx"
    );
    const xml = execFileSync("unzip", ["-p", docx, "word/document.xml"], {
      encoding: "utf8",
    });
    const text = xml
      .replace(/<[^>]+>/g, "")
      .replace(/&amp;/g, "&")
      .replace(/&apos;/g, "'")
      .replace(/&quot;/g, '"');
    expect(text).toContain(resume.title);
    expect(text).toContain(resume.summary);
    expect(text).not.toContain("BALLAST");
    for (const e of resume.experience) {
      expect(text).toContain(`(${e.start} - ${e.end})`);
    }
    // Every project tagline, so a tagline fix cannot stop at the source.
    for (const p of resume.projects) expect(text).toContain(p.tagline);
  });

  it("EduScale battles are quiz battles in the source and the compiled text", () => {
    // EduScale's BattleQuestion is multiple choice (options + correct_answer);
    // the canonical LaTeX resume says "real-time quiz battles". The portfolio
    // said "coding battles" until 2026-12-06.
    const edu = resume.projects.find((p) => p.name === "EduScale")!;
    expect(edu.tagline).toMatch(/quiz battles/);
    const txt = fs.readFileSync(
      path.join(__dirname, "..", "resume", "resume.txt"),
      "utf8"
    );
    expect(txt).toContain(`EduScale - ${edu.tagline}`);
    expect(txt).not.toMatch(/coding battle/i);
  });
});
