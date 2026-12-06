/**
 * Every page that states a number about another repository states the SAME
 * number, because it comes from lib/claims.ts.
 *
 * Before this: /engineering said "Six bugs", /portfolio/ballast said "eight",
 * the resume said nine, and BALLAST's docs/LEDGER.md listed nine. The daily
 * claim check (scripts/check-project-claims.mjs) verifies lib/claims.ts
 * against the upstream repo; this test verifies the pages against
 * lib/claims.ts. Together they close the loop.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

import {
  BALLAST_CHECKER_FINDINGS,
  BALLAST_LEDGER_FINDINGS,
  BALLAST_TEST_COUNT,
  KHATAGO_EVAL_COUNT,
  KHATAGO_TOOL_COUNT,
  numberWord,
  numberWordCapitalised,
} from "@/lib/claims";
import { byId, claimCheckSource } from "./helpers/claims";

describe("numberWord", () => {
  it("spells small numbers and falls back to digits", () => {
    expect(numberWord(9)).toBe("nine");
    expect(numberWordCapitalised(9)).toBe("Nine");
    expect(numberWord(42)).toBe("42");
  });
});

describe("BALLAST finding counts", () => {
  it("checker findings are a subset of ledger findings", () => {
    expect(BALLAST_CHECKER_FINDINGS).toBeGreaterThan(0);
    expect(BALLAST_CHECKER_FINDINGS).toBeLessThan(BALLAST_LEDGER_FINDINGS);
  });

  it("the BALLAST project page states the constant, as a word", () => {
    const text = byId("ballast").challengesSolved ?? "";
    expect(text).toContain(
      `records ${numberWord(BALLAST_LEDGER_FINDINGS)} real findings`
    );
    expect(text).toContain(
      `${numberWord(BALLAST_CHECKER_FINDINGS)} of them were in the checking apparatus`
    );
    // No stale literal survives alongside it.
    expect(text).not.toMatch(/\b(six|eight) real (bugs|findings)\b/i);
  });

  it("the /engineering page derives its BALLAST title from the constant", () => {
    // The page is a server component that reads the constants at module
    // scope; asserting on the source is the cheapest way to prove it does
    // not carry its own literal.
    const src = readFileSync(
      join(process.cwd(), "app", "engineering", "page.tsx"),
      "utf8"
    );
    expect(src).toContain("BALLAST_LEDGER_FINDINGS");
    expect(src).not.toMatch(/"Six bugs|"Eight bugs|"Nine bugs/);
  });

  it("the claim-check script reads the constant, not the prose", () => {
    const src = claimCheckSource();
    expect(src).toContain("BALLAST_LEDGER_FINDINGS = (\\d+)");
    expect(src).toContain("BALLAST_TEST_COUNT = (\\d+)");
    expect(src).toContain("KHATAGO_TOOL_COUNT = (\\d+)");
    expect(src).toContain("KHATAGO_EVAL_COUNT = (\\d+)");
    // And the one personal fact it checks against the GfG profile itself.
    // The institute-rank row went with the rank claim (2026-09-06): a check
    // that verifies a number no surface states goes stale unnoticed.
    expect(src).toContain("CODESENSEI_NEXT_MAJOR = (\\d+)");
    expect(src).toContain("CODESENSEI_NEST_MAJOR = (\\d+)");
    expect(src).toContain("problemsSolved: (\\d+)");
    expect(src).toContain("total_problems_solved");
    expect(src).not.toContain("geeksforgeeksRank: (\\d+)");
    expect(src).not.toMatch(/sourcePattern: \/institute_rank/);
  });
});

describe("BALLAST test count", () => {
  /**
   * 🔴 These patterns are BUILT FROM THE CONSTANT, never written as a literal.
   *
   * They used to hardcode `202` inside the negative lookahead — the very number
   * they exist to protect. So when BALLAST went 202 → 209 the guard did not
   * fail; it happily asserted "no three-digit count other than 202", which was
   * true of a file that still said 202. The daily claim check caught the drift
   * and this suite stayed green for four days beside it.
   *
   * A guard that repeats the value it guards is not a guard. Deriving the
   * pattern means updating `BALLAST_TEST_COUNT` is the whole edit, and any
   * surface left behind fails here.
   */
  const COUNT = String(BALLAST_TEST_COUNT);
  const staleVitest = new RegExp(`Vitest \\((?!${COUNT}\\))\\d+\\)`);
  const staleTestCount = new RegExp(`\\b(?!${COUNT}\\b)\\d{3} tests\\b`);

  it("the project card renders the constant and no stale literal survives", () => {
    const b = byId("ballast");
    const text = JSON.stringify(b);
    expect(text).toContain(`Tests: Vitest (${BALLAST_TEST_COUNT})`);
    expect(text).not.toMatch(staleVitest);
  });

  it("llms.txt states the number, and the resume states none", () => {
    // BALLAST left the resume on 2026-12-06 (CONSISTENCY.md row 10): off the
    // canonical LaTeX resume until the defense is recorded and `npm test` is
    // re-run. The project card and llms.txt keep it.
    const resume = readFileSync(
      join(process.cwd(), "resume", "resume.json"),
      "utf8"
    );
    expect(resume).not.toContain("BALLAST");
    expect(resume).not.toMatch(staleTestCount);
    const llms = readFileSync(
      join(process.cwd(), "public", "llms.txt"),
      "utf8"
    );
    expect(llms).toContain(`${BALLAST_TEST_COUNT} tests`);
    expect(llms).not.toMatch(staleTestCount);
  });

  /**
   * `resume.json` is the source; `resume.txt` is COMPILED from it by
   * `node resume/build.mjs`, alongside the PDF the site actually serves and
   * the DOCX portals parse. Editing the source without rebuilding leaves the
   * artifact a recruiter opens stating the old number while every test that
   * reads the source passes — the same shape of gap as a middleware test that
   * imports the module the framework never loads.
   *
   * resume.txt is the cheap proxy for "the build was re-run": it is committed,
   * it is plain text, and it cannot be correct unless build.mjs regenerated it.
   */
  it("the compiled resume.txt was rebuilt from the source, not left behind", () => {
    const txt = readFileSync(
      join(process.cwd(), "resume", "resume.txt"),
      "utf8"
    );
    const source = JSON.parse(
      readFileSync(join(process.cwd(), "resume", "resume.json"), "utf8")
    ) as {
      experience: { bullets: string[] }[];
      projects: { bullets: string[] }[];
    };
    // Every source bullet is in the artifact: it cannot be, unless build.mjs ran.
    for (const b of [
      ...source.experience.flatMap((e) => e.bullets),
      ...source.projects.flatMap((p) => p.bullets),
    ]) {
      expect(txt).toContain(b);
    }
    expect(txt).not.toContain("BALLAST");
    expect(txt).not.toMatch(staleTestCount);
  });
});

