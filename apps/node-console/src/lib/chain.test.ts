import { describe, expect, it } from "vitest";
import { GENESIS, nextEntry, sha256, verifyChain } from "./chain";
import type { AuditEntry } from "../api/types";

const build = async (n: number) => {
  const log: AuditEntry[] = [];
  for (let i = 0; i < n; i++) log.push(await nextEntry(log, { event: `E${i}`, subject: "s", check: "ok", cls: "ok" }));
  return log;
};

describe("audit hash chain", () => {
  it("hashes with real SHA-256", async () => {
    expect(await sha256("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });

  it("links each entry to the previous hash", async () => {
    const log = await build(3);
    expect(log[0]!.prev).toBe(GENESIS);
    expect(log[0]!.seq).toBe(4801);
    expect(log[1]!.prev).toBe(log[0]!.hash);
    expect(log[2]!.seq).toBe(4803);
    expect(await verifyChain(log)).toEqual({ ok: true, at: 4803 });
  });

  it("detects an edited entry", async () => {
    const log = await build(4);
    log[1] = { ...log[1]!, subject: "tampered" };
    expect(await verifyChain(log)).toEqual({ ok: false, at: 4802 });
  });

  it("detects a removed entry", async () => {
    const log = await build(4);
    log.splice(2, 1);
    expect(await verifyChain(log)).toEqual({ ok: false, at: 4804 });
  });
});
