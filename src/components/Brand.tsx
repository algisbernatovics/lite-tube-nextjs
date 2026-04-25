"use client";

import Link from 'next/link';

type BrandProps = {
  onClick?: () => void;
  compact?: boolean;
};

export default function Brand({ onClick, compact = false }: BrandProps) {
  return (
    <Link
      href="/"
      onClick={onClick}
      className={`flex items-center gap-3 transition-opacity hover:opacity-90 ${compact ? 'gap-2.5' : ''}`}
      aria-label="LiteTube home"
    >
      <span
        className={`relative flex items-center justify-center overflow-hidden rounded-2xl bg-primary shadow-[0_8px_24px_rgba(255,42,42,0.28)] ${
          compact ? 'h-9 w-9' : 'h-10 w-10'
        }`}
      >
        <span className="absolute inset-[2px] rounded-[14px] bg-[linear-gradient(145deg,#ff6a4d_0%,#ff2a2a_55%,#b70f21_100%)]" />
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className={`relative z-10 text-white ${compact ? 'h-4.5 w-4.5' : 'h-5 w-5'}`}
          fill="none"
        >
          <path
            d="M7 8.4C7 7.63 7.84 7.15 8.5 7.54L15.22 11.14C15.92 11.54 15.92 12.56 15.22 12.96L8.5 16.56C7.84 16.95 7 16.47 7 15.7V8.4Z"
            fill="currentColor"
          />
          <path
            d="M17.2 6.5C18.45 7.1 19.24 8.32 19.4 9.7C19.53 10.83 19.6 11.6 19.6 12C19.6 12.4 19.53 13.17 19.4 14.3C19.24 15.68 18.45 16.9 17.2 17.5C15.9 18.12 14.16 18.4 12 18.4C9.84 18.4 8.1 18.12 6.8 17.5C5.55 16.9 4.76 15.68 4.6 14.3C4.47 13.17 4.4 12.4 4.4 12C4.4 11.6 4.47 10.83 4.6 9.7C4.76 8.32 5.55 7.1 6.8 6.5C8.1 5.88 9.84 5.6 12 5.6C14.16 5.6 15.9 5.88 17.2 6.5Z"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.92"
          />
        </svg>
      </span>
      <span className={`font-bold tracking-[0.01em] text-foreground ${compact ? 'text-lg' : 'text-xl'}`}>
        LiteTube
      </span>
    </Link>
  );
}
