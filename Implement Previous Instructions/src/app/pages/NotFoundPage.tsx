import React from "react";
import { Link } from "react-router";
import { ArrowLeft, Compass, HelpCircle } from "lucide-react";
import { BrandLogo } from "../components/BrandLogo";
import { Footer } from "../components/Footer";
import { useDocumentMeta } from "../seo/useDocumentMeta";

export function NotFoundPage() {
  useDocumentMeta("/404");

  return (
    <div className="min-h-screen bg-[#FAFAF8] text-[#171A1F] flex flex-col font-['Manrope',sans-serif]">
      <header className="bg-white border-b border-[#E5E7EB]">
        <div className="max-w-[1380px] mx-auto px-4 md:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center no-underline" aria-label="CrackFlow home">
            <BrandLogo height={32} priority />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#171A1F] hover:text-[#8A6500] no-underline"
          >
            <ArrowLeft size={15} />
            <span>Back to Home</span>
          </Link>
        </div>
      </header>

      <main id="main-content" className="flex-1 flex items-center justify-center px-5 py-20">
        <div className="max-w-lg w-full bg-white border border-[#E5E7EB] rounded-3xl p-8 md:p-10 text-center shadow-sm space-y-5">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-[#F5C518]/20 text-[#6E5200] border border-[#F5C518]/40">
            <Compass size={14} />
            <span>404 — Page Not Found</span>
          </div>

          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-[#171A1F]">
            We couldn&apos;t find that page
          </h1>

          <p className="text-sm md:text-base text-[#59616D] leading-relaxed">
            The URL you requested may have moved or does not exist. Explore CrackFlow&apos;s main sections below.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full font-bold text-sm bg-[#F5C518] hover:bg-[#FFD84A] text-[#171A1F] no-underline transition-colors"
            >
              Go to Homepage
            </Link>
            <Link
              to="/pricing"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full font-semibold text-sm bg-white border border-[#E5E7EB] hover:bg-[#F4F4F0] text-[#171A1F] no-underline transition-colors"
            >
              View Pricing
            </Link>
          </div>

          <div className="pt-4 border-t border-[#E5E7EB] flex flex-wrap items-center justify-center gap-4 text-xs text-[#59616D]">
            <Link to="/about" className="hover:underline text-[#59616D]">About CrackFlow</Link>
            <span>•</span>
            <Link to="/contact" className="hover:underline text-[#59616D] inline-flex items-center gap-1">
              <HelpCircle size={12} /> Contact Support
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
