import type { BootClient, InstallerClient } from "./client";
import { MockBootClient, MockInstallerClient } from "./mock/MockClients";
import type { Scenario } from "./scenario";

export type * from "./types";
export type { BootClient, InstallerClient } from "./client";
export { parseScenario, type Scenario } from "./scenario";

/**
 * Picks the implementations. Only the sample machine exists today; a real installer backend
 * (e.g. a local HTTP API served by the installer image) would be returned from here.
 */
export function createClients(scenario: Scenario): { installer: InstallerClient; boot: BootClient } {
  return { installer: new MockInstallerClient(scenario), boot: new MockBootClient(scenario) };
}
