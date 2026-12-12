/**
 * Holds the latest node snapshot and exposes the NodeClient to the views.
 * Views never import the client directly, so swapping the sample client for
 * a real one is a change in ../api/index.ts only.
 */
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { NodeClient } from "../api/client";
import type { NodeSnapshot } from "../api/types";

interface NodeContextValue {
  client: NodeClient;
  snapshot: NodeSnapshot;
}

const NodeContext = createContext<NodeContextValue | null>(null);

export function NodeProvider({ client, children, fallback }: { client: NodeClient; children: ReactNode; fallback?: ReactNode }) {
  const [snapshot, setSnapshot] = useState<NodeSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    const off = client.subscribe((s) => live && setSnapshot(s));
    client.load().then(
      (s) => live && setSnapshot(s),
      (e: unknown) => live && setError(e instanceof Error ? e.message : String(e)),
    );
    return () => {
      live = false;
      off();
    };
  }, [client]);

  if (error) {
    return (
      <div className="tr-root boot">
        <div className="done bad" role="alert">Could not reach the node: {error}</div>
      </div>
    );
  }
  if (!snapshot) return <>{fallback ?? null}</>;
  return <NodeContext.Provider value={{ client, snapshot }}>{children}</NodeContext.Provider>;
}

export function useNode(): NodeContextValue {
  const ctx = useContext(NodeContext);
  if (!ctx) throw new Error("useNode must be used inside <NodeProvider>");
  return ctx;
}

/** Pending Stamps, oldest first. */
export const pendingStamps = (s: NodeSnapshot) => s.stamps.filter((x) => x.status === "pending");
