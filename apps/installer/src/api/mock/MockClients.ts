import type { BootClient, InstallerClient } from "../client";
import type { Scenario } from "../scenario";
import type { InstallEvent, InstallPlan, InstallRun, NodeIdentity, Partition, UnlockResult } from "../types";
import {
  BOOT_ENTRIES,
  ESP_BYTES,
  INSTALL_STEPS,
  PROFILES,
  SAMPLE_FINGERPRINT,
  SAMPLE_PASSPHRASE,
  TEST_VECTOR_WORDS,
  UNLOCK_ATTEMPTS,
  USR_SLOT_BYTES,
  bootUnits,
  machineFacts,
} from "./sampleData";

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Simulated installer: nothing is written anywhere. */
export class MockInstallerClient implements InstallerClient {
  constructor(private readonly scenario: Scenario) {}

  private ms(n: number) {
    return n / this.scenario.speed;
  }

  async probe() {
    await wait(this.ms(300));
    return machineFacts({ tpm: this.scenario.tpm, secureBoot: this.scenario.secureBoot });
  }

  profiles() {
    return PROFILES;
  }

  layout(diskBytes: number): Partition[] {
    return [
      { name: "ESP", detail: "FAT32, boot loader and signed UKIs", sizeBytes: ESP_BYTES },
      { name: "/usr A", detail: "squashfs, dm-verity", sizeBytes: USR_SLOT_BYTES },
      { name: "/usr B", detail: "squashfs, dm-verity", sizeBytes: USR_SLOT_BYTES },
      {
        name: "sovereign-memory",
        detail: "LUKS2, the rest of the disk",
        sizeBytes: diskBytes - ESP_BYTES - 2 * USR_SLOT_BYTES,
        encrypted: true,
      },
    ];
  }

  async createIdentity(): Promise<NodeIdentity> {
    await wait(this.ms(900));
    return {
      fingerprint: SAMPLE_FINGERPRINT,
      sealedTo: "TPM 2.0, PCR 7 + signed PCR 11 policy",
      recoveryWords: TEST_VECTOR_WORDS,
      isTestVector: true,
    };
  }

  install(plan: InstallPlan, onEvent: (e: InstallEvent) => void): InstallRun {
    const steps = INSTALL_STEPS;
    const totalBytes = steps.reduce((n, s) => n + s.bytes, 0);
    let stopped = false;
    let writing = false;
    const tick = this.ms(80);
    // Roughly 14 s at speed 1, at a steady write rate.
    const bytesPerTick = (totalBytes / 14000) * 80;

    const run = async () => {
      let done = 0;
      for (const [index, step] of steps.entries()) {
        if (stopped) return;
        if (step.writes) writing = true;
        onEvent({ type: "step", index, status: "running" });
        onEvent({ type: "log", line: `[ INFO ] ${step.label}${step.id === "partition" ? ` on ${plan.disk}` : ""}` });
        let stepDone = 0;
        const failHere = this.scenario.fail === step.id;
        const failAt = step.bytes * 0.4;
        while (stepDone < step.bytes) {
          await wait(tick);
          if (stopped) return;
          const inc = Math.min(bytesPerTick, step.bytes - stepDone);
          stepDone += inc;
          done += inc;
          onEvent({ type: "progress", doneBytes: done });
          if (failHere && stepDone >= failAt) {
            onEvent({ type: "step", index, status: "fail" });
            const reason = `I/O error writing ${plan.disk} at sector 18874368`;
            onEvent({ type: "log", line: `[ FAIL ] ${step.label}: ${reason}` });
            onEvent({
              type: "failed",
              index,
              reason,
              notChanged: [
                "The install media and its image",
                "Firmware settings and Secure Boot keys",
                ...(steps.slice(index + 1).some((s) => s.id === "seal")
                  ? ["The TPM: no keys were sealed, so nothing needs clearing"]
                  : []),
                "Other disks on this machine",
              ],
            });
            return;
          }
        }
        onEvent({ type: "step", index, status: "ok" });
        onEvent({ type: "log", line: `[  OK  ] ${step.label}` });
      }
      onEvent({ type: "done" });
    };
    void run();

    return {
      steps,
      totalBytes,
      cancel: () => {
        if (writing) return false;
        stopped = true;
        return true;
      },
    };
  }

  restart() {
    window.location.hash = "boot";
  }
}

export class MockBootClient implements BootClient {
  private attempts = UNLOCK_ATTEMPTS;
  readonly defaultEntry = "a";
  readonly timeoutSec = 3;

  constructor(private readonly scenario: Scenario) {}

  entries() {
    return BOOT_ENTRIES;
  }

  units(entryId: string) {
    const e = BOOT_ENTRIES.find((x) => x.id === entryId) ?? BOOT_ENTRIES[0]!;
    return bootUnits(e.version ?? "", entryId === "b" ? "B" : "A", this.scenario.unlock).map((u) => ({
      ...u,
      ms: u.ms / this.scenario.speed,
    }));
  }

  async unlock(passphrase: string): Promise<UnlockResult> {
    await wait(400 / this.scenario.speed);
    if (passphrase === SAMPLE_PASSPHRASE) return { ok: true };
    this.attempts = Math.max(0, this.attempts - 1);
    return { ok: false, attemptsLeft: this.attempts };
  }
}
