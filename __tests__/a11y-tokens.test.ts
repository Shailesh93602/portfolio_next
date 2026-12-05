import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Accessibility properties that live in app/globals.css and that no
 * component test can see: a field's border colour and the scroll offset
 * under the fixed navbar. Values are read from the stylesheet itself, so the
 * test follows the tokens instead of restating them.
 */
const css = readFileSync(join(process.cwd(), "app/globals.css"), "utf8");

function block(selector: ":root" | ".dark"): string {
  const start = css.indexOf(`${selector} {`);
  expect(start).toBeGreaterThan(-1);
  return css.slice(start, css.indexOf("}", start));
}

function token(scope: string, name: string): [number, number, number] {
  const m = scope.match(
    new RegExp(`--${name}:\\s*([\\d.]+)\\s+([\\d.]+)%\\s+([\\d.]+)%;`)
  );
  expect(m).not.toBeNull();
  return [Number(m![1]), Number(m![2]), Number(m![3])];
}

function hslToRgb([h, s, l]: [number, number, number]): number[] {
  const sat = s / 100;
  const lig = l / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = sat * Math.min(lig, 1 - lig);
  const f = (n: number) =>
    lig - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)];
}

function luminance(rgb: number[]): number {
  const [r, g, b] = rgb.map((c) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: [number, number, number], b: [number, number, number]) {
  const x = luminance(hslToRgb(a));
  const y = luminance(hslToRgb(b));
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

describe("design tokens meet WCAG AA", () => {
  // 1.4.11 Non-text Contrast: inputs are bg-transparent, so the border is the
  // only thing that shows where a text field is. It was 1.27:1 (light) and
  // 1.22:1 (dark).
  it.each([":root", ".dark"] as const)(
    "%s --input border is at least 3:1 against --background",
    (scope) => {
      const b = block(scope);
      expect(
        contrast(token(b, "input"), token(b, "background"))
      ).toBeGreaterThanOrEqual(3);
    }
  );

  // 1.4.3: form error text uses --destructive-accent (text-red-500 was 3.76:1
  // on white).
  it.each([":root", ".dark"] as const)(
    "%s --destructive-accent text is at least 4.5:1 against --background",
    (scope) => {
      const b = block(scope);
      expect(
        contrast(token(b, "destructive-accent"), token(b, "background"))
      ).toBeGreaterThanOrEqual(4.5);
    }
  );
});

describe("focus is not hidden under the fixed navbar (2.4.11)", () => {
  it("html reserves at least the navbar's height as scroll padding", () => {
    const nav = readFileSync(
      join(process.cwd(), "components/navbar/index.tsx"),
      "utf8"
    );
    // The bar is `h-16` (4rem); the padding must cover it.
    const barRem = Number(nav.match(/flex h-(\d+) items-center/)![1]) / 4;
    const m = css.match(/html\s*{[^}]*scroll-padding-top:\s*([\d.]+)rem/);
    expect(m).not.toBeNull();
    expect(Number(m![1])).toBeGreaterThan(barRem);
  });
});
