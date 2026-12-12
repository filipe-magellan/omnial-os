import type { ReactElement } from "react";

export const ROUTES = ["overview", "stamps", "nhis", "skills", "invariants", "audit"] as const;
export type Route = (typeof ROUTES)[number];

const ic = (children: ReactElement) => (
  <svg viewBox="0 0 14 14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5">
    {children}
  </svg>
);

export const NAV: Array<{ id: Route; label: string; icon: ReactElement }> = [
  {
    id: "overview",
    label: "Overview",
    icon: ic(
      <>
        <rect x="1" y="1" width="5" height="5" />
        <rect x="8" y="1" width="5" height="5" />
        <rect x="1" y="8" width="5" height="5" />
        <rect x="8" y="8" width="5" height="5" />
      </>,
    ),
  },
  {
    id: "stamps",
    label: "Stamp requests",
    icon: ic(
      <>
        <rect x="1" y="1" width="12" height="12" />
        <rect x="5" y="5" width="4" height="4" fill="currentColor" stroke="none" />
      </>,
    ),
  },
  {
    id: "nhis",
    label: "NHIs and Passports",
    icon: ic(
      <>
        <rect x="1" y="2" width="12" height="10" />
        <path d="M4 6h3M4 9h6" />
      </>,
    ),
  },
  { id: "skills", label: "Skills and limits", icon: ic(<path d="M1 12h12M3 12V7M6 12V3M9 12V6M12 12V9" />) },
  {
    id: "invariants",
    label: "Invariants",
    icon: ic(
      <>
        <rect x="1" y="1" width="12" height="12" />
        <path d="M1 7h12M7 1v12" />
      </>,
    ),
  },
  { id: "audit", label: "Audit log", icon: ic(<path d="M2 2h10M2 5.5h10M2 9h10M2 12.5h6" />) },
];
