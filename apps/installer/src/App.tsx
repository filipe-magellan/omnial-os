import { useEffect, useMemo, useState } from "react";
import { createClients, parseScenario } from "./api";
import { BootFlow } from "./boot/BootFlow";
import { Mark, Wordmark } from "./components/Mark";
import { InstallerGui } from "./installer/Gui";
import { InstallerTui } from "./installer/Tui";
import { useInstaller } from "./installer/useInstaller";
import type { InstallerClient } from "./api";

/** `#install?tpm=0` → { route: "install", params }. */
function parseHash(hash: string) {
  const h = hash.replace(/^#/, "");
  const [route = "", query = ""] = h.split("?");
  return { route, params: new URLSearchParams(query) };
}

function useHash() {
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const on = () => setHash(window.location.hash);
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return hash;
}

function Installer({ client, tui }: { client: InstallerClient; tui: boolean }) {
  const inst = useInstaller(client);
  return tui ? (
    <div className="tr-root tui-page">
      <InstallerTui inst={inst} />
      <p className="tui-note">Text-mode installer at 80 × 24. Click the screen, then use the keys in the bottom bar.</p>
    </div>
  ) : (
    <InstallerGui inst={inst} />
  );
}

export function App() {
  const hash = useHash();
  const { route, params } = parseHash(hash);
  // A new hash (route or scenario) gets fresh sample clients, so every link starts clean.
  const clients = useMemo(() => createClients(parseScenario(params)), [hash]);

  if (route === "boot") return <BootFlow key={hash} client={clients.boot} />;
  if (route === "install" || route === "install-tui") return <Installer key={hash} client={clients.installer} tui={route === "install-tui"} />;
  return <Index />;
}

const LINKS: { href: string; title: string; text: string }[] = [
  { href: "#boot", title: "Boot", text: "Boot menu, splash and hand-off. Esc on the splash shows the verbose console." },
  { href: "#boot?unlock=1", title: "Boot with disk unlock", text: "The TPM policy asks for a passphrase. The sample passphrase is trinity." },
  { href: "#install", title: "Installer", text: "The six-step GUI installer on a sample machine." },
  { href: "#install-tui", title: "Installer, text mode", text: "The same installer at 80 × 24, keyboard only." },
  { href: "#install?secureboot=0", title: "Installer, Secure Boot off", text: "Shows the caution badge on Welcome." },
  { href: "#install?tpm=0", title: "Installer, no TPM", text: "Shows the halt panel; the installation cannot start." },
  { href: "#install?fail=usr-b", title: "Installer, write failure", text: "Writing /usr B fails part way through the install." },
];

function Index() {
  return (
    <div className="tr-root index">
      <header>
        <Mark size={32} />
        <Wordmark />
      </header>
      <h1>Installer and boot screens</h1>
      <p className="tr-muted">
        Reference renderings of the Trinity.OS boot path and first-run installer, running on a sample machine. Nothing is written anywhere. Add{" "}
        <code>speed=10</code> to any link to run the simulated work faster.
      </p>
      <ul className="links">
        {LINKS.map((l) => (
          <li key={l.href}>
            <a href={l.href}>{l.title}</a>
            <span>{l.text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
