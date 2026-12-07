import React from "react";

interface BrandLogoProps {
  height?: number;
  className?: string;
  alt?: string;
}

/**
 * Full horizontal CrackFlow brand logo (Gold interview mark + Charcoal wordmark).
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  height = 34,
  className = "",
  alt = "CrackFlow",
}) => {
  return (
    <img
      src="/assets/brand/crackflow-logo.webp"
      onError={(e) => {
        const img = e.currentTarget;
        if (!img.dataset.fallback) {
          img.dataset.fallback = "1";
          img.src = "/crackflow-logo.webp";
        }
      }}
      alt={alt}
      style={{ height, width: "auto" }}
      className={`object-contain select-none ${className}`}
    />
  );
};

interface BrandMarkProps {
  size?: number;
  variant?: "app" | "gold";
  className?: string;
  alt?: string;
}

/**
 * Compact CrackFlow icon mark:
 * - "app": Navy & Champagne Gold rounded app icon (for light & dark badges/modals)
 * - "gold": Transparent gold interview icon (for dark overlays & headers)
 */
export const BrandMark: React.FC<BrandMarkProps> = ({
  size = 24,
  variant = "app",
  className = "",
  alt = "CrackFlow",
}) => {
  const primarySrc =
    variant === "gold"
      ? "/assets/brand/crackflow-icon.webp"
      : "/assets/brand/crackflow-app-icon.webp";
  const fallbackSrc =
    variant === "gold" ? "/crackflow-toolbar.png" : "/logo.png";

  return (
    <img
      src={primarySrc}
      onError={(e) => {
        const img = e.currentTarget;
        if (!img.dataset.fallback) {
          img.dataset.fallback = "1";
          img.src = fallbackSrc;
        }
      }}
      alt={alt}
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`object-contain select-none shrink-0 ${className}`}
    />
  );
};
