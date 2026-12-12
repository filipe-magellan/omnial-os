/**
 * Installer state shared by the GUI and the text-mode front end. Both render from this one
 * state and call the same actions, so they always show the same step, copy and primary action.
 */
import { useCallback, useEffect, useMemo, useReducer, useRef } from "react";
import type { InstallerClient } from "../api/client";
import type { Disk, InstallStepInfo, MachineFacts, NodeIdentity, Profile, ProfileId } from "../api/types";
import { pickPositions } from "../lib/format";

export const STEPS = ["Welcome", "Profile", "Disk and encryption", "Identity", "Install", "Done"] as const;
/** Short names for the text-mode title bar. */
export const STEPS_SHORT = ["Welcome", "Profile", "Disk", "Identity", "Install", "Done"] as const;

export type StepStatus = "pending" | "running" | "ok" | "fail";
export type IdPhase = "creating" | "show" | "confirm";

export interface InstallState {
  status: "idle" | "running" | "failed" | "done";
  steps: InstallStepInfo[];
  stepStatus: StepStatus[];
  doneBytes: number;
  totalBytes: number;
  log: string[];
  writing: boolean;
  failure?: { index: number; reason: string; notChanged: string[] };
}

export interface State {
  step: number;
  facts?: MachineFacts;
  language: string;
  keyboard: string;
  profile?: ProfileId;
  disk?: string;
  eraseConfirm: string;
  identity?: NodeIdentity;
  idPhase: IdPhase;
  wordsHidden: boolean;
  confirmPositions: number[];
  confirmInputs: string[];
  confirmError?: string;
  install: InstallState;
}

const EMPTY_INSTALL: InstallState = {
  status: "idle",
  steps: [],
  stepStatus: [],
  doneBytes: 0,
  totalBytes: 0,
  log: [],
  writing: false,
};

const INITIAL: State = {
  step: 0,
  language: "en-US",
  keyboard: "us",
  eraseConfirm: "",
  idPhase: "creating",
  wordsHidden: false,
  confirmPositions: [],
  confirmInputs: ["", "", ""],
  install: EMPTY_INSTALL,
};

type Action =
  | { t: "facts"; facts: MachineFacts }
  | { t: "go"; step: number }
  | { t: "set"; patch: Partial<Pick<State, "language" | "keyboard" | "profile" | "disk" | "eraseConfirm" | "wordsHidden">> }
  | { t: "identity"; identity: NodeIdentity }
  | { t: "wroteDown"; positions: number[] }
  | { t: "confirmInput"; i: number; value: string }
  | { t: "confirmFailed"; message: string }
  | { t: "installStart"; steps: InstallStepInfo[]; totalBytes: number }
  | { t: "installStep"; index: number; status: StepStatus }
  | { t: "installProgress"; doneBytes: number }
  | { t: "installLog"; line: string }
  | { t: "installDone" }
  | { t: "installFailed"; index: number; reason: string; notChanged: string[] }
  | { t: "installCancelled" }
  | { t: "startOver" };

function reducer(s: State, a: Action): State {
  switch (a.t) {
    case "facts":
      return { ...s, facts: a.facts };
    case "go":
      return { ...s, step: a.step, confirmError: a.step === 3 ? s.confirmError : undefined };
    case "set": {
      const next = { ...s, ...a.patch };
      // A new disk choice clears the typed confirmation, so it always names the chosen disk.
      if (a.patch.disk !== undefined && a.patch.disk !== s.disk) next.eraseConfirm = "";
      return next;
    }
    case "identity":
      return { ...s, identity: a.identity, idPhase: "show" };
    case "wroteDown":
      return { ...s, idPhase: "confirm", confirmPositions: a.positions, confirmInputs: ["", "", ""], confirmError: undefined };
    case "confirmInput": {
      const confirmInputs = [...s.confirmInputs];
      confirmInputs[a.i] = a.value;
      return { ...s, confirmInputs };
    }
    case "confirmFailed":
      // A wrong word re-shows the phrase.
      return { ...s, idPhase: "show", wordsHidden: false, confirmError: a.message, confirmInputs: ["", "", ""] };
    case "installStart":
      return {
        ...s,
        step: 4,
        install: {
          ...EMPTY_INSTALL,
          status: "running",
          steps: a.steps,
          totalBytes: a.totalBytes,
          stepStatus: a.steps.map(() => "pending"),
        },
      };
    case "installStep": {
      const stepStatus = [...s.install.stepStatus];
      stepStatus[a.index] = a.status;
      const writing = s.install.writing || (a.status === "running" && !!s.install.steps[a.index]?.writes);
      return { ...s, install: { ...s.install, stepStatus, writing } };
    }
    case "installProgress":
      return { ...s, install: { ...s.install, doneBytes: a.doneBytes } };
    case "installLog":
      return { ...s, install: { ...s.install, log: [...s.install.log, a.line] } };
    case "installDone":
      return { ...s, step: 5, install: { ...s.install, status: "done", doneBytes: s.install.totalBytes } };
    case "installFailed":
      return {
        ...s,
        install: { ...s.install, status: "failed", failure: { index: a.index, reason: a.reason, notChanged: a.notChanged } },
      };
    case "installCancelled":
      return { ...s, step: 2, eraseConfirm: "", install: EMPTY_INSTALL };
    case "startOver":
      return { ...s, step: 2, eraseConfirm: "", install: EMPTY_INSTALL };
  }
}

