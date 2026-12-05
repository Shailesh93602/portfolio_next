import { render } from "@testing-library/react";

import AboutContent from "@/app/about/AboutContent";

jest.mock("next/image", () => ({
  __esModule: true,
  default: ({ alt, src }: { alt: string; src: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt} src={src} />
  ),
}));

beforeAll(() => {
  class NoopObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  }
  Object.assign(window, { IntersectionObserver: NoopObserver });
});

describe("/about headings", () => {
  it("never skip a level (the sections were h3 straight under the h1)", () => {
    const { container } = render(<AboutContent />);
    const levels = Array.from(
      container.querySelectorAll("h1, h2, h3, h4, h5, h6")
    ).map((h) => Number(h.tagName[1]));
    expect(levels[0]).toBe(1);
    const skips = levels
      .map((l, i) =>
        i > 0 && l > levels[i - 1] + 1 ? `${levels[i - 1]}→${l}` : null
      )
      .filter(Boolean);
    expect(skips).toEqual([]);
    expect(levels.filter((l) => l === 2).length).toBeGreaterThanOrEqual(4);
  });
});
