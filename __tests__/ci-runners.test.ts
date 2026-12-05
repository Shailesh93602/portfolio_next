import { readFileSync } from "node:fs";
import { join } from "node:path";

// ubuntu-latest became 26.04, where Playwright 1.59 cannot install Chromium:
// the a11y and e2e jobs failed at install on 2026-12-05 and ran no test.
describe("CI jobs that run Playwright", () => {
  const ci = readFileSync(
    join(process.cwd(), ".github/workflows/ci.yml"),
    "utf8"
  );
  const jobs = ci
    .slice(ci.indexOf("\njobs:\n"))
    .split(/\n {2}(?=[a-z0-9_-]+:\n)/i)
    .slice(1);
  const playwrightJobs = jobs.filter((j) => j.includes("playwright install"));

  it("finds the Playwright jobs", () => {
    expect(playwrightJobs.length).toBeGreaterThanOrEqual(2);
  });

  it("pins their runner rather than using ubuntu-latest", () => {
    for (const job of playwrightJobs) {
      const runner = job.match(/runs-on:\s*(\S+)/)?.[1];
      expect(runner).toMatch(/^ubuntu-\d{2}\.\d{2}$/);
    }
  });
});