export interface PrimaryAction {
  label: string;
  danger?: boolean;
  disabled: boolean;
  run: () => void;
}

export interface SecondaryAction {
  label: string;
  run: () => void;
}

export function diskEligible(d: Disk, profile: Profile | undefined): boolean {
  return d.contents !== "install-media" && d.sizeBytes >= (profile?.minDiskBytes ?? 0);
}

export function useInstaller(client: InstallerClient) {
  const [s, dispatch] = useReducer(reducer, INITIAL);
  const runRef = useRef<{ cancel(): boolean } | null>(null);
  const profiles = client.profiles();
  const profile = profiles.find((p) => p.id === s.profile);
  const disk = s.facts?.disks.find((d) => d.device === s.disk);

  useEffect(() => {
    let live = true;
    void client.probe().then((facts) => live && dispatch({ t: "facts", facts }));
    return () => {
      live = false;
    };
  }, [client]);

  // Entering Identity for the first time creates the node key.
  useEffect(() => {
    if (s.step !== 3 || s.identity) return;
    let live = true;
    void client.createIdentity().then((identity) => live && dispatch({ t: "identity", identity }));
    return () => {
      live = false;
    };
  }, [client, s.step, s.identity]);

  const go = useCallback((step: number) => dispatch({ t: "go", step }), []);
  const set = useCallback((patch: Extract<Action, { t: "set" }>["patch"]) => dispatch({ t: "set", patch }), []);
  const setConfirmInput = useCallback((i: number, value: string) => dispatch({ t: "confirmInput", i, value }), []);

  const startInstall = useCallback(() => {
    if (!s.profile || !s.disk || !s.identity) return;
    const run = client.install(
      {
        profile: s.profile,
        disk: s.disk,
        language: s.language,
        keyboard: s.keyboard,
        identityFingerprint: s.identity.fingerprint,
      },
      (e) => {
        switch (e.type) {
          case "step":
            return dispatch({ t: "installStep", index: e.index, status: e.status });
          case "progress":
            return dispatch({ t: "installProgress", doneBytes: e.doneBytes });
          case "log":
            return dispatch({ t: "installLog", line: e.line });
          case "done":
            return dispatch({ t: "installDone" });
          case "failed":
            return dispatch({ t: "installFailed", index: e.index, reason: e.reason, notChanged: e.notChanged });
        }
      },
    );
    runRef.current = run;
    dispatch({ t: "installStart", steps: run.steps, totalBytes: run.totalBytes });
  }, [client, s.profile, s.disk, s.identity, s.language, s.keyboard]);

  const confirmWords = useCallback(() => {
    const words = s.identity?.recoveryWords ?? [];
    const wrong = s.confirmPositions.find((n, i) => (s.confirmInputs[i] ?? "").trim().toLowerCase() !== words[n - 1]);
    if (wrong !== undefined) {
      dispatch({ t: "confirmFailed", message: `Word ${wrong} does not match. Check the phrase on paper against the screen, then try again.` });
      return;
    }
    startInstall();
  }, [s.identity, s.confirmPositions, s.confirmInputs, startInstall]);

  const primary: PrimaryAction | null = useMemo(() => {
    switch (s.step) {
      case 0:
        return { label: "Start installation", disabled: !s.facts || !s.facts.tpm.present, run: () => go(1) };
      case 1:
        return { label: "Use this profile", disabled: !profile, run: () => go(2) };
      case 2: {
        const ok = !!disk && diskEligible(disk, profile) && s.eraseConfirm === disk.device;
        return {
          label: disk ? `Erase ${disk.device} and install` : "Erase the disk and install",
          danger: true,
          disabled: !ok,
          run: () => go(3),
        };
      }
      case 3:
        if (s.idPhase === "confirm")
          return {
            label: "Confirm words",
            disabled: s.confirmInputs.some((w) => !w.trim()),
            run: confirmWords,
          };
        return {
          label: "I wrote them down",
          disabled: s.idPhase !== "show",
          run: () => dispatch({ t: "wroteDown", positions: pickPositions(s.identity?.recoveryWords.length ?? 24, 3) }),
        };
      case 4:
        return s.install.status === "failed"
          ? { label: "Start over", disabled: false, run: () => dispatch({ t: "startOver" }) }
          : null;
      case 5:
        return { label: "Restart", disabled: false, run: () => client.restart() };
      default:
        return null;
    }
  }, [s, profile, disk, go, confirmWords, client]);

  const secondary: SecondaryAction | null = useMemo(() => {
    if (s.step >= 1 && s.step <= 3) return { label: "Back", run: () => go(s.step - 1) };
    if (s.step === 4 && s.install.status === "running" && !s.install.writing)
      return {
        label: "Cancel",
        run: () => {
          if (runRef.current?.cancel()) dispatch({ t: "installCancelled" });
        },
      };
    return null;
  }, [s.step, s.install.status, s.install.writing, go]);

  return { s, profiles, profile, disk, set, setConfirmInput, primary, secondary, layout: client.layout.bind(client) };
}

export type Installer = ReturnType<typeof useInstaller>;
