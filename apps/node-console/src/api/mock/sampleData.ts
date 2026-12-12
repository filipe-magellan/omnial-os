/**
 * Illustrative sample state for the node console. Nothing here is real.
 */
import type { Invariant, Nhi, Skill } from "../types";
import type { NewEntry } from "../../lib/chain";

export const NODE_ID = "n-03f1";
export const NODE_VERSION = "trinity-node 2026.12.08";
export const NODE_KEY = "4KcQ…rT2";
export const ORG_CA = "org CA ed25519:9Lw2…pQ7";

export const sampleNhis = (): Nhi[] => [
  {
    id: "finance-reconciler",
    did: "did:trinity:nhi:7Hq3…uV9",
    state: "operational",
    passport: "pp-0042",
    inferenceTier: "Tier 1, local only",
    skills: ["skill-sepa-bank", "skill-mail-imap"],
    modes: [
      { action: "payments.transfer.create", mode: "manual", limit: "Every transfer needs a Stamp" },
      { action: "payments.balance.read", mode: "auto", limit: "Up to 120 an hour" },
      { action: "mail.message.read", mode: "auto", limit: 'Inbox "invoices" only' },
      { action: "mail.message.send", mode: "collab", limit: "Draft shown on node before send" },
    ],
  },
  {
    id: "ops-watcher",
    did: "did:trinity:nhi:Bc81…a4D",
    state: "operational",
    passport: "pp-0047",
    inferenceTier: "Tier 1, local only",
    skills: ["skill-shell-ro", "skill-telegram"],
    modes: [
      { action: "host.metrics.read", mode: "auto", limit: "Every 10 s" },
      { action: "service.restart", mode: "manual", limit: "Stamp per restart, 2 per 10 min" },
      { action: "telegram.message.send", mode: "auto", limit: "At most 20 an hour" },
    ],
  },
  {
    id: "inbox-triage",
    did: "did:trinity:nhi:Rr5e…0Kz",
    state: "delegation",
    passport: "pp-0051",
    inferenceTier: "Tier 2, local with redacted fallback",
    skills: ["skill-mail-imap", "skill-calendar"],
    modes: [
      { action: "mail.label.apply", mode: "auto", limit: "Labels from an allow-list" },
      { action: "calendar.event.create", mode: "manual", limit: "Stamp per event" },
      { action: "mail.message.send", mode: "manual", limit: "Stamp per message" },
    ],
  },
  {
    id: "research-scout",
    did: "did:trinity:nhi:Qm2x…k1P",
    state: "suspended",
    passport: "pp-0039",
    inferenceTier: "Tier 1, local only",
    skills: ["skill-browser"],
    modes: [
      { action: "web.page.fetch", mode: "auto", limit: "Allow-listed domains" },
      { action: "files.write", mode: "collab", limit: "Workspace folder only" },
    ],
  },
  {
    id: "invoice-drafter",
    did: "did:trinity:nhi:—",
    state: "binding",
    passport: "pp-0055 (draft)",
    inferenceTier: "Tier 1, local only",
    skills: ["skill-docs"],
    modes: [{ action: "docs.create", mode: "collab", limit: "Not yet issued" }],
  },
];

const skill = (id: string, version: string, unit: string, state: Skill["state"], usage: Skill["usage"], limits: Skill["limits"]): Skill => ({
  id,
  version,
  unit,
  state,
  usage,
  limits,
  signedBy: ORG_CA,
});

export const sampleSkills = (): Skill[] => [
  skill("skill-sepa-bank", "1.4.2", "trinity-skill-sepa.service", "operational", { cpu: 0.34, mem: 0.71, pids: 0.62, io: 0.2 }, { cpu: 50, mem: 512, pids: 64, io: 8 }),
  skill("skill-mail-imap", "2.0.0", "trinity-skill-imap.service", "operational", { cpu: 0.12, mem: 0.44, pids: 0.25, io: 0.35 }, { cpu: 50, mem: 256, pids: 32, io: 16 }),
  skill("skill-shell-ro", "0.6.1", "trinity-skill-shell.service", "operational", { cpu: 0.18, mem: 0.22, pids: 0.4, io: 0.1 }, { cpu: 25, mem: 128, pids: 32, io: 4 }),
  skill("skill-telegram", "1.1.0", "trinity-skill-telegram.service", "operational", { cpu: 0.05, mem: 0.3, pids: 0.18, io: 0.05 }, { cpu: 20, mem: 128, pids: 16, io: 2 }),
  skill("skill-calendar", "0.9.4", "trinity-skill-cal.service", "operational", { cpu: 0.07, mem: 0.38, pids: 0.2, io: 0.08 }, { cpu: 20, mem: 128, pids: 16, io: 2 }),
  skill("skill-browser", "0.9.1", "trinity-skill-browser.service", "revoked", { cpu: 0, mem: 0, pids: 0, io: 0 }, { cpu: 100, mem: 1024, pids: 128, io: 32 }),
];

