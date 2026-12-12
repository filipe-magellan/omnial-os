/**
 * Domain types for the boot surfaces and the first-run installer.
 *
 * Nothing here talks to real hardware yet: the UI reaches the machine only through
 * `InstallerClient` and `BootClient` (see client.ts), and the sample implementation in
 * mock/ simulates them.
 */

export interface ImageInfo {
  version: string;
  /** Short form of the image signing key, e.g. `ed25519:9aQ2…Lx7`. */
  signature: string;
  signatureVerified: boolean;
}

export type DiskContents = "empty" | "data" | "install-media";

export interface Disk {
  device: string;
  model: string;
  sizeBytes: number;
  contents: DiskContents;
}

export interface Choice {
  id: string;
  label: string;
}

export interface MachineFacts {
  image: ImageInfo;
  tpm: { present: boolean; version?: string };
  secureBoot: "on" | "off";
  disks: Disk[];
  languages: Choice[];
  keyboards: Choice[];
}

export type ProfileId = "workstation" | "headless" | "airgapped";

export interface Profile {
  id: ProfileId;
  name: string;
  summary: string;
  inferenceTier: string;
  controlPlane: "outbound only" | "none";
  minDiskBytes: number;
  /** Shown under the card when selected, e.g. how updates arrive. */
  note?: string;
}

export interface NodeIdentity {
  /** Full fingerprint of the Ed25519 node public key. */
  fingerprint: string;
  sealedTo: string;
  /** 24 BIP39 words. */
  recoveryWords: string[];
  /** True when the words are the public BIP39 test vector (sample data only). */
  isTestVector: boolean;
}

export interface Partition {
  name: string;
  detail: string;
  sizeBytes: number;
  encrypted?: boolean;
}

export interface InstallPlan {
  profile: ProfileId;
  disk: string;
  language: string;
  keyboard: string;
  identityFingerprint: string;
}

export interface InstallStepInfo {
  id: string;
  label: string;
  /** False for steps that change nothing on disk; Cancel is offered only while all done steps are non-writing. */
  writes: boolean;
  bytes: number;
}

export type InstallEvent =
  | { type: "step"; index: number; status: "running" | "ok" | "fail" }
  | { type: "progress"; doneBytes: number }
  | { type: "log"; line: string }
  | { type: "done" }
  | { type: "failed"; index: number; reason: string; notChanged: string[] };

export interface InstallRun {
  steps: InstallStepInfo[];
  totalBytes: number;
  /** Only honoured before the first writing step starts. Returns whether it cancelled. */
  cancel(): boolean;
}

export interface BootEntry {
  id: string;
  title: string;
  kind: "image" | "firmware";
  version?: string;
}

export type BootTag = "OK" | "WAIT" | "FAIL" | "INFO" | "SKIP";

export interface BootUnit {
  id: string;
  /** Splash status line while the unit runs, e.g. `Unsealing identity keys`. */
  status: string;
  /** Verbose console line once it finishes. */
  line: string;
  tag: BootTag;
  ms: number;
  /** This unit stops for the LUKS2 passphrase prompt. */
  unlock?: boolean;
}

export type UnlockResult = { ok: true } | { ok: false; attemptsLeft: number };
