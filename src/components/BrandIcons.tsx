"use client";

import { CATEGORY_COLORS, type TransactionCategory } from "@/lib/hisaab-utils";

interface HisaabBoloLogoProps {
  size?: number;
  variant?: "dark" | "light";
  className?: string;
}

/**
 * Minimalist geometric mark: 3 vertical voice-wave bars subtly forming an "H"
 * inside a refined rounded squircle.
 */
export function HisaabBoloLogo({
  size = 32,
  variant = "dark",
  className = "",
}: HisaabBoloLogoProps) {
  const isDark = variant === "dark";
  const squircleFill = isDark ? "#1B1C20" : "#1D1D1F";
  const squircleStroke = isDark ? "#2E313A" : "#1D1D1F";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <rect
        x="1"
        y="1"
        width="34"
        height="34"
        rx="10.5"
        fill={squircleFill}
        stroke={squircleStroke}
        strokeWidth="1.25"
      />
      {/* Left H vertical wave bar */}
      <rect x="9.5" y="9" width="3.2" height="18" rx="1.6" fill="#F4F5F7" />
      {/* Center wave crossbar forming the H bridge */}
      <rect x="16.4" y="13" width="3.2" height="10" rx="1.6" fill="#10B981" />
      {/* Right H vertical wave bar */}
      <rect x="23.3" y="9" width="3.2" height="18" rx="1.6" fill="#F4F5F7" />
    </svg>
  );
}

interface CategoryIconProps {
  category: TransactionCategory;
  className?: string;
}

/**
 * Cohesive custom-crafted minimal SVG icon set (1.75px stroke, rounded caps).
 */
export function CategoryIcon({
  category,
  className = "h-4 w-4",
}: CategoryIconProps) {
  const common = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.75,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className,
    "aria-hidden": true as const,
  };

  switch (category) {
    case "Food":
      return (
        <svg {...common}>
          <path d="M4 13h16a7 7 0 0 1-7 7h-2a7 7 0 0 1-7-7Z" />
          <path d="M8 20h8" />
          <path d="M9 8.5c0-1 .8-1.5.8-2.5" />
          <path d="M12 8.5c0-1 .8-1.5.8-2.5" />
          <path d="M15 8.5c0-1 .8-1.5.8-2.5" />
        </svg>
      );
    case "Transport":
      return (
        <svg {...common}>
          <path d="M5 11.5 6.8 6.8A2 2 0 0 1 8.7 5.5h6.6a2 2 0 0 1 1.9 1.3L19 11.5" />
          <rect x="3.5" y="11.5" width="17" height="6" rx="2" />
          <path d="M7 17.5v1.5" />
          <path d="M17 17.5v1.5" />
          <path d="M7.5 14.5h.01" />
          <path d="M16.5 14.5h.01" />
        </svg>
      );
    case "Bills":
      return (
        <svg {...common}>
          <path d="M6 3.5h12v17l-2.5-1.5L13 20.5 10.5 19 8 20.5 6 19V3.5Z" />
          <path d="M9.5 8.5h5" />
          <path d="M9.5 12h5" />
          <path d="M9.5 15.5h3" />
        </svg>
      );
    case "Shopping":
      return (
        <svg {...common}>
          <path d="M5.5 8.5h13l-1 11a2 2 0 0 1-2 1.8h-7a2 2 0 0 1-2-1.8l-1-11Z" />
          <path d="M9 8.5V6.8a3 3 0 0 1 6 0v1.7" />
        </svg>
      );
    case "Education":
      return (
        <svg {...common}>
          <path d="M3.5 9.5 12 5.5l8.5 4L12 13.5 3.5 9.5Z" />
          <path d="M7 11.3v4.5c0 1.4 2.2 2.7 5 2.7s5-1.3 5-2.7v-4.5" />
          <path d="M20.5 10v4.5" />
        </svg>
      );
    case "Health":
      return (
        <svg {...common}>
          <rect x="4" y="4" width="16" height="16" rx="5" />
          <path d="M12 8.5v7" />
          <path d="M8.5 12h7" />
        </svg>
      );
    case "Entertainment":
      return (
        <svg {...common}>
          <rect x="3.5" y="5.5" width="17" height="13" rx="3.5" />
          <path d="m10.5 9.5 4.5 2.5-4.5 2.5v-5Z" />
        </svg>
      );
    case "Freelance/Income":
      return (
        <svg {...common}>
          <rect x="3.5" y="7.5" width="17" height="12" rx="2.5" />
          <path d="M9 7.5V5.8A1.8 1.8 0 0 1 10.8 4h2.4A1.8 1.8 0 0 1 15 5.8v1.7" />
          <path d="M3.5 12.5h17" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <rect x="4.5" y="4.5" width="6" height="6" rx="1.75" />
          <rect x="13.5" y="4.5" width="6" height="6" rx="1.75" />
          <rect x="4.5" y="13.5" width="6" height="6" rx="1.75" />
          <rect x="13.5" y="13.5" width="6" height="6" rx="1.75" />
        </svg>
      );
  }
}

interface CategoryBadgeProps {
  category: TransactionCategory;
  size?: "sm" | "md";
}

export function CategoryBadge({
  category,
  size = "md",
}: CategoryBadgeProps) {
  const color = CATEGORY_COLORS[category] ?? CATEGORY_COLORS.Other;
  const dims =
    size === "sm"
      ? "h-7 w-7 rounded-[9px]"
      : "h-9 w-9 rounded-[11px]";
  const iconDims = size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4";

  return (
    <div
      className={`flex shrink-0 items-center justify-center border ${dims}`}
      style={{
        backgroundColor: `${color}16`,
        borderColor: `${color}2E`,
        color,
      }}
    >
      <CategoryIcon category={category} className={iconDims} />
    </div>
  );
}
