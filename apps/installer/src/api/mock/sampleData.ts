/**
 * Sample machine for the installer and boot screens.
 *
 * Values marked GUESS are not in the design system and need confirming against the real
 * image build and installer backend.
 */
import type { BootEntry, BootUnit, Disk, InstallStepInfo, MachineFacts, Profile } from "../types";

export const GB = 1e9;
export const GiB = 2 ** 30;

export const IMAGE_VERSION = "3.1.0";

export const DISKS: Disk[] = [
  { device: "nvme0n1", model: "Samsung PM9A1", sizeBytes: 1.0e12, contents: "data" },
  // GUESS: a second, empty disk so the disk choice has something to choose.
  { device: "nvme1n1", model: "WD Black SN850X", sizeBytes: 2.0e12, contents: "empty" },
  { device: "sda", model: "SanDisk Extreme", sizeBytes: 64 * GB, contents: "install-media" },
];

export function machineFacts(opts: { tpm: boolean; secureBoot: boolean }): MachineFacts {
  return {
    image: { version: IMAGE_VERSION, signature: "ed25519:9aQ2…Lx7", signatureVerified: true },
    tpm: opts.tpm ? { present: true, version: "2.0" } : { present: false },
    secureBoot: opts.secureBoot ? "on" : "off",
    disks: DISKS,
    // GUESS: the language and keyboard lists; the real installer reads them from the image.
    languages: [
      { id: "en-US", label: "English (United States)" },
      { id: "en-GB", label: "English (United Kingdom)" },
      { id: "pt-PT", label: "Português (Portugal)" },
      { id: "pt-BR", label: "Português (Brasil)" },
      { id: "de-DE", label: "Deutsch" },
      { id: "fr-FR", label: "Français" },
    ],
    keyboards: [
      { id: "us", label: "US" },
      { id: "gb", label: "UK" },
      { id: "pt", label: "Portuguese" },
      { id: "br-abnt2", label: "Brazilian (ABNT2)" },
      { id: "de", label: "German" },
      { id: "fr", label: "French (AZERTY)" },
    ],
  };
}

export const PROFILES: Profile[] = [
  {
    id: "workstation",
    name: "Workstation node",
    summary: "Desktop shell and local Tier 1 inference.",
    inferenceTier: "Tier 1, local",
    controlPlane: "outbound only",
    minDiskBytes: 256 * GB, // GUESS
  },
  {
    id: "headless",
    name: "Headless node",
    summary: "No shell. Managed through local skills.",
    inferenceTier: "Tier 1, local", // GUESS
    controlPlane: "outbound only",
    minDiskBytes: 128 * GB, // GUESS
  },
  {
    id: "airgapped",
    name: "Air-gapped node",
    summary: "Disconnected mode. No Control Plane link.",
    inferenceTier: "Tier 1, local", // GUESS
    controlPlane: "none",
    minDiskBytes: 128 * GB, // GUESS
    note: "Updates arrive by signed media only.",
  },
];

/** GUESS: /usr slot size. The design system names the partitions but not their sizes. */
export const USR_SLOT_BYTES = 8 * GiB;
export const ESP_BYTES = 1 * GiB;

/**
 * GUESS: the install steps and their sizes. The design system asks for one linear bar,
 * an OK / current / pending list and measured counts such as `4.1 of 12.0 GB`.
 */
export const INSTALL_STEPS: InstallStepInfo[] = [
  { id: "verify", label: "Verify image signature", writes: false, bytes: 0.4 * GB },
  { id: "partition", label: "Partition the disk", writes: true, bytes: 0.1 * GB },
  { id: "luks", label: "Encrypt sovereign-memory (LUKS2)", writes: true, bytes: 0.3 * GB },
  { id: "usr-a", label: "Write /usr A (squashfs, dm-verity)", writes: true, bytes: 5.2 * GB },
  { id: "usr-b", label: "Write /usr B (squashfs, dm-verity)", writes: true, bytes: 5.2 * GB },
  { id: "esp", label: "Install boot loader and signed UKI", writes: true, bytes: 0.3 * GB },
  { id: "seal", label: "Seal disk key to TPM 2.0", writes: true, bytes: 0.2 * GB },
  { id: "identity", label: "Write node identity", writes: true, bytes: 0.3 * GB },
];

/** The public BIP39 test vector. Sample data only: it must never protect a real node. */
export const TEST_VECTOR_WORDS = [...Array<string>(23).fill("abandon"), "art"];

/** GUESS: a sample fingerprint in OpenSSH SHA256 form. */
export const SAMPLE_FINGERPRINT = "SHA256:q3Vb7mR0xT2kN9cJ4wE8hL1sY6pA5dZ0uF7gK3nB2oQ";

export const BOOT_ENTRIES: BootEntry[] = [
  { id: "a", title: `Trinity.OS ${IMAGE_VERSION} (image A, signed)`, kind: "image", version: IMAGE_VERSION },
  { id: "b", title: "Trinity.OS 3.0.4 (image B, rollback)", kind: "image", version: "3.0.4" },
  { id: "firmware", title: "Firmware setup", kind: "firmware" },
];

/** GUESS: the boot units. The splash shows `status`; the verbose console prints `line`. */
export function bootUnits(version: string, slot: "A" | "B", unlock: boolean): BootUnit[] {
  return [
    { id: "uki", status: "Verifying the boot image", line: "Verified UKI signature ed25519:9aQ2…Lx7", tag: "OK", ms: 700 },
    { id: "pcr", status: "Measuring boot into the TPM", line: "Measured UKI into PCR 11 (signed policy)", tag: "OK", ms: 500 },
    { id: "usr", status: `Mounting /usr ${slot}`, line: `Mounted /usr ${slot} read-only, dm-verity root hash verified`, tag: "OK", ms: 800 },
    {
      id: "unlock",
      status: "Unlocking sovereign-memory",
      line: unlock ? "Unlocked sovereign-memory with passphrase" : "Unlocked sovereign-memory with TPM 2.0 (PCR 7 + 11)",
      tag: "OK",
      ms: 700,
      unlock,
    },
    { id: "keys", status: "Unsealing identity keys", line: "Unsealed node identity key n-03f1", tag: "OK", ms: 900 },
    { id: "inv", status: "Checking invariants", line: "Invariants I-1 to I-7 hold", tag: "OK", ms: 600 },
    { id: "notary", status: "Connecting to the Notary", line: "Notary link: outbound only, hashes only", tag: "INFO", ms: 500 },
    { id: "tier4", status: "Starting inference", line: "Tier 4 inference: no attested remote configured", tag: "SKIP", ms: 300 },
    { id: "node", status: "Starting the node", line: "Started trinity-node.service", tag: "OK", ms: 700 },
    { id: "done", status: "Ready", line: `Image ${version} booted; ${slot === "A" ? "3.0.4" : IMAGE_VERSION} kept for rollback`, tag: "INFO", ms: 300 },
  ];
}

/** Sample disk passphrase for the unlock prompt. */
export const SAMPLE_PASSPHRASE = "trinity";
export const UNLOCK_ATTEMPTS = 3;
