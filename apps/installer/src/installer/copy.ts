/** Step titles and purposes, shared by the GUI and text-mode front ends so the copy never drifts. */
import type { State } from "./useInstaller";

export function stepTitle(s: State): { title: string; purpose: string; hero?: boolean } {
  const version = s.facts?.image.version ?? "";
  switch (s.step) {
    case 0:
      return { title: "Install Trinity.OS", purpose: "Bounded agency, proven locally.", hero: true };
    case 1:
      return { title: "Choose a node profile", purpose: "The profile decides what runs on this node and how it reaches the Control Plane." };
    case 2:
      return { title: "Choose the disk to erase and encrypt", purpose: "Everything on the chosen disk is replaced. Encryption is always on." };
    case 3:
      return s.idPhase === "confirm"
        ? { title: "Confirm the recovery phrase", purpose: "Type the three words below from your paper copy." }
        : { title: "Create the node identity", purpose: "The node key stays on this machine. The recovery phrase is the only way to rebuild it." };
    case 4:
      return s.install.status === "failed"
        ? { title: "Installation stopped", purpose: "Nothing after the failed step was written." }
        : { title: `Installing Trinity.OS ${version}`, purpose: `Writing to ${s.disk ?? "the disk"}. Keep the machine on and the install media in.` };
    default:
      return { title: `Trinity.OS ${version} installed.`, purpose: "Every check below is verified.", hero: true };
  }
}
