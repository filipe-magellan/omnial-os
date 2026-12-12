import { useState } from "react";
import type { Stamp } from "../api/types";
import { mmss, secondsLeft } from "../lib/format";
import { useNode } from "../state/NodeProvider";
import { useNow } from "../state/useNow";
import { useToast } from "../state/toast";
import { errorText } from "../lib/errors";
import { Glyph } from "./Glyph";
import { HashBlock } from "./HashBlock";
import { StateBadge } from "./StateBadge";
import { InspectDialog, SignDialog } from "./StampDialogs";

/** `tr-stamp`: a request for the principal's signature over a parameter hash. */
export function StampCard({ stamp: st }: { stamp: Stamp }) {
  const { client, snapshot } = useNode();
  const toast = useToast();
  const now = useNow();
  const [dialog, setDialog] = useState<"sign" | "inspect" | null>(null);
  const [busy, setBusy] = useState(false);

  const pending = st.status === "pending";
  const tone = pending ? "tr-panel--intent" : st.status === "rejected" ? "tr-panel--halt" : "";
  const did = snapshot.nhis.find((n) => n.id === st.nhi)?.did ?? "unknown";

  const top =
    st.status === "pending" ? (
      <StateBadge kind="delegation" label="Stamp requested" />
    ) : st.status === "signed" ? (
      <StateBadge kind="verified" label="Stamp signed" />
    ) : st.status === "rejected" ? (
      <StateBadge kind="revoked" label="Rejected" />
    ) : (
      <StateBadge kind="suspended" label="Expired" />
    );

  const reject = async () => {
    setBusy(true);
    try {
      await client.rejectStamp(st.id);
      toast("Rejected. Nothing ran.", "bad");
    } catch (e) {
      toast(errorText(e), "bad");
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className={`tr-panel tr-stamp ${tone}`} aria-labelledby={`st-${st.id}`}>
      <div className="tr-stamp__bar">
        {top}
        {pending ? (
          <span className="tr-stamp__timer">Expires in {mmss(secondsLeft(st.expiresAt, now))}</span>
        ) : (
          <span className="tr-stamp__timer" style={{ color: "var(--ink-300)" }}>
            {st.closedNote ?? ""}
          </span>
        )}
      </div>
      <h3 className="tr-stamp__title" id={`st-${st.id}`}>
        {st.nhi} wants to {st.verb}
      </h3>
      <p className="tr-stamp__sub">Its Passport sets this action to Manual. Nothing runs until you sign.</p>
      <dl className="tr-kv">
        <dt>Target action</dt>
        <dd className="tr-mono">{st.action}</dd>
        <dt>Skill container</dt>
        <dd className="tr-mono">
          {st.skill} <span className="tr-faint">({st.unit})</span>
        </dd>
        <dt>Acting NHI</dt>
        <dd className="tr-mono">{did}</dd>
        <dt>Principal</dt>
        <dd>
          You, via Passport <span className="tr-mono">{st.passport}</span>
        </dd>
        <dt className="tr-kv__wide">Parameter hash</dt>
        <dd className="tr-kv__wide">
          <HashBlock hash={st.paramHash} />
        </dd>
        <dt>Bound to</dt>
        <dd className="tr-mono tr-muted">
          node {snapshot.node.id}, nonce 0x{st.nonce}, single use
        </dd>
      </dl>
      <div className="tr-stamp__withheld">
        <Glyph name="lock" />
        <span>
          {st.withheld} The Control Plane signs this hash without seeing them. Compare the hash with the one shown on your node before you
          sign.
        </span>
      </div>
      {pending && (
        <div className="tr-stamp__actions">
          <button className="tr-btn tr-btn--danger" disabled={busy} onClick={reject}>
            Reject
          </button>
          <button className="tr-btn tr-btn--secondary" onClick={() => setDialog("inspect")}>
            Inspect on node
          </button>
          <button className="tr-btn tr-btn--primary" disabled={busy} onClick={() => setDialog("sign")}>
            Sign Stamp
          </button>
        </div>
      )}
      {st.status === "signed" && (
        <div className="done ok">
          Stamp signed. The Stamp Gate re-hashed the parameters at the callsite and they matched. <span className="tr-mono">jti {st.jti}</span>
        </div>
      )}
      {st.status === "rejected" && <div className="done bad">Rejected. Nothing ran. {st.nhi} was told the action is denied.</div>}
      {st.status === "expired" && <div className="done exp">Expired. Nothing ran. {st.nhi} must request again.</div>}
      <div className="tr-stamp__proof">
        Request signed by node key <b>ed25519:{st.nodeKey}</b>
      </div>
      {dialog === "sign" && <SignDialog stamp={st} onClose={() => setDialog(null)} />}
      {dialog === "inspect" && <InspectDialog stamp={st} onClose={() => setDialog(null)} />}
    </article>
  );
}
