/**
 * The boot path, end to end: boot menu → splash (with the disk unlock prompt when the TPM
 * policy asks for a passphrase) → hand-off. Esc on the splash switches to the verbose console,
 * which keeps running the same units.
 *
 * On a real machine these are a GRUB theme and a Plymouth theme; this is their reference
 * rendering, driven by BootClient so the sequence and copy can be reviewed in a browser.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import type { BootClient } from "../api/client";
import type { BootEntry, BootTag, BootUnit } from "../api/types";
import { Mark, Wordmark } from "../components/Mark";
import { BootMenu } from "./BootMenu";

type Phase = "menu" | "boot" | "firmware" | "up";

export function BootFlow({ client }: { client: BootClient }) {
  const [phase, setPhase] = useState<Phase>("menu");
  const [entry, setEntry] = useState<BootEntry | null>(null);
  const [run, setRun] = useState(0);

  const onBoot = useCallback((e: BootEntry) => {
    setEntry(e);
    setPhase(e.kind === "firmware" ? "firmware" : "boot");
  }, []);

  if (phase === "menu")
    return <BootMenu key={run} entries={client.entries()} defaultEntry={client.defaultEntry} timeoutSec={client.timeoutSec} onBoot={onBoot} />;
  if (phase === "firmware")
    return (
      <Handoff
        title="Firmware setup"
        // GUESS: what the preview shows instead of rebooting into the firmware.
        text="On a real machine this entry restarts into the firmware settings."
        onAgain={() => {
          setRun((r) => r + 1);
          setPhase("menu");
        }}
      />
    );
  if (phase === "up")
    return (
      <Handoff
        title={`${entry?.title ?? "Trinity.OS"} is up`}
        text="The lock screen comes next. It is not part of this build."
        onAgain={() => {
          setRun((r) => r + 1);
          setPhase("menu");
        }}
      />
    );
  return <Boot key={run} client={client} entry={entry!} onDone={() => setPhase("up")} />;
}

interface Done {
  unit: BootUnit;
}

function Boot({ client, entry, onDone }: { client: BootClient; entry: BootEntry; onDone: () => void }) {
  const [units] = useState(() => client.units(entry.id));
  const [index, setIndex] = useState(0); // unit now running
  const [done, setDone] = useState<Done[]>([]);
  const [waiting, setWaiting] = useState(false); // stopped at the unlock prompt
  const [verbose, setVerbose] = useState(false);
  const finished = useRef(onDone);
  finished.current = onDone;
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    root.current?.focus();
  }, [verbose]);

  useEffect(() => {
    const u = units[index];
    if (!u) {
      const t = setTimeout(() => finished.current(), 900);
      return () => clearTimeout(t);
    }
    if (u.unlock && !waiting && !done.some((d) => d.unit.id === u.id)) {
      setWaiting(true);
      return;
    }
    if (waiting) return;
    const t = setTimeout(() => {
      setDone((d) => [...d, { unit: u }]);
      setIndex((i) => i + 1);
    }, u.ms);
    return () => clearTimeout(t);
  }, [index, units, waiting, done]);

  const unlocked = () => {
    const u = units[index]!;
    setWaiting(false);
    setDone((d) => [...d, { unit: u }]);
    setIndex((i) => i + 1);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      setVerbose((v) => !v);
      e.preventDefault();
    }
  };

  const cur = units[index];
  // The bar moves linearly to the end of the running unit over that unit's time: forward only.
  const target = waiting ? index / units.length : Math.min(1, (index + (cur ? 1 : 0)) / units.length);
  const dur = waiting || !cur ? 0 : cur.ms;

  return (
    <div ref={root} className={`screen ${verbose ? "verbose" : "splash"}`} tabIndex={-1} onKeyDown={onKey}>
      {verbose ? (
        <Verbose entry={entry} done={done} waiting={waiting} client={client} onUnlocked={unlocked} running={cur} />
      ) : (
        <>
          <Mark sequence className={`splash__mark${waiting ? " up" : ""}`} />
          {waiting ? (
            <UnlockBox client={client} onUnlocked={unlocked} />
          ) : (
            <>
              <div className="splash__name">
                <Wordmark />
              </div>
              <div
                className="splash__bar"
                role="progressbar"
                aria-label="Boot progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round((done.length / units.length) * 100)}
              >
                <i style={{ width: `${target * 100}%`, transitionDuration: `${dur}ms` }} />
              </div>
              <div className="splash__status" aria-live="polite">
                {cur?.status ?? "Ready"}
              </div>
            </>
          )}
          <div className="splash__hint">Esc details</div>
        </>
      )}
    </div>
  );
}

function UnlockBox({ client, onUnlocked }: { client: BootClient; onUnlocked: () => void }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [locked, setLocked] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    input.current?.focus();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || locked || !value) return;
    setBusy(true);
    const r = await client.unlock(value);
    setBusy(false);
    setValue("");
    if (r.ok) return onUnlocked();
    if (r.attemptsLeft === 0) {
      setLocked(true);
      // GUESS: the design system gives the rejected copy; this is what happens after the last attempt.
      setError("Passphrase rejected. No attempts left. Restart to try again, or boot the recovery entry.");
    } else setError(`Passphrase rejected. ${r.attemptsLeft} attempt${r.attemptsLeft === 1 ? "" : "s"} left.`);
  };

  return (
    <form className="unlock" onSubmit={submit}>
      <label htmlFor="luks" className="unlock__t">
        Unlock sovereign-memory
      </label>
      <div className="unlock__field">
        <span className="unlock__dots" aria-hidden="true">
          {"●".repeat(value.length)}
          <i className="unlock__caret" />
        </span>
        <input
          ref={input}
          id="luks"
          type="password"
          value={value}
          disabled={locked}
          onChange={(e) => setValue(e.target.value)}
          autoComplete="off"
          aria-describedby={error ? "luks-err" : undefined}
          aria-invalid={!!error}
        />
      </div>
      {error && (
        <div id="luks-err" className="unlock__err" role="alert">
          {error}
        </div>
      )}
    </form>
  );
}

const EMBLEM = [
  "      █▀▀▀▀▀▀▀▀█",
  "   ▄▄ █ ▄▄▄▄▄  █   Trinity.OS {v}",
  "   █  █     █  █   sovereign node",
  "█▀ █  █ ▀█  █  █",
  "█  █  █▄ █  █ ▄█   n-03f1  inbound 0",
  "█  █     █  █",
  "█  ▀▀▀▀▀ █ ▀▀",
  "█▄▄▄▄▄▄▄▄█",
];

const TAG_CLASS: Record<BootTag, string> = { OK: "g", WAIT: "a", FAIL: "r", INFO: "m", SKIP: "d" };
const TAG_TEXT: Record<BootTag, string> = { OK: "[  OK  ]", WAIT: "[ WAIT ]", FAIL: "[ FAIL ]", INFO: "[ INFO ]", SKIP: "[ SKIP ]" };

function Verbose({
  entry,
  done,
  running,
  waiting,
  client,
  onUnlocked,
}: {
  entry: BootEntry;
  done: Done[];
  running?: BootUnit;
  waiting: boolean;
  client: BootClient;
  onUnlocked: () => void;
}) {
  const end = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView?.({ block: "end" });
  }, [done.length, waiting]);
  return (
    <pre className="tr-term vterm" aria-label="Boot log">
      {/* GUESS: the emblem is printed in the default foreground; the Lime middle link needs the per-cell map from the 16 px mark. */}
      <span className="emblem">{EMBLEM.map((l) => l.replace("{v}", entry.version ?? "")).join("\n")}</span>
      {"\n"}
      {done.map(({ unit }) => (
        <span key={unit.id}>
          <span className={TAG_CLASS[unit.tag]}>{TAG_TEXT[unit.tag]}</span> {unit.line}
          {"\n"}
        </span>
      ))}
      {waiting ? (
        <TextUnlock client={client} onUnlocked={onUnlocked} />
      ) : running ? (
        <span>
          <span className="i">{"[ .... ]"}</span> {running.status}…{"\n"}
        </span>
      ) : null}
      <span ref={end} />
      <span className="d">{"\n"}Esc splash</span>
    </pre>
  );
}

