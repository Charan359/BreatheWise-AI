import React from 'react';

interface WelcomeBannerProps {
  city: string;
  headline?: string;
  subtitle?: string;
}

export const WelcomeBanner: React.FC<WelcomeBannerProps> = ({
  city,
  headline,
  subtitle = 'Stay informed. Breathe healthier.',
}) => {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-white/80 via-[#E7F0F9] to-[#D6E7F6] dark:from-slate-900 dark:via-slate-900/95 dark:to-slate-800/90 px-5 py-4 sm:px-6 sm:py-5 border border-slate-200/70 dark:border-slate-800">
      <div className="relative z-10 max-w-2xl">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {headline || `Air Quality in ${city}`}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{subtitle}</p>
      </div>

      {/* Subtle City Landmark Skyline Silhouette */}
      <svg
        viewBox="0 0 360 110"
        className="pointer-events-none absolute bottom-0 right-0 hidden md:block h-full w-80 opacity-65 dark:opacity-25"
        preserveAspectRatio="xMaxYMax slice"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="skylineGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#94B8D8" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#648CB4" stopOpacity="0.65" />
          </linearGradient>
        </defs>
        <rect x="30" y="55" width="22" height="55" fill="#B6CEE6" opacity="0.5" rx="2" />
        <rect x="60" y="42" width="26" height="68" fill="#A5C2E0" opacity="0.55" rx="2" />
        <rect x="295" y="48" width="24" height="62" fill="#A5C2E0" opacity="0.55" rx="2" />
        <rect x="325" y="60" width="22" height="50" fill="#B6CEE6" opacity="0.5" rx="2" />
        <rect x="108" y="62" width="165" height="48" fill="url(#skylineGrad)" rx="2" />
        <rect x="135" y="48" width="110" height="16" fill="url(#skylineGrad)" />
        <path d="M168 48 C168 20, 212 20, 212 48 Z" fill="#8FB4D6" opacity="0.7" />
        <rect x="188" y="14" width="4" height="10" fill="#7CA3C8" />
        <path d="M124 62 C124 46, 146 46, 146 62 Z" fill="#9BBCE0" opacity="0.65" />
        <path d="M234 62 C234 46, 256 46, 256 62 Z" fill="#9BBCE0" opacity="0.65" />
        <g fill="#E2EEF9" opacity="0.75">
          <rect x="122" y="72" width="5" height="30" />
          <rect x="142" y="72" width="5" height="30" />
          <rect x="162" y="72" width="5" height="30" />
          <rect x="182" y="72" width="5" height="30" />
          <rect x="202" y="72" width="5" height="30" />
          <rect x="222" y="72" width="5" height="30" />
          <rect x="242" y="72" width="5" height="30" />
        </g>
        <circle cx="95" cy="100" r="14" fill="#6BA38F" opacity="0.45" />
        <circle cx="112" cy="104" r="11" fill="#5B9580" opacity="0.45" />
        <circle cx="272" cy="102" r="13" fill="#6BA38F" opacity="0.45" />
        <circle cx="290" cy="106" r="10" fill="#5B9580" opacity="0.45" />
      </svg>
    </div>
  );
};
