import { useState } from "react";
import type { ActionMode, NhiCommand } from "../api/types";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { Panel } from "../components/Panel";
import { PageHead } from "../components/Shell";
import { StateBadge } from "../components/StateBadge";
import { errorText } from "../lib/errors";
import { useNode } from "../state/NodeProvider";
import { useSelection } from "../state/selection";
import { useToast } from "../state/toast";

const MODE_LABEL: Record<ActionMode, string> = { manual: "Manual", collab: "Collaborative", auto: "Autonomous" };

export function Nhis() {
  const { snapshot: s, client } = useNode();
  const [sel, setSel] = useSelection();
  const toast = useToast();
  const [confirmRevoke, setConfirmRevoke] = useState(false);
  const n = s.nhis.find((x) => x.id === sel.nhi) ?? s.nhis[0];
  if (!n) return <div className="empty">No NHIs on this node.</div>;

  const tone = n.state === "revoked" ? "tr-panel--halt" : n.state === "delegation" ? "tr-panel--intent" : "";
  const canSuspend = n.state === "operational" || n.state === "delegation";
  const canResume = n.state === "suspended";
  const canRevoke = n.state !== "revoked";

  const run = async (cmd: NhiCommand) => {
    try {
      await client.setNhiState(n.id, cmd);
      if (cmd === "suspend") toast(`${n.id} suspended. Its containers are frozen; nothing it started is still running.`);
      if (cmd === "resume") toast(`${n.id} resumed under ${n.passport}.`);
      if (cmd === "revoke") toast(`${n.id} revoked. Its key is destroyed.`, "bad");
    } catch (e) {
      toast(errorText(e), "bad");
    }
  };

  return (
    <>
      <PageHead title="NHIs and Passports">
        An NHI acts under the Passport you issue and never in your name. Suspend is reversible. Revoke destroys the NHI's key and cannot be
        undone.
      </PageHead>
      <div className="split">
        <ul className="pick" aria-label="NHIs">
          {s.nhis.map((x) => (
            <li key={x.id}>
              <button aria-pressed={x.id === n.id} onClick={() => setSel({ nhi: x.id })}>
                <span className="t">{x.id}</span>
                <StateBadge kind={x.state} />
                <span className="s">{x.did}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="stk">
          <Panel title={`Passport: ${n.id}`} meta={<StateBadge kind={n.state} />} className={tone} large>
            <dl className="tr-kv">
              <dt>Identity</dt>
              <dd className="tr-mono">{n.did}</dd>
              <dt>Passport</dt>
              <dd className="tr-mono">{n.passport}</dd>
              <dt>Inference tier</dt>
              <dd>{n.inferenceTier}</dd>
              <dt>Delegation</dt>
              <dd>Non-transitive. This NHI cannot pass its authority on.</dd>
              <dt>Skills</dt>
              <dd className="tr-mono">{n.skills.join(", ")}</dd>
              <dt>Key sealed by</dt>
              <dd className="tr-mono">TPM 2.0 on {s.node.id}, PCR 7 + 11</dd>
            </dl>
            {(canRevoke || canSuspend || canResume) && (
              <div className="tr-stamp__actions">
                {canRevoke && (
                  <button className="tr-btn tr-btn--danger" onClick={() => setConfirmRevoke(true)}>
                    Revoke NHI
                  </button>
                )}
                {canSuspend && (
                  <button className="tr-btn tr-btn--secondary" onClick={() => void run("suspend")}>
                    Suspend
                  </button>
                )}
                {canResume && (
                  <button className="tr-btn tr-btn--primary" onClick={() => void run("resume")}>
                    Resume
                  </button>
                )}
              </div>
            )}
          </Panel>
          <Panel title="Action modes" meta={<span className="tr-panel__meta">{n.modes.length} actions</span>} className="tr-panel--dense">
            <div className="scroll">
              <table className="modes">
                <thead>
                  <tr>
                    <th scope="col">Action</th>
                    <th scope="col">Mode</th>
                    <th scope="col">Limit</th>
                  </tr>
                </thead>
                <tbody>
                  {n.modes.map((m) => (
                    <tr key={m.action}>
                      <td className="m">{m.action}</td>
                      <td>
                        <span className={`md ${m.mode}`}>{MODE_LABEL[m.mode]}</span>
                      </td>
                      <td>{m.limit}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="note" style={{ marginTop: 12 }}>
              Manual asks for a Stamp each time. Collaborative shows the result on the node before it leaves. Autonomous runs inside the limit.
            </p>
          </Panel>
        </div>
      </div>
      {confirmRevoke && (
        <ConfirmDialog
          title={`Revoke ${n.id}?`}
          body="This destroys the NHI's sealed key and voids its Passport. Pending Stamps from it expire. It cannot be undone."
          confirm="Revoke NHI"
          word={n.id}
          onClose={() => setConfirmRevoke(false)}
          onYes={() => run("revoke")}
        />
      )}
    </>
  );
}