function TextUnlock({ client, onUnlocked }: { client: BootClient; onUnlocked: () => void }) {
  const [value, setValue] = useState("");
  const [msg, setMsg] = useState<string[]>([]);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    input.current?.focus();
  }, []);
  return (
    <span>
      {msg.map((m, i) => (
        <span key={i} className="r">
          {m}
          {"\n"}
        </span>
      ))}
      <span className="a">[ WAIT ]</span> Passphrase for sovereign-memory:{" "}
      <input
        ref={input}
        className="vterm__in"
        type="password"
        aria-label="Passphrase for sovereign-memory"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={async (e) => {
          if (e.key !== "Enter" || !value) return;
          e.preventDefault();
          const r = await client.unlock(value);
          setValue("");
          if (r.ok) onUnlocked();
          else setMsg((m) => [...m, `[ FAIL ] Passphrase rejected. ${r.attemptsLeft} attempt${r.attemptsLeft === 1 ? "" : "s"} left.`]);
        }}
      />
      <span className="blk" />
      {"\n"}
    </span>
  );
}

function Handoff({ title, text, onAgain }: { title: string; text: string; onAgain: () => void }) {
  return (
    <div className="screen handoff">
      <div className="handoff__box">
        <Mark size={32} />
        <h1>{title}</h1>
        <p>{text}</p>
        <div className="row">
          <button type="button" className="tr-btn tr-btn--primary" onClick={onAgain} autoFocus>
            Boot again
          </button>
          <a className="tr-btn tr-btn--secondary" href="#">
            All screens
          </a>
        </div>
      </div>
    </div>
  );
}
