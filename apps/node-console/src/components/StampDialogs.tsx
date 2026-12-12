import { useEffect, useState } from "react";
import type { Stamp, StampInspection } from "../api/types";
import { errorText } from "../lib/errors";
import { hashGroups } from "../lib/format";
import { useNode } from "../state/NodeProvider";
import { useToast } from "../state/toast";
import { Dialog } from "./Dialog";
import { Glyph } from "./Glyph";

export function SignDialog({ stamp: st, onClose }: { stamp: Stamp; onClose: () => void }) {
  const { client } = useNode();
  const toast = useToast();
  const [pin, setPin] = useState("");
  const [msg, setMsg] = useState<{ text: string; bad: boolean }>({ text: "Sample console: any 6 digits work.", bad: false });
  const [waiting, setWaiting] = useState(false);

  const sign = async (method: "pin" | "fido2") => {
    if (method === "pin" && !/^\d{6,8}$/.test(pin)) {
      setMsg({ text: "Enter 6 to 8 digits.", bad: true });
      return;
    }
    setWaiting(true);
    try {
      await client.signStamp(st.id, method === "pin" ? { kind: "pin", pin } : { kind: "fido2" });
      toast(`Stamp signed. ${st.nhi} may ${st.verb}, once.`);
      onClose();
    } catch (e) {
      setWaiting(false);
      setMsg({ text: errorText(e), bad: true });
    }
  };

  const last = hashGroups(st.paramHash).slice(-1)[0];
  return (
    <Dialog title="Sign Stamp" tone="tr-panel--intent" onClose={onClose}>
      <p>
        {st.nhi} wants to {st.verb}. Confirm with your hardware key or your node PIN.
      </p>
      <div className="key">
        <Glyph name="lock" />
        <span>
          Compare the last group before you sign: <b className="tr-mono">{last}</b>
        </span>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sign("pin");
        }}
      >
        <div className="field">
          <label className="tr-label" htmlFor="pin">
            Node PIN
          </label>
          <input
            id="pin"
            inputMode="numeric"
            autoComplete="off"
            type="password"
            placeholder="6 digits"
            maxLength={8}
            value={pin}
            onChange={(e) => setPin(e.target.value)}
          />
        </div>
        <p className="note" style={{ margin: "-8px 0 16px", color: msg.bad ? "var(--halt)" : undefined }} role={msg.bad ? "alert" : undefined}>
          {msg.text}
        </p>
        <div className="row">
          <button type="button" className="tr-btn tr-btn--secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="tr-btn tr-btn--secondary" disabled={waiting} onClick={() => void sign("fido2")}>
            {waiting ? "Waiting for key…" : "Touch hardware key"}
          </button>
          <button type="submit" className="tr-btn tr-btn--primary" disabled={waiting}>
            Sign with PIN
          </button>
        </div>
      </form>
    </Dialog>
  );
}

export function InspectDialog({ stamp: st, onClose }: { stamp: Stamp; onClose: () => void }) {
  const { client, snapshot } = useNode();
  const [data, setData] = useState<StampInspection | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    client.inspectStamp(st.id).then(
      (d) => live && setData(d),
      (e: unknown) => live && setErr(errorText(e)),
    );
    return () => {
      live = false;
    };
  }, [client, st.id]);

  const g = data ? hashGroups(data.recomputedHash) : [];
  return (
    <Dialog title="Parameters on this node" onClose={onClose}>
      <p>
        Rendered by the node's own UI. These values never leave {snapshot.node.id}; only their hash goes to the Notary.
      </p>
      {err && <div className="done bad" style={{ marginBottom: 16 }}>{err}</div>}
      {!data && !err && <p className="note">Loading from the node…</p>}
      {data && (
        <>
          <dl className="tr-kv" style={{ marginBottom: 16 }}>
            {data.params.map(([k, v]) => (
              <div key={k} style={{ display: "contents" }}>
                <dt>{k}</dt>
                <dd className="tr-mono">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="note" style={{ marginBottom: 16 }}>
            Recomputed sha256:{" "}
            <b style={{ color: data.matches ? "var(--verified)" : "var(--halt)" }}>
              {g.slice(0, 2).join(" ")} … {g.slice(-2).join(" ")}
            </b>
            . {data.matches ? "Matches the request." : "Does not match the request. Do not sign."}
          </p>
        </>
      )}
      <div className="row">
        <button className="tr-btn tr-btn--secondary" onClick={onClose}>
          Close
        </button>
      </div>
    </Dialog>
  );
}
