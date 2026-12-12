import { useEffect, type ReactNode } from "react";
import { NAV, type Route } from "../routes";
import { utcClock } from "../lib/format";
import { pendingStamps, useNode } from "../state/NodeProvider";
import { useNow } from "../state/useNow";
import { Glyph } from "./Glyph";

function Mark() {
  return (
    <svg width="32" height="32" viewBox="0 0 336 336" aria-hidden="true">
      <path
        fill="var(--ink-100)"
        d="M204 216 L120 216 L120 24 L312 24 L312 216 L300 216 L300 240 L336 240 L336 0 L96 0 L96 240 L204 240 Z M240 96 L132 96 L132 120 L216 120 L216 312 L24 312 L24 120 L36 120 L36 96 L0 96 L0 336 L240 336 Z"
      />
      <path
        fill="var(--mark-node)"
        d="M204 288 L204 264 L72 264 L72 72 L84 72 L84 48 L48 48 L48 288 Z M264 72 L264 264 L252 264 L252 288 L288 288 L288 48 L132 48 L132 72 Z"
      />
    </svg>
  );
}

function StatusBar() {
  const { snapshot } = useNode();
  const now = useNow();
  const p = pendingStamps(snapshot).length;
  const head = snapshot.skills[0];
  return (
    <div className="sbar" role="status" aria-label="Plane status">
      <span className="it" style={{ color: "var(--verified)" }}>
        <svg width="8" height="8" aria-hidden="true">
          <rect width="8" height="8" fill="currentColor" />
        </svg>
        <span style={{ color: "var(--ink-200)" }}>Local  {snapshot.node.localStatus}</span>
      </span>
      <span className="it">
        <svg width="8" height="8" aria-hidden="true">
          <rect x=".5" y=".5" width="7" height="7" fill="none" stroke="currentColor" />
        </svg>
        Notary  hashes only
      </span>
      {p > 0 && (
        <span className="it hide" style={{ color: "var(--intent)" }}>
          <Glyph name="delegation" size={8} /> {p} Stamp{p > 1 ? "s" : ""} awaiting you
        </span>
      )}
      <span className="r">
        {head && `CPU ${Math.round(head.usage.cpu * 100)}%  MEM ${Math.round(head.usage.mem * head.limits.mem)}M  `}
        {utcClock(new Date(now))} UTC
      </span>
    </div>
  );
}

export function Shell({ route, children }: { route: Route; children: ReactNode }) {
  const { snapshot } = useNode();
  const p = pendingStamps(snapshot).length;

  // Number keys 1–6 jump between views, except while typing or in a dialog.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t?.closest("input, textarea") || e.metaKey || e.ctrlKey || e.altKey) return;
      if (document.querySelector(".scrim.on")) return;
      const item = NAV[parseInt(e.key, 10) - 1];
      if (item) window.location.hash = item.id;
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="tr-root app">
      <StatusBar />
      <nav className="nav" aria-label="Console">
        <a className="brand" href="#overview" aria-label="Trinity.OS console, overview">
          <Mark />
          <span>
            <b>Trinity.OS</b>
            <small>node {snapshot.node.id}</small>
          </span>
        </a>
        <ul>
          {NAV.map((n, i) => (
            <li key={n.id}>
              <a className="n" href={`#${n.id}`} aria-current={n.id === route ? "page" : undefined}>
                {n.icon}
                {n.label}
                {n.id === "stamps" && p > 0 ? (
                  <span className="cnt" aria-label={`${p} pending`}>
                    {p}
                  </span>
                ) : (
                  <span className="k" aria-hidden="true">
                    {i + 1}
                  </span>
                )}
              </a>
            </li>
          ))}
        </ul>
        <div className="foot">
          Served locally by this node.
          <br />
          Control Plane sees hashes only.
          <br />
          {snapshot.node.version}
        </div>
      </nav>
      <main id="main" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}

export function PageHead({ title, children, actions }: { title: ReactNode; children?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="ph">
      <div>
        <h1>{title}</h1>
        {children && <p>{children}</p>}
      </div>
      {actions && <div className="acts">{actions}</div>}
    </div>
  );
}
