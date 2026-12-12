/** Lifecycle and UI glyphs from the Trinity.OS design system. Square, 1px-grid, no curves. */
import type { ReactElement } from "react";

export type GlyphName =
  | "creation"
  | "binding"
  | "delegation"
  | "operational"
  | "suspended"
  | "revoked"
  | "verified"
  | "boundary"
  | "lock";

const S = { fill: "none", stroke: "currentColor" } as const;

const GLYPHS: Record<GlyphName, ReactElement> = {
  creation: <rect x=".5" y=".5" width="9" height="9" {...S} strokeDasharray="2 1.5" />,
  binding: (
    <>
      <rect x=".5" y=".5" width="9" height="9" {...S} />
      <rect x="0" y="0" width="5" height="10" fill="currentColor" />
    </>
  ),
  delegation: (
    <>
      <rect x=".5" y=".5" width="9" height="9" {...S} />
      <rect x="3" y="3" width="4" height="4" fill="currentColor" />
    </>
  ),
  operational: <rect width="10" height="10" fill="currentColor" />,
  suspended: (
    <>
      <rect x="1" y="0" width="3" height="10" fill="currentColor" />
      <rect x="6" y="0" width="3" height="10" fill="currentColor" />
    </>
  ),
  revoked: (
    <>
      <rect x=".5" y=".5" width="9" height="9" {...S} />
      <path d="M2.5 2.5l5 5M7.5 2.5l-5 5" stroke="currentColor" strokeWidth="1.5" />
    </>
  ),
  verified: <path d="M1 5.5l2.5 2.5L9 2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" />,
  boundary: (
    <>
      <rect x=".5" y=".5" width="9" height="9" {...S} />
      <rect x="0" y="4" width="10" height="2" fill="currentColor" />
    </>
  ),
  lock: (
    <>
      <rect x="1" y="6" width="12" height="7" {...S} strokeWidth="1.5" />
      <path d="M4 6V3h6v3" {...S} strokeWidth="1.5" />
    </>
  ),
};

export function Glyph({ name, size }: { name: GlyphName; size?: number }) {
  const box = name === "lock" ? 14 : 10;
  return (
    <svg viewBox={`0 0 ${box} ${box}`} width={size} height={size} aria-hidden="true">
      {GLYPHS[name]}
    </svg>
  );
}
