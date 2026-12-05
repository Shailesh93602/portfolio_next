import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

// motion.<tag> → a plain <tag> without the animation props.
jest.mock("framer-motion", () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const R = require("react");
  const strip = new Set([
    "initial",
    "animate",
    "whileInView",
    "viewport",
    "variants",
    "transition",
    "exit",
  ]);
  const motion = new Proxy(
    {},
    {
      get:
        (_t, tag: string) =>
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ({ children, ...props }: any) =>
          R.createElement(
            tag,
            Object.fromEntries(
              Object.entries(props).filter(([k]) => !strip.has(k))
            ),
            children
          ),
    }
  );
  return { motion };
});

// The listing's visible cards are a client component with its own tests;
// here only the crawler index beside it matters.
jest.mock("@/app/blogs/BlogsContent", () => ({
  __esModule: true,
  default: () => null,
}));

import ContactContent from "@/app/contact/ContactContent";
import BlogPage from "@/app/blogs/page";

describe("contact form semantics", () => {
  it("states which fields are required, since the form is noValidate", () => {
    render(<ContactContent />);
    for (const id of ["fullName", "email", "subject", "message"]) {
      expect(document.getElementById(id)).toHaveAttribute(
        "aria-required",
        "true"
      );
    }
    expect(document.getElementById("phoneNumber")).not.toHaveAttribute(
      "aria-required"
    );
    expect(screen.getByText("Fields marked * are required.")).toBeVisible();
  });

  // WCAG 1.3.5 Identify Input Purpose.
  it("declares the autocomplete purpose of personal-data fields", () => {
    render(<ContactContent />);
    expect(document.getElementById("fullName")).toHaveAttribute(
      "autocomplete",
      "name"
    );
    expect(document.getElementById("email")).toHaveAttribute(
      "autocomplete",
      "email"
    );
    expect(document.getElementById("phoneNumber")).toHaveAttribute(
      "autocomplete",
      "tel"
    );
  });

  // text-red-500 is 3.76:1 on white; the error text uses the token that
  // __tests__/a11y-tokens.test.ts holds at 4.5:1 in both themes.
  it("renders errors in the contrast-checked token, linked to the field", async () => {
    render(<ContactContent />);
    fireEvent.click(screen.getByRole("button", { name: "Send Message" }));
    const error = await screen.findByText("Full name is required");
    expect(error).toHaveAttribute("id", "fullName-error");
    expect(error).toHaveClass("text-destructive-accent");
    expect(error.className).not.toMatch(/text-red-/);
    await waitFor(() =>
      expect(document.getElementById("fullName")).toHaveAttribute(
        "aria-describedby",
        "fullName-error"
      )
    );
  });
});

describe("/blogs crawler index", () => {
  it("keeps its visually hidden links out of the tab order", () => {
    const { container } = render(<BlogPage />);
    const nav = container.querySelector('nav[aria-label="All blog posts"]');
    expect(nav).not.toBeNull();
    expect(nav).toHaveClass("sr-only");
    const links = Array.from(nav!.querySelectorAll("a"));
    expect(links.length).toBeGreaterThan(0);
    for (const a of links) expect(a).toHaveAttribute("tabindex", "-1");
  });
});
