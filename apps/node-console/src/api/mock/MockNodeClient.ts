/**
 * In-memory NodeClient with illustrative sample data.
 *
 * It behaves like a node: Stamps expire, telemetry drifts, invariants are
 * re-checked, and every command appends to a real SHA-256 hash chain. Swap it
 * for a client that calls the node's local API when one exists.
 */
import { NodeCommandError, type NodeClient } from "../client";
import type {
  ChainStatus,
  NhiCommand,
  NodeSnapshot,
  SignMethod,
  Stamp,
  StampInspection,
} from "../types";
import { nextEntry, randomHex, sha256, verifyChain, type NewEntry } from "../../lib/chain";
import { utcClock } from "../../lib/format";
import {
  BOOT_LOG,
  NODE_ID,
  NODE_KEY,
  NODE_VERSION,
  SAMPLE_PARAMS,
  STAMP_TEMPLATES,
  sampleInvariants,
  sampleNhis,
  sampleSkills,
  type StampTemplate,
} from "./sampleData";

export interface MockNodeClientOptions {
  /** Clock, for tests. Defaults to Date.now. */
  now?: () => number;
  /** Run the background timers (expiry, telemetry, re-checks). Defaults to true. */
  live?: boolean;
  /** Simulated latency for commands, in ms. Defaults to 0. */
  latencyMs?: number;
  /** Delay before a hardware-key signature completes, in ms. Defaults to 900. */
  fido2DelayMs?: number;
}

