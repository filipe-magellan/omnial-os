import type { LifecycleState } from "../api/types";
import { Glyph } from "./Glyph";

export type BadgeKind = LifecycleState | "verified" | "boundary";

const LABELS: Record<BadgeKind, string> = {
  creation: "Creation",
  binding: "Binding",
  delegation: "Delegation",
  operational: "Operational",
  suspended: "Suspended",
  revoked: "Revoked",
  verified: "Verified",
  boundary: "Boundary",
};

/** `tr-state` lifecycle badge: glyph + label, never colour alone. */
export function StateBadge({ kind, label }: { kind: BadgeKind; label?: string }) {
  return (
    <span className={`tr-state tr-state--${kind}`}>
      <Glyph name={kind} />
      {label ?? LABELS[kind]}
    </span>
  );
}
