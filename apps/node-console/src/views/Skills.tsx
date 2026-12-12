import { Panel } from "../components/Panel";
import { QosGauge } from "../components/QosGauge";
import { PageHead } from "../components/Shell";
import { StateBadge } from "../components/StateBadge";
import { useNode } from "../state/NodeProvider";
import { useSelection } from "../state/selection";

export function Skills() {
  const { snapshot: s } = useNode();
  const [sel, setSel] = useSelection();
  const sk = s.skills.find((x) => x.id === sel.skill) ?? s.skills[0];
  if (!sk) return <div className="empty">No skills installed.</div>;
  const revoked = sk.state === "revoked";
  const usedBy = s.nhis.filter((n) => n.skills.includes(sk.id)).map((n) => n.id);

  return (
    <>
      <PageHead title="Skills and limits">
        One skill per container. Limits are cgroup v2 values enforced by the kernel; the tick marks 80%.
      </PageHead>
      <div className="split">
        <ul className="pick" aria-label="Skills">
          {s.skills.map((x) => (
            <li key={x.id}>
              <button aria-pressed={x.id === sk.id} onClick={() => setSel({ skill: x.id })}>
                <span className="t">{x.id}</span>
                <StateBadge kind={x.state} />
                <span className="s">
                  @{x.version} · {x.unit}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <div className="stk">
          <Panel title="Resource limits" meta={<span className="tr-panel__meta">{sk.unit}</span>} className={revoked ? "tr-panel--halt" : ""}>
            {revoked ? (
              <div className="done bad">
                Container stopped and its credentials unsealed from the vault. Restart needs a new certification from your private CA.
              </div>
            ) : (
              <QosGauge skill={sk} />
            )}
          </Panel>
          <Panel
            title="Certification"
            meta={revoked ? <StateBadge kind="revoked" label="Certificate revoked" /> : <StateBadge kind="verified" label="Signature verified" />}
            className="tr-panel--dense"
          >
            <dl className="tr-kv">
              <dt>Image</dt>
              <dd className="tr-mono">
                {sk.id}@{sk.version}
              </dd>
              <dt>Signed by</dt>
              <dd className="tr-mono">{sk.signedBy}</dd>
              <dt>Network</dt>
              <dd>No route to other skills. Outbound only through the node's NATS leaf.</dd>
              <dt>Used by</dt>
              <dd className="tr-mono">{usedBy.join(", ") || "none"}</dd>
            </dl>
          </Panel>
        </div>
      </div>
    </>
  );
}