const INVARIANTS: Array<[string, string]> = [
  ["I-1", "Control Plane blindness"],
  ["I-2", "Sovereign inference boundary"],
  ["I-3", "No inbound access"],
  ["I-4", "Credential sovereignty"],
  ["I-5", "No skill lateral movement"],
  ["I-6", "Action-level authority"],
  ["I-7", "Delegation, not impersonation"],
];

export const sampleInvariants = (now: number): Invariant[] =>
  INVARIANTS.map(([id, name]) => ({
    id,
    name,
    trip:
      id === "I-5"
        ? "Tripped 02:41:07. skill-browser opened a socket to skill-sepa-bank. Kill-switch fired: skill-browser revoked, research-scout suspended."
        : null,
    checkedAt: now,
  }));

/** This morning's incident, replayed into a real hash chain at start-up. */
export const BOOT_LOG: NewEntry[] = [
  { event: "NODE.BOOT", subject: NODE_ID, check: "uki sig ok", cls: "ok" },
  { event: "TPM.UNSEAL", subject: "pp-0042", check: "pcr match", cls: "ok" },
  { event: "STAMP.SIGNED", subject: "pp-0042", check: "sig ok · FIDO2 key", cls: "ok" },
  { event: "GATE.VERIFIED", subject: "skill-sepa-bank", check: "hash match", cls: "ok" },
  { event: "INVARIANT.TRIPPED", subject: "skill-browser", check: "I-5 lateral", cls: "bad", trip: true },
  { event: "SKILL.REVOKED", subject: "skill-browser", check: "kill-switch", cls: "bad", trip: true },
  { event: "NHI.SUSPENDED", subject: "nhi:Qm2x…k1P", check: "sig ok", cls: "ok" },
];

export interface StampTemplate {
  nhi: string;
  verb: string;
  action: string;
  skill: string;
  unit: string;
  passport: string;
  /** Seconds until it expires. */
  ttl: number;
  withheld: string;
}

export const STAMP_TEMPLATES: StampTemplate[] = [
  {
    nhi: "finance-reconciler",
    verb: "create a bank transfer",
    action: "payments.transfer.create",
    skill: "skill-sepa-bank@1.4.2",
    unit: "trinity-skill-sepa.service",
    passport: "pp-0042",
    ttl: 292,
    withheld: "Amount, payee and reference stay on your node.",
  },
  {
    nhi: "ops-watcher",
    verb: "restart a system service",
    action: "service.restart",
    skill: "skill-shell-ro@0.6.1",
    unit: "trinity-skill-shell.service",
    passport: "pp-0047",
    ttl: 171,
    withheld: "The service name and host stay on your node.",
  },
  {
    nhi: "inbox-triage",
    verb: "create a calendar event",
    action: "calendar.event.create",
    skill: "skill-calendar@0.9.4",
    unit: "trinity-skill-cal.service",
    passport: "pp-0051",
    ttl: 540,
    withheld: "Title, attendees and time stay on your node.",
  },
];

/** The parameters behind each sample action. They never leave the node. */
export const SAMPLE_PARAMS: Record<string, Array<[string, string]>> = {
  "payments.transfer.create": [
    ["amount", "EUR 4,180.00"],
    ["payee", "Lisboa Office Supplies Lda"],
    ["iban", "PT50 0002 0123 1234 5678 9015 4"],
    ["reference", "INV-2026-1187"],
  ],
  "service.restart": [
    ["unit", "postgresql.service"],
    ["host", "db-02"],
    ["reason", "replication lag 41 s"],
  ],
  "calendar.event.create": [
    ["title", "Supplier review"],
    ["when", "Tue 15 Dec, 10:00–10:30"],
    ["attendees", "3 people"],
  ],
};
