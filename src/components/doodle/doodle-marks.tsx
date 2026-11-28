import type { CSSProperties } from "react";

export type DoodleKind = "flame" | "sandwich" | "star" | "heart" | "bolt" | "sparkle" | "spiral" | "plane";

const ACCENT = {
  flame: "#ff7a1a",
  flameCore: "#ffd23f",
  gold: "#ffd23f",
  heart: "#ff5c7a",
  bread: "#f2c48d",
  leaf: "#5fb247",
};

/** Each doodle lives in a 32-unit box centred on (0, 0). */
export function DoodleGlyph({ kind }: { kind: DoodleKind }) {
  switch (kind) {
    case "flame":
      return (
        <>
          <path fill={ACCENT.flame} d="M0 14 C-9 14 -12 6 -10 0 C-8 -5 -4 -6 -4 -12 C1 -9 3 -5 2 -1 C4 -3 5 -6 5 -8 C10 -3 11 4 8 9 C6 12 3 14 0 14 Z" />
          <path fill={ACCENT.flameCore} d="M0 11.5 C-4 11.5 -6 8 -5 5 C-4 2 -1 1 -1 -3 C2 -1 4 3 3 6 C4 5 5 4 5 3 C7 6 5 11.5 0 11.5 Z" />
        </>
      );
    case "sandwich":
      return (
        <>
          <path fill={ACCENT.bread} d="M-13 5 L13 5 L12.5 9.5 C4 11 -4 11 -12.5 9.5 Z" />
          <path fill={ACCENT.gold} d="M-12 2 L12 2 L11 5 L5 5 L3 9 L1 5 L-12 5 Z" />
          <path fill="none" stroke={ACCENT.leaf} strokeWidth="2.6" d="M-13 1 q2.2 2.4 4.4 0 q2.2 2.4 4.4 0 q2.2 2.4 4.4 0 q2.2 2.4 4.4 0 q2.2 2.4 4.4 0 q2.2 2.4 4.4 0" />
          <path fill={ACCENT.bread} d="M-13 -1 C-14 -8 -10 -11 -6 -10 C-3 -13.5 3 -13.5 6 -10 C10 -11 14 -8 13 -1 Z" />
          <path fill="none" strokeWidth="1.2" d="M-6 -6 l1.5 -1 M0 -8 l1.5 -1 M6 -6 l1.5 -1" />
        </>
      );
    case "star":
      return <path fill={ACCENT.gold} d="M0 -13 L3.6 -4.4 L13 -4 L5.8 2.2 L8.2 12 L0 6.6 L-8.2 12 L-5.8 2.2 L-13 -4 L-3.6 -4.4 Z" />;
    case "heart":
      return <path fill={ACCENT.heart} d="M0 11 C-6 6 -13 1 -13 -5 C-13 -10 -8 -13 -4 -11 C-2 -10 -1 -8 0 -6 C1 -8 2 -10 4 -11 C8 -13 13 -10 13 -5 C13 1 6 6 0 11 Z" />;
    case "bolt":
      return <path fill={ACCENT.gold} d="M3 -14 L-8 2 L-1 2 L-4 14 L8 -3 L1 -3 Z" />;
    case "sparkle":
      return <path fill="#8fdcff" d="M0 -13 C1 -4 4 -1 13 0 C4 1 1 4 0 13 C-1 4 -4 1 -13 0 C-4 -1 -1 -4 0 -13 Z" />;
    case "spiral":
      return <path fill="none" d="M0 0 C2 -2 4 0 3 3 C1 6 -4 5 -5 1 C-6 -4 -1 -8 4 -7 C9 -5 10 2 7 6" />;
    case "plane":
      return (
        <>
          <path className="dcf-paperfill" d="M-13 -1 L13 -10 L4 12 L0 3 Z" />
          <path fill="none" d="M0 3 L13 -10 M0 3 L-2 9 L2 5" />
        </>
      );
  }
}

export function DoodleIcon({ kind, size = 18, className = "" }: { kind: DoodleKind; size?: number; className?: string }) {
  return (
    <svg className={`dcf-icon ${className}`.trim()} viewBox="-16 -16 32 32" width={size} height={size} aria-hidden="true">
      <DoodleGlyph kind={kind} />
    </svg>
  );
}

/** Little Yeti medallion mark used in cover emblem and stickers. */
export function MascotMedallion({ size = 28, style }: { size?: number; style?: CSSProperties }) {
  return (
    <svg viewBox="-60 -150 120 120" width={size} height={size} style={style} aria-hidden="true">
      <g fill="#181715" stroke="#181715" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
        <path fill="#fffaf0" d="M-30 -104 C-40 -112 -44 -124 -40 -138 C-32 -129 -22 -122 -13 -114 Z" />
        <path fill="#fffaf0" d="M18 -114 C26 -124 36 -130 47 -133 C45 -120 41 -110 32 -101 Z" />
        <path fill="#fffaf0" d="M-44 -30 C-54 -56 -54 -70 -42 -90 C-32 -110 -14 -118 2 -118 C22 -118 40 -108 48 -88 C58 -68 56 -54 48 -30 Z" />
        <circle cx="-15" cy="-84" r="5.5" stroke="none" />
        <circle cx="13" cy="-86" r="5.5" stroke="none" />
        <path fill="none" d="M-12 -66 C-6 -60 6 -60 12 -67" />
      </g>
    </svg>
  );
}

/** Wire paperclip doodle clipped over top edges of scrapbook scraps. */
export function PaperClipMark({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 36 68" fill="none" aria-hidden="true">
      <path
        d="M11 54 V20 C11 10 25 10 25 20 V50 C25 57 15 57 15 50 V24 C15 19 21 19 21 24 V45"
        stroke="currentColor"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Hand-drawn curved arrow doodle pointing from left scrap notes to the question. */
export function DoodleArrowMark({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 110 40" fill="none" aria-hidden="true">
      <path d="M6 26 C32 10 66 12 96 22" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeDasharray="5 5" />
      <path d="M84 12 L100 23 L83 30" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Sealed envelope + padlock doodle. */
export function SealedBookDoodle({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 180 140" fill="none" aria-hidden="true">
      <rect x="20" y="34" width="140" height="88" rx="10" fill="#fffaf0" stroke="#181715" strokeWidth="4" />
      <path d="M24 38 L90 84 L156 38" stroke="#181715" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M24 118 L66 76 M156 118 L114 76" stroke="#181715" strokeWidth="3.2" strokeLinecap="round" opacity="0.45" />
      <circle cx="90" cy="82" r="19" fill="#ff5a26" stroke="#181715" strokeWidth="3.5" />
      <path d="M90 72 C86 72 82 75 82 79 C82 85 90 91 90 91 C90 91 98 85 98 79 C98 75 94 72 90 72 Z" fill="#fffaf0" stroke="#181715" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M142 18 L145 25 L152 27 L145 29 L142 36 L139 29 L132 27 L139 25 Z" fill="#ffd23f" stroke="#181715" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M36 16 C39 10 47 10 50 16" stroke="#ffd23f" strokeWidth="3" strokeLinecap="round" />
      <circle cx="26" cy="24" r="3" fill="#ff5c7a" />
    </svg>
  );
}
