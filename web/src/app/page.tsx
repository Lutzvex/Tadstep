import { LandingPage } from "@/components/LandingPage";
import { landingCopy } from "@/content/landingCopy";
import {
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
} from "@/lib/siteConfig";

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: SITE_URL,
      logo: `${SITE_URL}/tadstep-logo.png`,
      email: landingCopy.closingAndFooter.supportEmail,
      contactPoint: [
        {
          "@type": "ContactPoint",
          email: landingCopy.closingAndFooter.supportEmail,
          contactType: "customer support",
        },
      ],
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE_URL}/#app`,
      name: SITE_NAME,
      applicationCategory: "ProductivityApplication",
      operatingSystem: "Android",
      description: SITE_DESCRIPTION,
      url: SITE_URL,
      image: `${SITE_URL}/opengraph-image`,
      publisher: {
        "@id": `${SITE_URL}/#organization`,
      },
      offers: [
        {
          "@type": "Offer",
          name: "Tadstep Pro Annual (after 14-day free trial)",
          price: "29.99",
          priceCurrency: "USD",
          availability: "https://schema.org/PreOrder",
          description:
            "Starts with a 14-day free trial and Day 12 reminder, then US$29.99 per year.",
        },
        {
          "@type": "Offer",
          name: "Tadstep Pro Monthly (after 14-day free trial)",
          price: "4.99",
          priceCurrency: "USD",
          availability: "https://schema.org/PreOrder",
          description:
            "Starts with a 14-day free trial and Day 12 reminder, then US$4.99 per month.",
        },
      ],
    },
    {
      "@type": "FAQPage",
      "@id": `${SITE_URL}/#faq`,
      mainEntity: landingCopy.pricingAndFaq.faqs.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: faq.answer,
        },
      })),
    },
  ],
};

const serializedJsonLd = JSON.stringify(structuredData).replace(
  /</g,
  "\\u003c"
);

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializedJsonLd }}
      />
      <LandingPage />
    </>
  );
}