describe("KhataGO eval count", () => {
  it("the Evals metric, the architecture and the prose all state the constant", () => {
    const kg = byId("khatago");
    const metric = kg.keyMetrics?.find((m) => m.label === "Evals");
    expect(metric?.value).toBe(`${KHATAGO_EVAL_COUNT}/${KHATAGO_EVAL_COUNT}`);
    // A metric a reader can reproduce names the command.
    expect(metric?.description).toContain("npm run evals");

    const archItems = kg.architecture?.layers.flatMap((l) => l.items) ?? [];
    expect(
      archItems.some((i) =>
        i.startsWith(`${KHATAGO_EVAL_COUNT} deterministic evals`)
      )
    ).toBe(true);
    expect(kg.detailedDescription).toContain(
      `${KHATAGO_EVAL_COUNT} deterministic evals`
    );
  });

  it("the files AI agents read state the same number", () => {
    for (const file of ["llms.txt", "llms-full.txt"]) {
      const text = readFileSync(join(process.cwd(), "public", file), "utf8");
      expect(text).toContain(`${KHATAGO_EVAL_COUNT} deterministic evals`);
      // No stale literal survives alongside it.
      expect(text).not.toMatch(
        new RegExp(`\\b(?!${KHATAGO_EVAL_COUNT}\\b)\\d+ deterministic evals`)
      );
    }
  });

  it("the 2026-09-05 agent work is described as deployed, because it is", () => {
    // 85323bd (state machine), 32a4a78 (evals) and 60ac26e (LangGraph) are
    // ancestors of the live KhataGO deploy 8d1e008 (/api/version). Saying
    // "not yet deployed" understated the live site and goes stale silently.
    const kg = byId("khatago");
    expect(kg.detailedDescription).not.toMatch(/not yet deployed/);
    const layer = kg.architecture?.layers.find((l) =>
      /Agent runtime/.test(l.name)
    );
    expect(layer?.name).toBe("Agent runtime");
    for (const file of ["llms.txt", "llms-full.txt"]) {
      const text = readFileSync(join(process.cwd(), "public", file), "utf8");
      expect(text).not.toMatch(/not yet deployed/);
    }
  });
});