const RUNNING = new Set(["operational", "delegation"]);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export class MockNodeClient implements NodeClient {
  private state: NodeSnapshot | null = null;
  private ready: Promise<void> | null = null;
  private listeners = new Set<(s: NodeSnapshot) => void>();
  private queue: Promise<unknown> = Promise.resolve();
  private timers: ReturnType<typeof setInterval>[] = [];
  private stampSeq = 0;
  private readonly now: () => number;
  private readonly opts: Required<Omit<MockNodeClientOptions, "now">>;

  constructor(options: MockNodeClientOptions = {}) {
    this.now = options.now ?? Date.now;
    this.opts = {
      live: options.live ?? true,
      latencyMs: options.latencyMs ?? 0,
      fido2DelayMs: options.fido2DelayMs ?? 900,
    };
  }

  load(): Promise<NodeSnapshot> {
    return this.booted().then(() => this.snapshot());
  }

  private booted(): Promise<void> {
    return (this.ready ??= this.boot());
  }

  subscribe(listener: (s: NodeSnapshot) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Stops the background timers. */
  dispose(): void {
    this.timers.forEach(clearInterval);
    this.timers = [];
    this.listeners.clear();
  }

  signStamp(stampId: string, method: SignMethod): Promise<void> {
    return this.command(async (s) => {
      const st = this.pendingStamp(s, stampId);
      if (method.kind === "pin" && !/^\d{6,8}$/.test(method.pin)) {
        throw new NodeCommandError("Enter 6 to 8 digits.");
      }
      if (method.kind === "fido2") await sleep(this.opts.fido2DelayMs);
      if (st.status !== "pending") throw new NodeCommandError("This Stamp is no longer pending.");
      st.status = "signed";
      st.jti = `${randomHex(2).toUpperCase()}…${randomHex(1).toUpperCase()}`;
      st.closedNote = `Signed ${utcClock(new Date(this.now()))} UTC`;
      const how = method.kind === "pin" ? "PIN" : "FIDO2 key";
      await this.append({ event: "STAMP.SIGNED", subject: st.passport, check: `sig ok · ${how}`, cls: "ok" });
      await this.append({ event: "GATE.VERIFIED", subject: st.skill.split("@")[0] ?? st.skill, check: "hash match", cls: "ok" });
      await this.append({ event: "ACTION.EXECUTED", subject: st.action, check: "exit 0", cls: "ok" });
    });
  }

  rejectStamp(stampId: string): Promise<void> {
    return this.command(async (s) => {
      const st = this.pendingStamp(s, stampId);
      st.status = "rejected";
      st.closedNote = `Rejected ${utcClock(new Date(this.now()))} UTC`;
      await this.append({ event: "STAMP.REJECTED", subject: st.passport, check: "sig ok", cls: "ok" });
    });
  }

  async inspectStamp(stampId: string): Promise<StampInspection> {
    await this.booted();
    const s = this.state!;
    const st = s.stamps.find((x) => x.id === stampId);
    if (!st) throw new NodeCommandError("Unknown Stamp.");
    const params = SAMPLE_PARAMS[st.action] ?? [];
    const recomputedHash = await stampHash(st.action, params, st.nonce);
    return { params, recomputedHash, matches: recomputedHash === st.paramHash };
  }

  setNhiState(nhiId: string, command: NhiCommand): Promise<void> {
    return this.command(async (s) => {
      const n = s.nhis.find((x) => x.id === nhiId);
      if (!n) throw new NodeCommandError(`Unknown NHI ${nhiId}.`);
      if (command === "suspend") {
        if (!RUNNING.has(n.state)) throw new NodeCommandError(`${nhiId} is not running.`);
        n.state = "suspended";
        await this.append({ event: "NHI.SUSPENDED", subject: nhiId, check: "sig ok", cls: "ok" });
      } else if (command === "resume") {
        if (n.state !== "suspended") throw new NodeCommandError(`${nhiId} is not suspended.`);
        n.state = "operational";
        await this.append({ event: "NHI.RESUMED", subject: nhiId, check: "sig ok", cls: "ok" });
      } else {
        if (n.state === "revoked") throw new NodeCommandError(`${nhiId} is already revoked.`);
        n.state = "revoked";
        await this.append({ event: "NHI.REVOKED", subject: nhiId, check: "sig ok", cls: "ok" });
        for (const st of s.stamps) {
          if (st.nhi === nhiId && st.status === "pending") {
            st.status = "expired";
            st.closedNote = "Voided by revoke";
            await this.append({ event: "STAMP.VOIDED", subject: st.passport, check: "revoked", cls: "warn" });
          }
        }
      }
    });
  }

  suspendAll(): Promise<void> {
    return this.command(async (s) => {
      for (const n of s.nhis) {
        if (RUNNING.has(n.state)) {
          n.state = "suspended";
          await this.append({ event: "NHI.SUSPENDED", subject: n.id, check: "sig ok", cls: "ok" });
        }
      }
      await this.append({ event: "KILLSWITCH.MANUAL", subject: `node ${NODE_ID}`, check: "sig ok", cls: "warn" });
    });
  }

  runConformance(): Promise<void> {
    return this.command(async (s) => {
      const t = this.now();
      s.invariants.forEach((v) => (v.checkedAt = t));
      const holding = s.invariants.filter((v) => !v.trip).length;
      await this.append({
        event: "CONFORMANCE.RUN",
        subject: "vectors v3.2",
        check: `${holding}/${s.invariants.length} hold`,
        cls: holding === s.invariants.length ? "ok" : "warn",
      });
    });
  }

  verifyChain(): Promise<ChainStatus> {
    return this.command(async (s) => {
      s.chain = { ...(await verifyChain(s.log)), verifiedAt: this.now() };
      return s.chain;
    });
  }

  simulateStampRequest(): Promise<Stamp> {
    return this.command(async (s) => {
      const live = STAMP_TEMPLATES.filter((t) => s.nhis.some((n) => n.id === t.nhi && RUNNING.has(n.state)));
      if (!live.length) throw new NodeCommandError("No NHI is running, so nothing can ask for a Stamp.");
      const t = live[Math.floor(Math.random() * live.length)]!;
      return structuredClone(await this.makeStamp({ ...t, ttl: 300 }));
    });
  }

  // ---------------------------------------------------------------- internals

  private async boot(): Promise<void> {
    const now = this.now();
    this.state = {
      node: { id: NODE_ID, version: NODE_VERSION, localStatus: "operational" },
      nhis: sampleNhis(),
      skills: sampleSkills(),
      invariants: sampleInvariants(now),
      stamps: [],
      log: [],
      chain: { ok: true, at: 0, verifiedAt: now },
    };
    for (const e of BOOT_LOG) await this.append(e);
    for (const t of STAMP_TEMPLATES) await this.makeStamp(t);
    this.state.chain = { ...(await verifyChain(this.state.log)), verifiedAt: this.now() };
    if (this.opts.live) this.startTimers();
  }

  private startTimers(): void {
    // Stamps expire on the node, not in the browser.
    this.timers.push(setInterval(() => void this.expireStamps(), 1000));
    // Telemetry drifts every 5 s.
    this.timers.push(
      setInterval(() => {
        const s = this.state;
        if (!s) return;
        for (const sk of s.skills) {
          if (sk.state !== "operational") continue;
          for (const k of ["cpu", "mem", "io"] as const) {
            sk.usage[k] = Math.min(0.97, Math.max(0.02, sk.usage[k] + (Math.random() - 0.5) * 0.08));
          }
        }
        this.emit();
      }, 5000),
    );
    // The Control Plane re-checks invariants every 30 s.
    this.timers.push(
      setInterval(() => {
        const s = this.state;
        if (!s) return;
        const t = this.now();
        s.invariants.forEach((v) => (v.checkedAt = t));
        this.emit();
      }, 30000),
    );
  }

  /** Expires pending Stamps whose time is up. Public for tests. */
  expireStamps(): Promise<void> {
    return this.command(async (s) => {
      const now = this.now();
      for (const st of s.stamps) {
        if (st.status === "pending" && st.expiresAt <= now) {
          st.status = "expired";
          st.closedNote = `Expired ${utcClock(new Date(now))} UTC`;
          await this.append({ event: "STAMP.EXPIRED", subject: st.passport, check: "nothing ran", cls: "warn" });
        }
      }
    }, false);
  }

  private async makeStamp(t: StampTemplate): Promise<Stamp> {
    const s = this.state!;
    const params = SAMPLE_PARAMS[t.action] ?? [];
    const nonce = randomHex(2);
    const st: Stamp = {
      id: `s${++this.stampSeq}`,
      nhi: t.nhi,
      verb: t.verb,
      action: t.action,
      skill: t.skill,
      unit: t.unit,
      passport: t.passport,
      withheld: t.withheld,
      nonce,
      paramHash: await stampHash(t.action, params, nonce),
      nodeKey: NODE_KEY,
      status: "pending",
      expiresAt: this.now() + t.ttl * 1000,
    };
    s.stamps.push(st);
    const did = s.nhis.find((n) => n.id === t.nhi)?.did ?? t.nhi;
    await this.append({ event: "STAMP.REQUESTED", subject: did.replace("did:trinity:", ""), check: "pending", cls: "pend" });
    return st;
  }

  private pendingStamp(s: NodeSnapshot, id: string): Stamp {
    const st = s.stamps.find((x) => x.id === id);
    if (!st) throw new NodeCommandError("Unknown Stamp.");
    if (st.status !== "pending") throw new NodeCommandError("This Stamp is no longer pending.");
    return st;
  }

  private async append(e: NewEntry): Promise<void> {
    const s = this.state!;
    s.log.push(await nextEntry(s.log, e, new Date(this.now())));
  }

  /** Serialises commands so audit entries chain in order, then publishes the new state. */
  private command<T>(fn: (s: NodeSnapshot) => Promise<T>, latency = true): Promise<T> {
    const run = async () => {
      await this.booted();
      const s = this.state!;
      if (latency && this.opts.latencyMs) await sleep(this.opts.latencyMs);
      try {
        return await fn(s);
      } finally {
        this.emit();
      }
    };
    const p = this.queue.then(run, run);
    this.queue = p.catch(() => undefined);
    return p;
  }

  private snapshot(): NodeSnapshot {
    return structuredClone(this.state!);
  }

  private emit(): void {
    if (!this.state || !this.listeners.size) return;
    const snap = this.snapshot();
    this.listeners.forEach((l) => l(snap));
  }
}

/** Hash that binds a Stamp to its exact parameters, nonce and node. */
export function stampHash(action: string, params: Array<[string, string]>, nonce: string): Promise<string> {
  return sha256(JSON.stringify({ a: action, p: params, n: nonce, node: NODE_ID }));
}
