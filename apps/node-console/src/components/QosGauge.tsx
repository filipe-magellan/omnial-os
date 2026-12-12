import type { Skill } from "../api/types";

const SEGMENTS = 20;

/** `tr-qos`: one segmented meter per cgroup v2 limit, with a tick at 80%. */
export function QosGauge({ skill }: { skill: Skill }) {
  const { usage: q, limits: l } = skill;
  const rows: Array<[string, number, string]> = [
    ["cpu.max", q.cpu, `${Math.round(q.cpu * 100)}% of ${l.cpu} ms`],
    ["memory.max", q.mem, `${Math.round(q.mem * l.mem)} / ${l.mem} MiB`],
    ["pids.max", q.pids, `${Math.round(q.pids * l.pids)} / ${l.pids}`],
    ["io.max", q.io, q.io >= 1 ? `throttled ${l.io} MB/s` : `${(q.io * l.io).toFixed(1)} / ${l.io} MB/s`],
  ];
  return (
    <div className="tr-qos">
      {rows.map(([key, v, text]) => {
        const n = Math.round(v * SEGMENTS);
        return (
          <div key={key} style={{ display: "contents" }}>
            <span className="tr-qos__key">{key}</span>
            <div className="tr-qos__bar" role="meter" aria-label={key} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v * 100)}>
              {Array.from({ length: SEGMENTS }, (_, i) => (
                <i key={i} className={i < n ? (v >= 1 ? "hot" : i >= 16 ? "warn" : "on") : undefined} />
              ))}
            </div>
            <span className="tr-qos__val">{text}</span>
          </div>
        );
      })}
    </div>
  );
}
