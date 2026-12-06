export { metadata } from "./metadata";
import { PortfolioContent } from "./PortfolioContent";
import { SITE_URL } from "@/lib/blog-constants";
import { projects, sideProjects } from "@/constants/projects";
import { portfolioFaq, faqToSchema } from "@/lib/faq-data";
import { FAQSection } from "@/components/FAQSection";

const portfolioSchema = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  "@id": `${SITE_URL}/portfolio`,
  url: `${SITE_URL}/portfolio`,
  name: "Portfolio — Shailesh Chaudhari",
  description:
    "Backend, AI-agent and real-time projects by Shailesh Chaudhari, with the architecture and the bugs written up, plus two Chrome extensions shipped at ContextQA.",
  breadcrumb: {
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      {
        "@type": "ListItem",
        position: 2,
        name: "Portfolio",
        item: `${SITE_URL}/portfolio`,
      },
    ],
  },
  hasPart: projects.map((p) => ({
    "@type": "SoftwareApplication",
    name: p.title,
    description: p.description,
    url: p.live ?? `${SITE_URL}/portfolio/${p.id}`,
    applicationCategory: "WebApplication",
    operatingSystem: "Web",
    // Excluded when private — see the note in [id]/page.tsx.
    ...(p.github && !p.githubPrivate ? { codeRepository: p.github } : {}),
    author: { "@id": `${SITE_URL}/#person` },
  })),
};

const faqItems = portfolioFaq(sideProjects.length);

export default function Projects() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(portfolioSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(faqToSchema(faqItems)),
        }}
      />
      <PortfolioContent />
      <FAQSection
        title="Questions about these projects"
        description="Quick answers to what most recruiters and engineering managers ask first."
        items={faqItems}
      />
    </>
  );
}
