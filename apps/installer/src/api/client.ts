import type {
  BootEntry,
  BootUnit,
  InstallEvent,
  InstallPlan,
  InstallRun,
  MachineFacts,
  NodeIdentity,
  Partition,
  Profile,
  UnlockResult,
} from "./types";

/**
 * Everything the installer UI needs from the machine. Both front ends (GUI and text-mode)
 * use the same client, so they show the same facts, copy and actions.
 */
export interface InstallerClient {
  probe(): Promise<MachineFacts>;
  profiles(): Profile[];
  /** Partition layout for a disk of this size. */
  layout(diskBytes: number): Partition[];
  /** Generate the Ed25519 node key, seal it to the TPM and derive the recovery phrase. */
  createIdentity(): Promise<NodeIdentity>;
  /** Start writing. Events arrive in order; the run ends with `done` or `failed`. */
  install(plan: InstallPlan, onEvent: (e: InstallEvent) => void): InstallRun;
  restart(): void;
}

/** The boot path: boot menu entries, the units the splash reports, and the disk unlock prompt. */
export interface BootClient {
  entries(): BootEntry[];
  defaultEntry: string;
  timeoutSec: number;
  units(entryId: string): BootUnit[];
  unlock(passphrase: string): Promise<UnlockResult>;
}
