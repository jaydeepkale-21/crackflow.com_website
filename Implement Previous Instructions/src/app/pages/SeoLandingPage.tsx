import React from "react";
import { Link } from "react-router";
import { ArrowRight, CheckCircle2, HelpCircle } from "lucide-react";
import { LegalLayout } from "../components/legal/LegalLayout";
import { SEO_PAGES_BY_PATH } from "../../data/seoPages";

interface SeoLandingPageProps {
  path: string;
}

export const SeoLandingPage: React.FC<SeoLandingPageProps> = ({ path }) => {
  const page = SEO_PAGES_BY_PATH[path];
  if (!page) return null;

  return (
    <LegalLayout
      title={page.title}
      subtitle={page.subtitle}
      badge={page.badge}
      lastUpdated={page.lastUpdated}
    >
      <div className="space-y-8 text-sm md:text-base text-[#171A1F]">
        {/* Hero CTAs */}
        <div className="flex flex-wrap items-center gap-3 pb-2">
          <Link
            to={page.primaryCtaHref}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-bold text-xs md:text-sm bg-[#F5C518] text-[#171A1F] hover:bg-[#FFD84A] transition-colors no-underline shadow-sm"
          >
            <span>{page.primaryCtaLabel}</span>
            <ArrowRight size={15} />
          </Link>
          {page.secondaryCtaLabel && page.secondaryCtaHref && (
            <Link
              to={page.secondaryCtaHref}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-semibold text-xs md:text-sm bg-white border border-[#E5E7EB] text-[#171A1F] hover:bg-[#FAFAF8] transition-colors no-underline"
            >
              <span>{page.secondaryCtaLabel}</span>
            </Link>
          )}
        </div>

        {/* Content Sections */}
        {page.sections.map((section) => (
          <section key={section.heading} className="space-y-3">
            <h2 className="text-xl md:text-2xl font-bold tracking-tight text-[#171A1F] border-b pb-2 border-[#E5E7EB]">
              {section.heading}
            </h2>
            {section.paragraphs?.map((para, idx) => (
              <p key={idx} className="leading-relaxed text-[#59616D]">
                {para}
              </p>
            ))}
            {section.bullets && section.bullets.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                {section.bullets.map((item) => (
                  <div
                    key={item.title}
                    className="p-4 rounded-xl border border-[#E5E7EB] bg-[#FAFAF8] space-y-1.5"
                  >
                    <div className="flex items-center gap-2 font-bold text-[#171A1F] text-sm">
                      <CheckCircle2 size={16} className="text-[#F5C518] shrink-0" />
                      <span>{item.title}</span>
                    </div>
                    <p className="text-xs md:text-sm text-[#59616D] leading-relaxed m-0">
                      {item.body}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        ))}

        {/* Comparison Table */}
        {page.comparison && (
          <section className="space-y-3">
            <h2 className="text-xl md:text-2xl font-bold tracking-tight text-[#171A1F] border-b pb-2 border-[#E5E7EB]">
              Side-by-Side Comparison: CrackFlow vs {page.comparison.competitorName}
            </h2>
            <div className="overflow-x-auto rounded-2xl border border-[#E5E7EB]">
              <table className="w-full text-left border-collapse text-xs md:text-sm">
                <thead className="bg-[#FAFAF8] border-b border-[#E5E7EB]">
                  <tr>
                    <th className="p-3.5 font-bold text-[#171A1F]">Feature</th>
                    <th className="p-3.5 font-bold text-[#171A1F]">CrackFlow</th>
                    <th className="p-3.5 font-bold text-[#59616D]">{page.comparison.competitorName}</th>
                  </tr>
                </thead>
                <tbody>
                  {page.comparison.rows.map((row) => (
                    <tr key={row.feature} className="border-b last:border-b-0 border-[#E5E7EB]">
                      <td className="p-3.5 font-semibold text-[#171A1F]">{row.feature}</td>
                      <td className="p-3.5 text-[#171A1F] bg-[#F5C518]/10 font-medium">{row.crackflow}</td>
                      <td className="p-3.5 text-[#59616D]">{row.competitor}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-[#59616D] italic">{page.comparison.summaryNote}</p>
          </section>
        )}

        {/* FAQs */}
        {page.faqs.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-xl md:text-2xl font-bold tracking-tight text-[#171A1F] border-b pb-2 border-[#E5E7EB] flex items-center gap-2">
              <HelpCircle size={20} className="text-[#F5C518]" />
              <span>Frequently Asked Questions</span>
            </h2>
            <div className="space-y-3">
              {page.faqs.map((faq) => (
                <div key={faq.q} className="p-4 rounded-xl border border-[#E5E7EB] bg-[#FAFAF8] space-y-1.5">
                  <h3 className="text-sm md:text-base font-bold text-[#171A1F] m-0">{faq.q}</h3>
                  <p className="text-xs md:text-sm text-[#59616D] leading-relaxed m-0">{faq.a}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Related Internal Links */}
        {page.relatedLinks.length > 0 && (
          <section className="space-y-3 pt-2">
            <h2 className="text-lg md:text-xl font-bold tracking-tight text-[#171A1F] border-b pb-2 border-[#E5E7EB]">
              Related Pages &amp; Guides
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {page.relatedLinks.map((link) => (
                <Link
                  key={link.href}
                  to={link.href}
                  className="block p-4 rounded-xl border border-[#E5E7EB] bg-white hover:border-[#F5C518] transition-colors no-underline"
                >
                  <div className="font-bold text-sm text-[#171A1F] flex items-center justify-between gap-2">
                    <span>{link.label}</span>
                    <ArrowRight size={14} className="text-[#F5C518]" />
                  </div>
                  <p className="text-xs text-[#59616D] mt-1 mb-0 leading-relaxed">{link.description}</p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </LegalLayout>
  );
};
