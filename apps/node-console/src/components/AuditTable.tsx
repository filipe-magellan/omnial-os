import type { AuditEntry, ChainStatus } from "../api/types";
import { shortHash, utcTime } from "../lib/format";
import { StateBadge } from "./StateBadge";

/** `tr-log`: the hash-chained audit log, newest first as given. */
export function AuditTable({ rows }: { rows: AuditEntry[] }) {
  if (!rows.length) return <div className="empty">No entries match.</div>;
  return (
    <div className="scroll">
      <table className="tr-log">
        <thead>
          <tr>
            <th scope="col">Seq</th>
            <th scope="col">Time (UTC)</th>
            <th scope="col">Event</th>
            <th scope="col">Subject</th>
            <th scope="col">Entry hash</th>
            <th scope="col">Check</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((e) => (
            <tr key={e.seq} className={e.trip ? "is-trip" : undefined}>
              <td>{e.seq}</td>
              <td>{utcTime(new Date(e.time))}</td>
              <td className="ev">{e.event}</td>
              <td>{e.subject}</td>
              <td title={e.hash}>{shortHash(e.hash)}</td>
              <td className={e.cls}>{e.check}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ChainBadge({ chain }: { chain: ChainStatus }) {
  return chain.ok ? (
    <StateBadge kind="verified" label={`Chain verified to #${chain.at}`} />
  ) : (
    <StateBadge kind="revoked" label={`Chain broken at #${chain.at}`} />
  );
}
