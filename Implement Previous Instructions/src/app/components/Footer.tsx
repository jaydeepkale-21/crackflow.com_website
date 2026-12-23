import React from "react";
import { Link } from "react-router";
import { ExternalLink } from "lucide-react";
import { BUSINESS_CONFIG } from "../../config/business";
import { BrandLogo } from "./BrandLogo";

interface FooterProps {
  darkMode?: boolean;
}

export function Footer({ darkMode = false }: FooterProps) {
  const currentYear = BUSINESS_CONFIG.copyrightYear || 2026;

  const footerGroups: Array<{
    heading: string;
    links: Array<{ label: string; href: string; isAnchor?: boolean; isExternal?: boolean }>;
  }> = [
    {
      heading: "Product & Plans",
      links: [
        { label: "Features", href: "/features" },
        { label: "Download (Windows)", href: "/download" },
        { label: "Pricing Details", href: "/pricing" },
        { label: "AI Coding Assistant", href: "/ai-coding-interview-assistant" },
        { label: "Real-Time Copilot", href: "/real-time-interview-copilot" },
      ],
    },
    {
      heading: "Guides & Compare",
      links: [
        { label: "Interview Guides", href: "/guides" },
        { label: "How to Use AI Live", href: "/guides/how-to-use-ai-in-real-time-interview" },
        { label: "CrackFlow vs Parakeet AI", href: "/compare/crackflow-vs-parakeet-ai" },
        { label: "CrackFlow vs Final Round AI", href: "/compare/crackflow-vs-final-round-ai" },
      ],
    },
    {
      heading: "Legal & Support",
      links: [
        { label: "About Us", href: "/about" },
        { label: "Contact Us", href: "/contact" },
        { label: "Privacy Policy", href: "/privacy-policy" },
        { label: "Terms & Conditions", href: "/terms-and-conditions" },
        { label: "Refund Policy", href: "/refund-policy" },
        { label: "Digital Delivery Policy", href: "/shipping-policy" },
      ],
    },
  ];

  const textPrimary = darkMode ? "text-[#F4F4F5]" : "text-[#171A1F]";
  const textSecondary = darkMode ? "text-[#A1AAB8]" : "text-[#59616D]";
  const borderCol = darkMode ? "border-[#2E333C]" : "border-[#E5E7EB]";
  const bgCol = darkMode ? "bg-[#14171D]" : "bg-white";
  const linkColor = darkMode ? "text-[#F5C518] hover:underline" : "text-blue-700 hover:underline";

  return (
    <footer
      className={`py-14 md:py-16 px-5 md:px-10 border-t ${borderCol} ${bgCol} ${textPrimary} transition-colors duration-200`}
      style={{ fontFamily: "Manrope, sans-serif" }}
    >
      <div className="max-w-[1380px] mx-auto">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-8 mb-12">
          {/* Brand Column */}
          <div className="sm:col-span-2 md:col-span-2 space-y-4">
            <Link to="/" className="inline-flex items-center text-inherit no-underline" aria-label="CrackFlow home">
              <BrandLogo
                height={36}
                className={darkMode ? "bg-white/95 px-2.5 py-1 rounded-xl" : ""}
              />
            </Link>

            <p className={`text-xs md:text-sm ${textSecondary} max-w-sm leading-relaxed`}>
              Native Windows desktop AI copilot for real-time interview thought organization, speech-to-text assistance, and live coding guidance.
            </p>

            <div className={`pt-1 text-xs ${textSecondary} space-y-1`}>
              <div>
                Operator: <span className={`font-semibold ${textPrimary} font-mono`}>{BUSINESS_CONFIG.legalBusinessName}</span>
              </div>
              <div>
                Support:{" "}
                <a href={`mailto:${BUSINESS_CONFIG.supportEmail}`} className={`${linkColor} font-mono`}>
                  {BUSINESS_CONFIG.supportEmail}
                </a>
              </div>
              <div>
                Official Website:{" "}
                <a href={BUSINESS_CONFIG.websiteUrl} className={`${linkColor} font-mono`}>
                  {BUSINESS_CONFIG.websiteUrl}
                </a>
              </div>
            </div>
          </div>

          {/* Nav Columns */}
          {footerGroups.map((group) => (
            <div key={group.heading} className="space-y-3">
              <p className={`text-xs font-bold uppercase tracking-wider ${textPrimary}`}>
                {group.heading}
              </p>
              <ul className="space-y-2 text-xs md:text-sm list-none p-0 m-0">
                {group.links.map((link) => (
                  <li key={link.label}>
                    {link.isExternal ? (
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${textSecondary} hover:${textPrimary} transition-colors inline-flex items-center gap-1 no-underline`}
                      >
                        <span>{link.label}</span>
                        <ExternalLink size={11} className="opacity-70" />
                      </a>
                    ) : link.isAnchor ? (
                      <a
                        href={link.href}
                        className={`${textSecondary} hover:${textPrimary} transition-colors no-underline`}
                      >
                        {link.label}
                      </a>
                    ) : (
                      <Link
                        to={link.href}
                        className={`${textSecondary} hover:${textPrimary} transition-colors no-underline font-medium`}
                      >
                        {link.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom Bar */}
        <div className={`flex flex-col md:flex-row items-center justify-between gap-4 pt-8 border-t ${borderCol} text-xs ${textSecondary}`}>
          <div>
            © {currentYear} CrackFlow. All rights reserved.
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 text-[11px]">
            <span>Digital SaaS &amp; Desktop Software</span>
            <span>•</span>
            <span>Payment Provider: {BUSINESS_CONFIG.paymentProviderName}</span>
            <span>•</span>
            <Link to="/shipping-policy" className={`hover:underline ${textSecondary}`}>
              Digital Delivery Only
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
