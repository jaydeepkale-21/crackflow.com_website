export interface RouteMeta {
  path: string;
  title: string;
  description: string;
  canonical: string;
  robots: string;
  ogTitle: string;
  ogDescription: string;
  breadcrumbName: string;
  isHome?: boolean;
}

import { SEO_PAGES } from "../../data/seoPages";

const SITE_URL = "https://crackflow.com";

const DYNAMIC_SEO_META: Record<string, RouteMeta> = Object.fromEntries(
  SEO_PAGES.map((p) => [
    p.path,
    {
      path: p.path,
      title: p.seoTitle,
      description: p.description,
      canonical: `${SITE_URL}${p.path}`,
      robots: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
      ogTitle: p.ogTitle,
      ogDescription: p.ogDescription,
      breadcrumbName: p.breadcrumbName,
    },
  ])
);

export const ROUTE_META: Record<string, RouteMeta> = {
  "/": {
    path: "/",
    title:
      "CrackFlow — AI Copilot for Real-Time Interviews | Live Technical & Behavioral Interview Assistant",
    description:
      "CrackFlow is a native Windows desktop AI interview assistant for real-time technical, coding, and behavioral interviews. Get live speech transcription, structured answers, and resume-grounded guidance in a private overlay.",
    canonical: `${SITE_URL}/`,
    robots: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
    ogTitle: "CrackFlow — AI Copilot for Real-Time Interviews",
    ogDescription:
      "Native Windows desktop AI interview copilot. Real-time speech recognition, live coding & system design help, and resume grounding in a private overlay.",
    breadcrumbName: "Home",
    isHome: true,
  },
  "/pricing": {
    path: "/pricing",
    title: "Pricing & Plans (INR) | CrackFlow AI Interview Assistant",
    description:
      "Explore CrackFlow pricing in INR: flexible 1 Hour (₹199), 6 Hours (₹499), and 24 Hours (₹999) interview packs plus Unlimited Monthly (₹999/mo) and Yearly Pass (₹4,999/yr) plans.",
    canonical: `${SITE_URL}/pricing`,
    robots: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
    ogTitle: "CrackFlow Pricing — Flexible Interview Hour Packs & Unlimited Plans",
    ogDescription:
      "Transparent INR pricing for CrackFlow Windows desktop AI interview copilot. Start with 1 Hour (₹199) or go Unlimited.",
    breadcrumbName: "Pricing",
  },
  "/about": {
    path: "/about",
    title: "About CrackFlow | Native Desktop AI Interview Copilot Architecture",
    description:
      "Learn how CrackFlow works, its native Windows desktop overlay architecture, real-time speech transcription, resume context grounding, ethical use standards, and verified operator details.",
    canonical: `${SITE_URL}/about`,
    robots: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
    ogTitle: "About CrackFlow — Architecture, Mission & Operator Transparency",
    ogDescription:
      "Discover how CrackFlow combines real-time speech-to-text, resume context grounding, and a private Windows overlay.",
    breadcrumbName: "About Us",
  },
  "/contact": {
    path: "/contact",
    title: "Contact CrackFlow Support | Help, Billing & Merchant Details",
    description:
      "Contact CrackFlow customer support at support@crackflow.com or +91 9699614146 for technical assistance, subscription inquiries, and billing support.",
    canonical: `${SITE_URL}/contact`,
    robots: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
    ogTitle: "Contact CrackFlow Support",
    ogDescription:
      "Direct support email (support@crackflow.com), helpline, and registered operator details for CrackFlow.",
    breadcrumbName: "Contact Us",
  },
  "/privacy-policy": {
    path: "/privacy-policy",
    title: "Privacy Policy | CrackFlow",
    description:
      "Read CrackFlow's Privacy Policy covering transient audio and speech-to-text processing, resume context handling, TLS encryption, and account deletion rights.",
    canonical: `${SITE_URL}/privacy-policy`,
    robots: "index, follow",
    ogTitle: "CrackFlow Privacy Policy",
    ogDescription:
      "How CrackFlow handles account data, transient live audio transcription, and AI context files.",
    breadcrumbName: "Privacy Policy",
  },
  "/terms-and-conditions": {
    path: "/terms-and-conditions",
    title: "Terms & Conditions | CrackFlow",
    description:
      "Review CrackFlow's Terms & Conditions governing software licensing, acceptable and ethical usage, INR billing, cancellations, and user responsibilities.",
    canonical: `${SITE_URL}/terms-and-conditions`,
    robots: "index, follow",
    ogTitle: "CrackFlow Terms & Conditions",
    ogDescription:
      "Standard terms governing access, licensing, and ethical usage of CrackFlow.",
    breadcrumbName: "Terms & Conditions",
  },
  "/refund-policy": {
    path: "/refund-policy",
    title: "Cancellation & Refund Policy | CrackFlow",
    description:
      "Understand CrackFlow's 7-day refund eligibility rules, subscription cancellation terms, duplicate payment resolution, and Razorpay settlement timelines.",
    canonical: `${SITE_URL}/refund-policy`,
    robots: "index, follow",
    ogTitle: "CrackFlow Cancellation & Refund Policy",
    ogDescription:
      "Clear refund eligibility conditions and anytime subscription cancellation terms for CrackFlow.",
    breadcrumbName: "Refund Policy",
  },
  "/shipping-policy": {
    path: "/shipping-policy",
    title: "Digital Delivery Policy | CrackFlow",
    description:
      "Learn how CrackFlow electronically provisions subscription entitlements and delivers the Windows desktop installer immediately after payment confirmation.",
    canonical: `${SITE_URL}/shipping-policy`,
    robots: "index, follow",
    ogTitle: "CrackFlow Digital Delivery Policy",
    ogDescription:
      "Instant digital entitlement provisioning and desktop software download details.",
    breadcrumbName: "Digital Delivery Policy",
  },
  "/404": {
    path: "/404",
    title: "Page Not Found (404) | CrackFlow",
    description: "The requested CrackFlow page could not be found.",
    canonical: `${SITE_URL}/`,
    robots: "noindex, nofollow",
    ogTitle: "Page Not Found | CrackFlow",
    ogDescription: "The requested CrackFlow page could not be found.",
    breadcrumbName: "Not Found",
  },
  "/admin": {
    path: "/admin",
    title: "Admin Console | CrackFlow",
    description: "Protected CrackFlow administrative operations and analytics dashboard.",
    canonical: `${SITE_URL}/admin`,
    robots: "noindex, nofollow",
    ogTitle: "CrackFlow Admin Console",
    ogDescription: "Protected CrackFlow administrative operations and analytics dashboard.",
    breadcrumbName: "Admin",
  },
};

export function getRouteMeta(pathname: string): RouteMeta {
  const normalized = pathname !== "/" ? pathname.replace(/\/+$/, "") : "/";
  return ROUTE_META[normalized] || DYNAMIC_SEO_META[normalized] || ROUTE_META["/404"];
}
