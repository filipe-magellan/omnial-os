/**
 * Sample-machine switches for reviewing every state of the screens. They are read from the
 * hash query, e.g. `#install?tpm=0` or `#boot?unlock=1`, and only affect the mock clients.
 */
export interface Scenario {
  /** TPM 2.0 present (default true). `tpm=0` shows the halt panel on Welcome. */
  tpm: boolean;
  /** Secure Boot on (default true). `secureboot=0` shows the caution badge. */
  secureBoot: boolean;
  /** Install step id that fails, e.g. `fail=usr-b`. */
  fail?: string;
  /** Boot stops for the LUKS2 passphrase (TPM policy asks for one). */
  unlock: boolean;
  /** Speed multiplier for simulated work; `speed=10` for quick reviews, tests use a large value. */
  speed: number;
}

export function parseScenario(params: URLSearchParams): Scenario {
  const flag = (k: string, dflt: boolean) => (params.has(k) ? params.get(k) !== "0" : dflt);
  const speed = Number(params.get("speed") ?? "1");
  return {
    tpm: flag("tpm", true),
    secureBoot: flag("secureboot", true),
    fail: params.get("fail") ?? undefined,
    unlock: flag("unlock", false),
    speed: Number.isFinite(speed) && speed > 0 ? speed : 1,
  };
}

export const DEFAULT_SCENARIO: Scenario = parseScenario(new URLSearchParams());
