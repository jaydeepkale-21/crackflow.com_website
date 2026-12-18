import { useEffect } from "react";
import { getRouteMeta } from "./routeMeta";

function upsertMeta(attrName: "name" | "property", attrValue: string, content: string) {
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function upsertCanonical(href: string) {
  let link = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement("link");
    link.setAttribute("rel", "canonical");
    document.head.appendChild(link);
  }
  link.setAttribute("href", href);
}

function upsertJsonLd(schemaKey: string, payload: object | null) {
  const existing = document.head.querySelector(`script[data-seo-schema="${schemaKey}"]`);
  if (!payload) {
    if (existing) existing.remove();
    return;
  }
  const json = JSON.stringify(payload);
  if (existing) {
    existing.textContent = json;
  } else {
    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.setAttribute("data-seo-schema", schemaKey);
    script.textContent = json;
    document.head.appendChild(script);
  }
}

export function useDocumentMeta(pathname: string) {
  useEffect(() => {
    if (typeof document === "undefined") return;
    const meta = getRouteMeta(pathname);

    document.title = meta.title;
    upsertMeta("name", "description", meta.description);
    upsertMeta("name", "robots", meta.robots);
    upsertCanonical(meta.canonical);

    upsertMeta("property", "og:title", meta.ogTitle);
    upsertMeta("property", "og:description", meta.ogDescription);
    upsertMeta("property", "og:url", meta.canonical);

    upsertMeta("name", "twitter:title", meta.ogTitle);
    upsertMeta("name", "twitter:description", meta.ogDescription);
    upsertMeta("name", "twitter:url", meta.canonical);

    if (meta.path === "/404") {
      upsertJsonLd("webpage", null);
      upsertJsonLd("breadcrumb", null);
      return;
    }

    upsertJsonLd("webpage", {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "@id": `${meta.canonical}#webpage`,
      url: meta.canonical,
      name: meta.title,
      description: meta.description,
      isPartOf: { "@id": "https://crackflow.com/#website" },
    });

    if (!meta.isHome) {
      upsertJsonLd("breadcrumb", {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: "https://crackflow.com/",
          },
          {
            "@type": "ListItem",
            position: 2,
            name: meta.breadcrumbName,
            item: meta.canonical,
          },
        ],
      });
    } else {
      upsertJsonLd("breadcrumb", null);
    }
  }, [pathname]);
}
