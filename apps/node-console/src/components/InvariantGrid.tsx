import type { Invariant } from "../api/types";
import { agoText } from "../lib/format";
import { useNow } from "../state/useNow";
import { Glyph } from "./Glyph";

/** `tr-inv`: one cell per architectural invariant. A trip stays visible and cannot be dismissed. */
export function InvariantGrid({ invariants }: { invariants: Invariant[] }) {
  const now = useNow();
  return (
    <div className="tr-inv" role="list" aria-label="Invariant health">
      {invariants.map((v) => (
        <div key={v.id} role="listitem" className={`tr-inv__cell ${v.trip ? "is-trip" : "is-hold"}`}>
          <Glyph name={v.trip ? "revoked" : "operational"} />
          <span className="tr-inv__id">{v.id}</span>
          <span className="tr-inv__name">{v.name}</span>
          <span className="tr-inv__meta">{v.trip ?? `Holding. Checked ${agoText(v.checkedAt, now)}`}</span>
        </div>
      ))}
    </div>
  );
}
