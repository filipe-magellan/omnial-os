/**
 * Hash-chained audit log helpers, using real SHA-256 from Web Crypto.
 *
 * Each entry's hash covers the previous entry's hash, so changing or removing
 * any entry breaks every hash after it.
 */
import type { AuditEntry, CheckClass } from "../api/types";

export const GENESIS = "0".repeat(64);

export function toHex(buf: ArrayBuffer | Uint8Array): string {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function sha256(input: string): Promise<string> {
  return toHex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input)));
}

export function randomHex(bytes: number): string {
  return toHex(crypto.getRandomValues(new Uint8Array(bytes)));
}

/** Canonical string an entry's hash is computed over. */
export function entryPreimage(e: Pick<AuditEntry, "prev" | "seq" | "time" | "event" | "subject" | "check">): string {
  return [e.prev, e.seq, e.time, e.event, e.subject, e.check].join("|");
}

export interface NewEntry {
  event: string;
  subject: string;
  check: string;
  cls: CheckClass;
  trip?: boolean;
}

/** Builds the next entry for `log` without mutating it. */
export async function nextEntry(log: readonly AuditEntry[], entry: NewEntry, now = new Date(), firstSeq = 4801): Promise<AuditEntry> {
  const last = log[log.length - 1];
  const prev = last ? last.hash : GENESIS;
  const seq = last ? last.seq + 1 : firstSeq;
  const time = now.toISOString();
  const base = { prev, seq, time, event: entry.event, subject: entry.subject, check: entry.check };
  return { ...base, cls: entry.cls, trip: !!entry.trip, hash: await sha256(entryPreimage(base)) };
}

/** Recomputes every hash. Returns the last good seq, or the first bad one. */
export async function verifyChain(log: readonly AuditEntry[]): Promise<{ ok: boolean; at: number }> {
  let prev = GENESIS;
  for (const e of log) {
    if (e.prev !== prev) return { ok: false, at: e.seq };
    if ((await sha256(entryPreimage(e))) !== e.hash) return { ok: false, at: e.seq };
    prev = e.hash;
  }
  const last = log[log.length - 1];
  return { ok: true, at: last ? last.seq : 0 };
}
