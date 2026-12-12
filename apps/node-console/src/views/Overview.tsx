import { useState } from "react";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { InvariantGrid } from "../components/InvariantGrid";
import { Panel } from "../components/Panel";
import { QosGauge } from "../components/QosGauge";
import { PageHead } from "../components/Shell";
import { StampCard } from "../components/StampCard";
import { StateBadge } from "../components/StateBadge";
import { AuditTable, ChainBadge } from "../components/AuditTable";
import { errorText } from "../lib/errors";
import { plural, shortHash } from "../lib/format";
import { GENESIS } from "../lib/chain";
import { pendingStamps, useNode } from "../state/NodeProvider";
import { useToast } from "../state/toast";

export function Overview() {
  const { snapshot: s, client } = useNode();
  const toast = useToast();
  const [confirmKill, setConfirmKill] = useState(false);

  const pending = pendingStamps(s);
  const first = pending[0];
  const operational = s.nhis.filter((n) => n.state === "operational").length;
  const trips = s.invariants.filter((i) => i.trip).length;
  const gauge = s.skills.find((x) => x.state === "operational");
  const last = s.log[s.log.length - 1];

  return (
    <>
      <PageHead
        title={
          pending.length
            ? `${pending.length} ${plural(pending.length, "action")} ${pending.length > 1 ? "wait" : "waits"} for your Stamp`
            : "Nothing waits for your Stamp"
        }
        actions={
          <button className="tr-btn tr-btn--danger" onClick={() => setConfirmKill(true)}>
            Suspend all NHIs
          </button>
        }
      >
        Node {s.node.id} runs {s.nhis.length} NHIs under Passports you issued.{" "}
        {trips ? `${trips} ${plural(trips, "invariant")} tripped today and the kill-switch acted.` : "Every invariant is holding."}
      </PageHead>

      <div className="figs" role="list">
        <div className="fig" role="listitem">
          <div className="v i">{pending.length}</div>
          <div className="l">Stamps pending</div>
        </div>
        <div className="fig" role="listitem">
          <div className="v">
            {operational} <span style={{ fontSize: 18, color: "var(--ink-300)" }}>of {s.nhis.length}</span>
          </div>
          <div className="l">NHIs operational</div>
        </div>
        <div className="fig" role="listitem">
          <div className={`v${trips ? " h" : ""}`}>{trips}</div>
          <div className="l">Invariants tripped</div>
        </div>
        <div className="fig" role="listitem">
          <div className="v">#{last?.seq ?? 0}</div>
          <div className="l">Audit head, chain {s.chain.ok ? "verified" : "broken"}</div>
        </div>
      </div>

      <div className="g">
        <div className="c7">
          {first ? <StampCard stamp={first} /> : <div className="empty">No Stamp requests. When an NHI needs your signature it appears here.</div>}
          {pending.length > 1 && (
            <p className="note" style={{ marginTop: 12 }}>
              {pending.length - 1} more in <a href="#stamps">Stamp requests</a>.
            </p>
          )}
        </div>
        <div className="c5 stk">
          <Panel title="NHIs" meta={<a className="tr-small" href="#nhis">Manage Passports</a>}>
            <ul className="rows">
              {s.nhis.map((n) => (
                <li key={n.id}>
                  <span className="nm">{n.id}</span>
                  <StateBadge kind={n.state} />
                  <span className="sub">
                    {n.passport} · {n.skills.join(", ")}
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
          {gauge && (
            <Panel title="Resource limits" meta={<span className="tr-panel__meta">{gauge.unit}</span>} className="tr-panel--dense">
              <QosGauge skill={gauge} />
            </Panel>
          )}
        </div>
        <div className="c12">
          <Panel
            title="Invariant health"
            meta={<span className="tr-panel__meta">Canonical Master Reference v3.2</span>}
            className={`tr-panel--dense${trips ? " tr-panel--halt" : ""}`}
          >
            <InvariantGrid invariants={s.invariants} />
          </Panel>
        </div>
        <div className="c12">
          <Panel title="Audit log" meta={<ChainBadge chain={s.chain} />} className="tr-panel--dense">
            <AuditTable rows={s.log.slice(-6).reverse()} />
            <div className="tr-log__chain">
              <span>head sha256:{shortHash(last?.hash ?? GENESIS)}</span>
              <a href="#audit">Open full log</a>
            </div>
          </Panel>
        </div>
      </div>

      {confirmKill && (
        <ConfirmDialog
          title="Suspend all NHIs?"
          body={`Every operational NHI on ${s.node.id} is frozen at once. You can resume each one from its Passport.`}
          confirm="Suspend all"
          onClose={() => setConfirmKill(false)}
          onYes={async () => {
            try {
              await client.suspendAll();
              toast("All NHIs suspended. Nothing they started is still running.", "bad");
            } catch (e) {
              toast(errorText(e), "bad");
            }
          }}
        />
      )}
    </>
  );
}
