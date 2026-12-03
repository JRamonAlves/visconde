import type { ReactNode } from "react";

/*
 * Ícones do protótipo (traço 1.6, grade de 16px). Entram aqui conforme a interface precisa deles.
 */

/** Props de um ícone de {@link I}. */
export interface IconProps {
  /** Lado do ícone, em pixels. */
  size?: number;
  className?: string;
}

/** Cria um componente de ícone a partir do desenho em grade de 16px. */
const svg = (path: ReactNode) =>
  function Icon({ size = 15, className }: IconProps) {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
        {path}
      </svg>
    );
  };

/**
 * Ícones da interface.
 *
 * @example
 * ```tsx
 * <I.folder size={14} />
 * ```
 */
export const I = {
  folder: svg(<path d="M2 4.5c0-.6.4-1 1-1h3l1.5 1.5H13c.6 0 1 .4 1 1V12c0 .6-.4 1-1 1H3c-.6 0-1-.4-1-1z" />),
  layers: svg(<><path d="M8 2l6 3-6 3-6-3z" /><path d="M2 8l6 3 6-3" /><path d="M2 11l6 3 6-3" /></>),
  play: svg(<path d="M5 3.5v9l7-4.5z" />),
};

/** Props de {@link Logo}. */
export interface LogoProps {
  className?: string;
}

/** Monograma do Visconde: um "V" formado por dois blocos ligados por uma relação. */
export function Logo({ className }: LogoProps) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect x="1" y="1" width="30" height="30" rx="8" fill="var(--accent)" />
      <path d="M9 9.5l7 13 7-13" fill="none" stroke="var(--on-accent)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="9" cy="9.5" r="2.6" fill="var(--on-accent)" />
      <circle cx="23" cy="9.5" r="2.6" fill="var(--on-accent)" />
    </svg>
  );
}
