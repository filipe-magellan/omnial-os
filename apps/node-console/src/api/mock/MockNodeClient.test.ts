import { afterEach, describe, expect, it } from "vitest";
import { MockNodeClient, stampHash } from "./MockNodeClient";
import { verifyChain } from "../../lib/chain";

let client: MockNodeClient;
afterEach(() => client?.dispose());

const make = (now = () => Date.now()) => (client = new MockNodeClient({ live: false, fido2DelayMs: 0, now }));

describe("MockNodeClient", () => {
  it("boots with sample state and a verified chain", async () => {
    const s = await make().load();
    expect(s.nhis).toHaveLength(5);
    expect(s.stamps.filter((x) => x.status === "pending")).toHaveLength(3);
    expect(s.log).toHaveLength(10);
    expect(s.chain.ok).toBe(true);
    expect((await verifyChain(s.log)).ok).toBe(true);
  });

  it("returns copies, so the UI cannot mutate node state", async () => {
    const c = make();
    const a = await c.load();
    a.nhis[0]!.state = "revoked";
    expect((await c.load()).nhis[0]!.state).toBe("operational");
  });

  it("signs a Stamp with a PIN and appends three entries", async () => {
    const c = make();
    const before = await c.load();
    const updates: number[] = [];
    c.subscribe((s) => updates.push(s.log.length));
    await c.signStamp("s1", { kind: "pin", pin: "123456" });
    const s = await c.load();
    expect(s.stamps[0]!.status).toBe("signed");
    expect(s.log.slice(-3).map((e) => e.event)).toEqual(["STAMP.SIGNED", "GATE.VERIFIED", "ACTION.EXECUTED"]);
    expect(s.log.length).toBe(before.log.length + 3);
    expect(updates.at(-1)).toBe(s.log.length);
    expect((await verifyChain(s.log)).ok).toBe(true);
  });

  it("refuses a bad PIN and a Stamp that is no longer pending", async () => {
    const c = make();
    await expect(c.signStamp("s1", { kind: "pin", pin: "12" })).rejects.toThrow("Enter 6 to 8 digits.");
    await c.rejectStamp("s1");
    await expect(c.signStamp("s1", { kind: "fido2" })).rejects.toThrow("no longer pending");
  });

  it("inspects parameters whose hash matches the request", async () => {
    const c = make();
    const s = await c.load();
    const st = s.stamps[0]!;
    const i = await c.inspectStamp(st.id);
    expect(i.matches).toBe(true);
    expect(i.recomputedHash).toBe(await stampHash(st.action, i.params, st.nonce));
  });

  it("revoking an NHI voids its pending Stamps", async () => {
    const c = make();
    await c.setNhiState("finance-reconciler", "revoke");
    const s = await c.load();
    expect(s.nhis.find((n) => n.id === "finance-reconciler")!.state).toBe("revoked");
    expect(s.stamps.find((x) => x.nhi === "finance-reconciler")!.status).toBe("expired");
    expect(s.log.at(-1)!.event).toBe("STAMP.VOIDED");
    await expect(c.setNhiState("finance-reconciler", "resume")).rejects.toThrow();
  });

  it("suspend all freezes every running NHI and logs the kill-switch", async () => {
    const c = make();
    await c.suspendAll();
    const s = await c.load();
    expect(s.nhis.filter((n) => n.state === "operational" || n.state === "delegation")).toHaveLength(0);
    expect(s.log.at(-1)!.event).toBe("KILLSWITCH.MANUAL");
    await expect(c.simulateStampRequest()).rejects.toThrow("No NHI is running");
  });

  it("expires Stamps when their time is up", async () => {
    let t = Date.now();
    const c = make(() => t);
    await c.load();
    t += 10 * 60 * 1000;
    await c.expireStamps();
    const s = await c.load();
    expect(s.stamps.every((x) => x.status === "expired")).toBe(true);
    expect(s.log.at(-1)!.event).toBe("STAMP.EXPIRED");
  });

  it("serialises concurrent commands into one valid chain", async () => {
    const c = make();
    await Promise.all([c.runConformance(), c.rejectStamp("s2"), c.setNhiState("ops-watcher", "suspend"), c.runConformance()]);
    const s = await c.load();
    expect((await verifyChain(s.log)).ok).toBe(true);
    expect((await c.verifyChain()).ok).toBe(true);
  });
});
