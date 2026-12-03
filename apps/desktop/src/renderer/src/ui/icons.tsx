import type { ReactNode } from "react";

/*
 * Icons from the prototype (1.6 stroke, 16px grid). They are added as the interface needs them.
 */

/** Props for an icon in {@link I}. */
export interface IconProps {
  /** Icon side, in pixels. */
  size?: number;
  className?: string;
}

/** Creates an icon component from a drawing on the 16px grid. */
const svg = (path: ReactNode) =>
  function Icon({ size = 15, className }: IconProps) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden
      >
        {path}
      </svg>
    );
  };

/**
 * Interface icons.
 *
 * @example
 * ```tsx
 * <I.folder size={14} />
 * ```
 */
export const I = {
  folder: svg(<path d="M2 4.5c0-.6.4-1 1-1h3l1.5 1.5H13c.6 0 1 .4 1 1V12c0 .6-.4 1-1 1H3c-.6 0-1-.4-1-1z" />),
  layers: svg(
    <>
      <path d="M8 2l6 3-6 3-6-3z" />
      <path d="M2 8l6 3 6-3" />
      <path d="M2 11l6 3 6-3" />
    </>,
  ),
  play: svg(<path d="M5 3.5v9l7-4.5z" />),
};

/** Props for {@link Logo}. */
export interface LogoProps {
  className?: string;
}

/** Visconde monogram: a "V" formed by two blocks joined by a relation. */
export function Logo({ className }: LogoProps) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect x="1" y="1" width="30" height="30" rx="8" fill="var(--accent)" />
      <path
        d="M9 9.5l7 13 7-13"
        fill="none"
        stroke="var(--on-accent)"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="9" cy="9.5" r="2.6" fill="var(--on-accent)" />
      <circle cx="23" cy="9.5" r="2.6" fill="var(--on-accent)" />
    </svg>
  );
}
