import { useEffect } from "react";
import { PageHead } from "../components/Shell";
import { StampCard } from "../components/StampCard";
import { StateBadge } from "../components/StateBadge";
import { errorText } from "../lib/errors";
import { mmss, secondsLeft } from "../lib/format";
import { pendingStamps, useNode } from "../state/NodeProvider";
import { useNow } from "../state/useNow";
import { useSelection } from "../state/selection";
import { useToast } from "../state/toast";
import type { StampStatus } from "../api/types";

const CLOSED: Record<Exclude<StampStatus, "pending">, [kind: "verified" | "revoked" | "suspended", label: string]> = {
  signed: ["verified", "Signed"],
  rejected: ["revoked", "Rejected"],
  expired: ["suspended", "Expired"],
};

export function Stamps() {
  const { snapshot: s, client } = useNode();
  const [sel, setSel] = useSelection();
  const toast = useToast();
  const now = useNow();

  const pending = pendingStamps(s);
  const list = [...pending, ...s.stamps.filter((x) => x.status !== "pending")];
  const current = s.stamps.find((x) => x.id === sel.stamp) ?? pending[0] ?? s.stamps[0];

  // Pin the shown request, so signing or rejecting it keeps it on screen.
  useEffect(() => {
    if (!sel.stamp && current) setSel({ stamp: current.id });
  }, [sel.stamp, current, setSel]);

  const simulate = client.simulateStampRequest?.bind(client);

  return (
    <>
      <PageHead
        title="Stamp requests"
        actions={
          simulate && (
            <button
              className="tr-btn tr-btn--secondary"
              onClick={async () => {
                try {
                  const st = await simulate();
                  setSel({ stamp: st.id });
                  toast(`${st.nhi} requested a Stamp.`);
                } catch (e) {
                  toast(errorText(e), "bad");
                }
              }}
            >
              Simulate a new request
            </button>
          )
        }
      >
        Each request binds your signature to a hash of the exact parameters. The parameters stay on this node; open <b>Inspect on node</b> to
        compare them before you sign.
      </PageHead>
      <div className="split">
        <ul className="pick" aria-label="Requests">
          {list.length === 0 && <li className="empty">No requests yet.</li>}
          {list.map((st) => (
            <li key={st.id}>
              <button aria-pressed={st.id === current?.id} onClick={() => setSel({ stamp: st.id })}>
                <span className="t">{st.nhi}</span>
                {st.status === "pending" ? (
                  <span className="tm">{mmss(secondsLeft(st.expiresAt, now))}</span>
                ) : (
                  <StateBadge kind={CLOSED[st.status][0]} label={CLOSED[st.status][1]} />
                )}
                <span className="s">{st.action}</span>
              </button>
            </li>
          ))}
        </ul>
        <div>{current && <StampCard key={current.id} stamp={current} />}</div>
      </div>
    </>
  );
}
