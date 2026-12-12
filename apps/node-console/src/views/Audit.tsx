import { useState } from "react";
import { AuditTable, ChainBadge } from "../components/AuditTable";
import { PageHead } from "../components/Shell";
import { GENESIS } from "../lib/chain";
import { errorText } from "../lib/errors";
import { useNode } from "../state/NodeProvider";
import { useToast } from "../state/toast";

export function Audit() {
  const { snapshot: s, client } = useNode();
  const toast = useToast();
  const [filter, setFilter] = useState("");

  const f = filter.trim().toLowerCase();
  const rows = s.log
    .slice()
    .reverse()
    .filter((e) => !f || [e.seq, e.event, e.subject, e.check, e.hash].join(" ").toLowerCase().includes(f));

  const verify = async () => {
    try {
      const c = await client.verifyChain();
      toast(c.ok ? `Chain verified to #${c.at}. Every hash recomputed.` : `Chain broken at #${c.at}.`, c.ok ? "ok" : "bad");
    } catch (e) {
      toast(errorText(e), "bad");
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(s.log, null, 2));
      toast(`Copied ${s.log.length} entries as JSON.`);
    } catch {
      toast("Your browser refused the clipboard here.", "bad");
    }
  };

  return (
    <>
      <PageHead
        title="Audit log"
        actions={
          <>
            <button className="tr-btn tr-btn--secondary" onClick={verify}>
              Verify chain
            </button>
            <button className="tr-btn tr-btn--secondary" onClick={copy}>
              Copy as JSON
            </button>
          </>
        }
      >
        Append-only and hash-chained: each entry's hash covers the one before it. There is no edit or delete, by design.
      </PageHead>
      <section className="tr-panel tr-panel--dense">
        <div className="tr-panel__head">
          <div className="toolbar" style={{ flex: 1 }}>
            <label className="sr" htmlFor="q">
              Filter entries
            </label>
            <input id="q" type="search" placeholder="Filter by event, subject or hash" value={filter} onChange={(e) => setFilter(e.target.value)} />
          </div>
          <ChainBadge chain={s.chain} />
        </div>
        <AuditTable rows={rows} />
        <div className="tr-log__chain">
          <span>head sha256:{s.log[s.log.length - 1]?.hash ?? GENESIS}</span>
          <span>{s.log.length} entries</span>
        </div>
      </section>
    </>
  );
}
