import React from "react";

export type PlatformName =
  | "Zoom"
  | "Google Meet"
  | "Microsoft Teams"
  | "Webex"
  | "HackerRank"
  | "LeetCode"
  | "CodeSignal"
  | "CoderPad";

interface PlatformLogoProps {
  name: string;
  size?: number;
}

/**
 * Crisp vector brand marks for supported video conferencing and coding platforms.
 */
export const PlatformLogo: React.FC<PlatformLogoProps> = ({ name, size = 20 }) => {
  switch (name) {
    case "Zoom":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
          <rect width="24" height="24" rx="6" fill="#0B5CFF" />
          <path
            d="M5.5 8.5C5.5 7.95 5.95 7.5 6.5 7.5H13C14.1 7.5 15 8.4 15 9.5V15.5C15 16.05 14.55 16.5 14 16.5H7.5C6.4 16.5 5.5 15.6 5.5 14.5V8.5Z"
            fill="#FFFFFF"
          />
          <path d="M16 10.3L19.2 8.2C19.6 7.94 20 8.22 20 8.7V15.3C20 15.78 19.6 16.06 19.2 15.8L16 13.7V10.3Z" fill="#FFFFFF" />
        </svg>
      );

    case "Google Meet":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
          <rect width="24" height="24" rx="6" fill="#FFFFFF" stroke="#E5E7EB" />
          <path d="M5.5 8.5L8.5 5.5H13.5V10.5H5.5V8.5Z" fill="#FFBA00" />
          <path d="M5.5 10.5H10.5V13.5H5.5V10.5Z" fill="#0066DA" />
          <path d="M5.5 13.5H13.5V18.5H7.5C6.4 18.5 5.5 17.6 5.5 16.5V13.5Z" fill="#00AC47" />
          <path d="M13.5 5.5H14.5C15.6 5.5 16.5 6.4 16.5 7.5V16.5C16.5 17.6 15.6 18.5 14.5 18.5H13.5V5.5Z" fill="#00832D" />
          <path d="M8.5 5.5L5.5 8.5H8.5V5.5Z" fill="#EA4335" />
          <path d="M16.5 9.8L19.5 7.3C19.85 7.02 20.3 7.27 20.3 7.72V16.28C20.3 16.73 19.85 16.98 19.5 16.7L16.5 14.2V9.8Z" fill="#00AC47" />
        </svg>
      );

    case "Microsoft Teams":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
          <rect width="24" height="24" rx="6" fill="#FFFFFF" stroke="#E5E7EB" />
          <circle cx="16.5" cy="7.5" r="2" fill="#7B83EB" />
          <path d="M14.5 10.5H18.5C19.33 10.5 20 11.17 20 12V15.5C20 16.6 19.1 17.5 18 17.5H15.5V10.5H14.5Z" fill="#5059C9" />
          <circle cx="12.5" cy="6.8" r="2.2" fill="#5059C9" />
          <rect x="4" y="8" width="10" height="10" rx="2.2" fill="#4B53BC" />
          <path d="M7 10.6H11V11.8H9.65V15.6H8.35V11.8H7V10.6Z" fill="#FFFFFF" />
        </svg>
      );

    case "Webex":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
          <rect width="24" height="24" rx="6" fill="#0D1117" />
          <path
            d="M5.2 12C5.2 8.9 7.7 6.4 10.8 6.4C12.7 6.4 14.4 7.4 15.4 8.9"
            stroke="#00BCEB"
            strokeWidth="2.4"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M18.8 12C18.8 15.1 16.3 17.6 13.2 17.6C11.3 17.6 9.6 16.6 8.6 15.1"
            stroke="#6CC04A"
            strokeWidth="2.4"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      );

    case "HackerRank":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
          <path
            d="M12 2L20.5 6.9V17.1L12 22L3.5 17.1V6.9L12 2Z"
            fill="#1BA94C"
          />
          <path
            d="M8 7.5H10V11H13.8V7.5H15.8V16.5H13.8V12.8H10V16.5H8V7.5Z"
            fill="#FFFFFF"
          />
          <rect x="13.8" y="14.5" width="3.2" height="2" fill="#00EA64" />
        </svg>
      );

    case "LeetCode":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
          <rect width="24" height="24" rx="6" fill="#1E1E1E" />
          <path
            d="M13.8 5.8L8.4 11.2C7.6 12 7.6 13.3 8.4 14.1L13.2 18.9C14 19.7 15.3 19.7 16.1 18.9L17.4 17.6"
            stroke="#FFA116"
            strokeWidth="2.2"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M12.2 12.6H18.2"
            stroke="#B3B3B3"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <path
            d="M10.4 9.2L13.8 5.8"
            stroke="#E5E7EB"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      );

    case "CodeSignal":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
          <rect width="24" height="24" rx="6" fill="#0A192F" />
          <path
            d="M6.5 14.5C7.6 11.2 9.4 9.5 12 9.5C14.6 9.5 16.4 11.2 17.5 14.5"
            stroke="#3B82F6"
            strokeWidth="2.2"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M9.2 14.8C9.8 13.1 10.8 12.2 12 12.2C13.2 12.2 14.2 13.1 14.8 14.8"
            stroke="#60A5FA"
            strokeWidth="2.2"
            strokeLinecap="round"
            fill="none"
          />
          <circle cx="12" cy="16.5" r="1.4" fill="#F5C518" />
        </svg>
      );

    case "CoderPad":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
          <rect width="24" height="24" rx="6" fill="#312E81" />
          <path
            d="M7 9L10.5 12L7 15"
            stroke="#34D399"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          <path
            d="M12.5 15H17"
            stroke="#FFFFFF"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        </svg>
      );

    default:
      return null;
  }
};
