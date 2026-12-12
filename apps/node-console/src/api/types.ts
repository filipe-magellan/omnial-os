/**
 * Domain types for the node console.
 *
 * These describe what the Execution Node exposes to its own local console.
 * They are the contract between the UI and a NodeClient: the sample client in
 * ./mock implements it in memory, and a real client talking to the node's
 * local API should return the same shapes.
 */

/** Lifecycle of an NHI (non-human identity) or a skill container. */
export type LifecycleState =
  | "creation"
  | "binding"
  | "delegation"
  | "operational"
  | "suspended"
  | "revoked";

/** How a Passport lets an NHI perform an action. */
export type ActionMode = "manual" | "collab" | "auto";

export interface ActionRule {
  /** Dotted action name, e.g. `payments.transfer.create`. */
  action: string;
  mode: ActionMode;
  /** Human-readable limit, e.g. "Up to 120 an hour". */
  limit: string;
}

export interface Nhi {
  id: string;
  did: string;
  state: LifecycleState;
  /** Passport id, e.g. `pp-0042`. */
  passport: string;
  inferenceTier: string;
  skills: string[];
  modes: ActionRule[];
}

/** cgroup v2 usage, as a fraction of the limit (0..1, 1 = throttled). */
export interface QosUsage {
  cpu: number;
  mem: number;
  pids: number;
  io: number;
}

/** cgroup v2 limits: cpu in ms per period, mem in MiB, pids, io in MB/s. */
export interface QosLimits {
  cpu: number;
  mem: number;
  pids: number;
  io: number;
}

export interface Skill {
  id: string;
  version: string;
  /** systemd unit that hosts the skill container. */
  unit: string;
  state: LifecycleState;
  usage: QosUsage;
  limits: QosLimits;
  signedBy: string;
}

export interface Invariant {
  /** e.g. `I-5`. */
  id: string;
  name: string;
  /** Present when the invariant has tripped; describes what happened. */
  trip: string | null;
  /** Epoch ms of the last check. */
  checkedAt: number;
}

export type StampStatus = "pending" | "signed" | "rejected" | "expired";

export interface Stamp {
  id: string;
  nhi: string;
  /** Verb phrase, e.g. "create a bank transfer". */
  verb: string;
  action: string;
  /** `name@version`. */
  skill: string;
  unit: string;
  passport: string;
  /** Hex sha256 of the canonical parameters. Parameters themselves stay on the node. */
  paramHash: string;
  nonce: string;
  /** Explains what stays on the node. */
  withheld: string;
  nodeKey: string;
  status: StampStatus;
  /** Epoch ms when a pending Stamp expires. */
  expiresAt: number;
  /** Set once closed: human-readable outcome time, e.g. "Signed 14:02:11 UTC". */
  closedNote?: string;
  /** Token id once signed. */
  jti?: string;
}

/** The parameters behind a Stamp, rendered only by the node's own UI. */
export interface StampInspection {
  params: Array<[key: string, value: string]>;
  /** Hash the node recomputed from `params`. */
  recomputedHash: string;
  matches: boolean;
}

export type CheckClass = "ok" | "pend" | "warn" | "bad";

export interface AuditEntry {
  seq: number;
  /** ISO 8601. */
  time: string;
  event: string;
  subject: string;
  check: string;
  cls: CheckClass;
  /** True for entries caused by an invariant trip. */
  trip: boolean;
  prev: string;
  hash: string;
}

export interface ChainStatus {
  ok: boolean;
  /** Last verified seq, or the seq where the chain broke. */
  at: number;
  verifiedAt: number;
}

export interface NodeInfo {
  id: string;
  version: string;
  /** Status of the local plane, e.g. "operational". */
  localStatus: string;
}

/** Everything the console renders, as one snapshot. */
export interface NodeSnapshot {
  node: NodeInfo;
  nhis: Nhi[];
  skills: Skill[];
  invariants: Invariant[];
  stamps: Stamp[];
  log: AuditEntry[];
  chain: ChainStatus;
}

export type SignMethod = { kind: "pin"; pin: string } | { kind: "fido2" };

export type NhiCommand = "suspend" | "resume" | "revoke";