describe("EduScale matchmaking claims match what is on EduScale main", () => {
  it("says matchmaking is not live on the hosted site", () => {
    // The frontend is on main; production has no socket server (/socket.io 404).
    expect(JSON.stringify(byId("eduscale"))).toMatch(
      /Not live on the hosted site yet: it needs the realtime host/
    );
  });
});

describe("KhataGO race claims match the tests they cite", () => {
  it("the home page attributes each 8 to the property its test proves", () => {
    const home = readFileSync(
      join(process.cwd(), "app", "HomeContent.tsx"),
      "utf8"
    );
    // whatsapp-webhook.integration.test.ts counts WhatsappMessage rows.
    expect(home).toMatch(
      /8 simultaneous deliveries of one message collapse to one stored row/
    );
    // agent-run.integration.test.ts counts Transaction rows.
    expect(home).toMatch(
      /8 concurrent executors of one agent write step commit exactly one ledger row/
    );
    // The sentence no test asserted.
    expect(home).not.toMatch(/deliveries[^.]*produce exactly one ledger write/);
  });
});

describe("KhataGO tool count", () => {
  it("keyMetrics, architecture and prose all state the same number", () => {
    const kg = byId("khatago");
    const metric = kg.keyMetrics?.find((m) => m.label === "Tool calls");
    expect(metric?.value).toBe(String(KHATAGO_TOOL_COUNT));

    const archItems = kg.architecture?.layers.flatMap((l) => l.items) ?? [];
    const toolsItem = archItems.find((i) =>
      /function-calling \(\d+ tools\)/.test(i)
    );
    expect(toolsItem).toContain(`(${KHATAGO_TOOL_COUNT} tools)`);

    expect(kg.detailedDescription).toContain(
      `${KHATAGO_TOOL_COUNT} tool calls`
    );
    // The number that used to disagree.
    expect(JSON.stringify(kg)).not.toMatch(/\(8 tools\)/);
  });

  it("KhataGO's stack names Next.js API routes, not Express", () => {
    const stack = (byId("khatago").techStack ?? []).join(" ");
    expect(stack).toMatch(/Next\.js API routes/);
    expect(stack).not.toMatch(/Express/);
  });

  it("KhataGO describes the shipped worker, not after()-only processing", () => {
    const kg = byId("khatago");
    const text = JSON.stringify(kg);
    expect(text).toMatch(/polling worker/);
    expect(text).toMatch(/dead-letter/i);
    expect(text).toMatch(/backoff with jitter/);
    expect(text).not.toMatch(/AI work runs after the response/);
  });
});

describe("showcase pull-quotes are distinct from the challenge paragraph", () => {
  it.each(["khatago", "eduscale"])("%s has its own one-line quote", (id) => {
    const p = byId(id);
    expect(p.pullQuote).toBeTruthy();
    expect(p.pullQuote).not.toBe(p.challengesSolved);
    expect(p.challengesSolved ?? "").not.toContain(p.pullQuote!);
  });
});

// The blog surface lives in claims-consistency-blog.test.ts; CodeSenseiSearch,
// grounded and the daily check's coverage in claims-consistency-repos.test.ts.
