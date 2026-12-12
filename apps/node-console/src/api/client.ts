import type {
  ChainStatus,
  NhiCommand,
  NodeSnapshot,
  SignMethod,
  Stamp,
  StampInspection,
} from "./types";

/**
 * The console's only way to talk to the node.
 *
 * The UI reads a snapshot, subscribes to changes, and sends commands. Each
 * command resolves once the node has applied it; the new state then arrives
 * through `subscribe`. A real implementation maps this onto the node's local
 * HTTP API (commands) and an event stream such as SSE or a WebSocket
 * (`subscribe`). See ./mock for the in-memory sample implementation.
 */
export interface NodeClient {
  /** Loads the current snapshot. */
  load(): Promise<NodeSnapshot>;
  /** Called with a fresh snapshot whenever node state changes. Returns an unsubscribe function. */
  subscribe(listener: (snapshot: NodeSnapshot) => void): () => void;

  signStamp(stampId: string, method: SignMethod): Promise<void>;
  rejectStamp(stampId: string): Promise<void>;
  /** Fetches the parameters behind a Stamp. They never leave the node. */
  inspectStamp(stampId: string): Promise<StampInspection>;

  setNhiState(nhiId: string, command: NhiCommand): Promise<void>;
  /** Suspends every running NHI at once (manual kill-switch). */
  suspendAll(): Promise<void>;

  /** Runs the conformance vectors against every invariant. */
  runConformance(): Promise<void>;
  /** Recomputes every hash in the audit chain. */
  verifyChain(): Promise<ChainStatus>;

  /**
   * Sample-only: makes a running NHI ask for a Stamp. Real nodes leave this
   * undefined and the console hides the button.
   */
  simulateStampRequest?(): Promise<Stamp>;
}

/** Thrown by a client when a command is refused. `message` is shown to the user. */
export class NodeCommandError extends Error {
  override name = "NodeCommandError";
}
