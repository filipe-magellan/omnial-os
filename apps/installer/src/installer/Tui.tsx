/**
 * Text-mode installer: the same six steps, copy and primary actions as the GUI, drawn in an
 * 80 × 24 box with square box-drawing. A browser rendering of what the console front end shows,
 * driven by the same state (useInstaller), so the two cannot drift.
 *
 * Keys, the same on every step: Esc back, Tab / Shift-Tab move, Space toggle, Enter primary, F1 help.
 */
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { columnMajor, progressCount, size } from "../lib/format";
import { stepTitle } from "./copy";
import { STEPS_SHORT, diskEligible, type Installer } from "./useInstaller";

type Seg = { t: string; c?: string };
type Line = Seg[];

const COLS = 80;
const ROWS = 24;
const INNER = COLS - 4; // "│ " + content + " │"
const BODY_ROWS = ROWS - 4; // top, separator, key bar, bottom

const seg = (t: string, c?: string): Seg => ({ t, c });
const txt = (t: string, c?: string): Line => [seg(t, c)];
const len = (l: Line) => l.reduce((n, s) => n + [...s.t].length, 0);

function fit(l: Line, width: number, fill?: string): Line {
  const out: Line = [];
  let n = 0;
  for (const s of l) {
    const chars = [...s.t];
    if (n + chars.length <= width) {
      out.push(s);
      n += chars.length;
    } else {
      out.push({ ...s, t: chars.slice(0, width - n).join("") });
      n = width;
      break;
    }
  }
  if (n < width) out.push(seg(" ".repeat(width - n), fill));
  return out;
}

/** Word-wrap plain text to the body width, with a left indent. */
function wrap(text: string, c?: string, indent = 2): Line[] {
  const width = INNER - indent;
  const lines: Line[] = [];
  let cur = "";
  for (const w of text.split(" ")) {
    if (cur && cur.length + 1 + w.length > width) {
      lines.push([seg(" ".repeat(indent)), seg(cur, c)]);
      cur = w;
    } else cur = cur ? `${cur} ${w}` : w;
  }
  if (cur) lines.push([seg(" ".repeat(indent)), seg(cur, c)]);
  return lines;
}

/** "Start installation" → "start installation"; keeps the pronoun in "I wrote them down". */
const lowerFirst = (t: string) => (t.startsWith("I ") ? t : t.charAt(0).toLowerCase() + t.slice(1));
const pad = (t: string, n: number) => (t.length >= n ? t : t + " ".repeat(n - t.length));
const blank: Line = [];

/** A focusable row: reverse Lime when focused, `> ` marker either way for NO_COLOR parity. */
function row(text: string, focused: boolean, c?: string): Line {
  return focused ? [seg("  "), seg(pad(`> ${text}`, INNER - 2), "rev")] : [seg("    "), seg(text, c)];
}

export function InstallerTui({ inst }: { inst: Installer }) {
  const { s, set, setConfirmInput, profiles, profile, disk, primary, secondary } = inst;
  const [focus, setFocus] = useState(0);
  const [help, setHelp] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const ref = useRef<HTMLPreElement>(null);

  useEffect(() => {
    setFocus(0);
    setShowLog(false);
  }, [s.step, s.idPhase]);
  useEffect(() => {
    ref.current?.focus();
  }, []);

  const disks = s.facts?.disks ?? [];
  const eligible = disks.filter((d) => diskEligible(d, profile));
  const { title, purpose } = stepTitle(s);

  // ---- body ----
  const body: Line[] = [txt(`  ${title}`, "b"), ...wrap(purpose, "m"), blank];

  if (s.step === 0) {
    const f = s.facts;
    if (!f) body.push(txt("  Checking this machine…", "d"));
    else {
      const kv = (k: string, v: Line) => body.push([seg(`  ${pad(k, 13)}`, "m"), ...v]);
      kv("Image", txt(f.image.version));
      kv("Signature", [seg(`${f.image.signature}  `), f.image.signatureVerified ? seg("OK verified", "g") : seg("FAIL not verified", "r")]);
      kv("TPM", f.tpm.present ? [seg(`TPM ${f.tpm.version} present  `), seg("OK", "g")] : txt("FAIL not found", "r"));
      kv("Secure Boot", f.secureBoot === "on" ? [seg("on  "), seg("OK", "g")] : txt("WAIT Secure Boot off", "a"));
      body.push(blank);
      if (!f.tpm.present) {
        body.push(...wrap("FAIL  TPM 2.0 not found. Trinity.OS cannot seal identity keys on this machine.", "r"), blank);
      }
      const lang = f.languages.find((l) => l.id === s.language)?.label ?? s.language;
      const kbd = f.keyboards.find((k) => k.id === s.keyboard)?.label ?? s.keyboard;
      body.push(row(`${pad("Language", 11)}< ${lang} >`, focus === 0), row(`${pad("Keyboard", 11)}< ${kbd} >`, focus === 1));
    }
  } else if (s.step === 1) {
    profiles.forEach((p, i) => {
      const on = s.profile === p.id;
      body.push(row(`(${on ? "*" : " "}) ${pad(p.name, 18)}${pad(p.inferenceTier, 15)}CP ${pad(p.controlPlane, 14)}${size(p.minDiskBytes)}`, focus === i));
    });
    const p = profiles[focus];
    if (p) {
      body.push(blank, ...wrap(p.summary, "m", 4));
      if (p.note) body.push(...wrap(p.note, "i", 4));
    }
  } else if (s.step === 2) {
    body.push([seg("    "), seg(`${pad("Device", 11)}${pad("Model", 23)}${pad("Size", 10)}Contents`, "m")]);
    disks.forEach((d) => {
      const ok = diskEligible(d, profile);
      const contents = d.contents === "data" ? "Contains data" : d.contents === "install-media" ? "Install media" : ok ? "Empty" : "Too small";
      const text = `${pad(d.device, 11)}${pad(d.model, 23)}${pad(size(d.sizeBytes), 10)}`;
      const isFocus = focus === 0 && s.disk === d.device;
      if (isFocus) body.push(row(text + contents, true));
      else
        body.push([
          seg(s.disk === d.device ? "  * " : "    "),
          seg(text, ok ? undefined : "d"),
          seg(contents, d.contents === "data" ? "r" : ok ? undefined : "d"),
        ]);
    });
    body.push(blank);
    body.push([seg("  "), seg(pad("Layout", 9), "m"), seg("ESP 1 GiB | /usr A | /usr B | "), seg("sovereign-memory (LUKS2)", "c")]);
    body.push([seg("  "), seg(pad("Keys", 9), "m"), seg("TPM 2.0, PCR 7 + signed PCR 11, recovery phrase")]);
    if (disk?.contents === "data") body.push(txt(`  Erasing replaces everything on ${disk.device}.`, "r"));
    body.push(blank);
    const label = "Type the device name to erase it: ";
    body.push(
      focus === 1
        ? [seg(`  ${label}`), seg(s.eraseConfirm), seg(" ", "cur")]
        : [seg(`  ${label}`, "m"), seg(s.eraseConfirm || "_", s.eraseConfirm ? undefined : "d")],
    );
  } else if (s.step === 3) {
    const id = s.identity;
    if (!id || s.idPhase === "creating") body.push([seg("  "), seg("[ WAIT ]", "i"), seg(" Generating Ed25519 node key and sealing it to TPM 2.0…")]);
    else if (s.idPhase === "show") {
      body.push([seg("  Node key  ", "m"), seg(id.fingerprint)]);
      if (s.confirmError) body.push(...wrap(s.confirmError, "r"));
      body.push([seg("  ┌─ Recovery phrase ", "i"), seg("─".repeat(INNER - 21 - 28), "i"), seg(" BIP39, 24 words, 256-bit ─┐", "i")]);
      const cells = columnMajor(id.recoveryWords, 6);
      for (let r = 0; r < 6; r++) {
        const words = cells.slice(r * 4, r * 4 + 4).map(({ item, n }) => `${String(n).padStart(4)}  ${pad(s.wordsHidden ? "••••••" : item, 10)}`);
        body.push([seg("  │", "i"), seg(pad(words.join(""), INNER - 4)), seg("│", "i")]);
      }
      body.push([seg("  └", "i"), seg("─".repeat(INNER - 4), "i"), seg("┘", "i")]);
      body.push(...wrap("Write the 24 words on paper, in order. Trinity cannot show them again.", "m"));
      if (id.isTestVector) body.push(...wrap("Shown here: the public BIP39 test vector. Never use it on a real node.", "d"));
    } else {
      s.confirmPositions.forEach((n, i) => {
        const v = s.confirmInputs[i] ?? "";
        body.push(
          focus === i
            ? [seg(`  Type word ${n} to confirm: `), seg(v), seg(" ", "cur")]
            : [seg(`  Type word ${n} to confirm: `, "m"), seg(v || "_", v ? undefined : "d")],
        );
      });
    }
  } else if (s.step === 4) {
    const r = s.install;
    const pct = r.totalBytes ? r.doneBytes / r.totalBytes : 0;
    const w = 50;
    const full = Math.round(pct * w);
    body.push([
      seg("  "),
      seg("█".repeat(full), r.status === "failed" ? "r" : "c"),
      seg("░".repeat(w - full), "d"),
      seg(`  ${progressCount(r.doneBytes, r.totalBytes)}`),
    ]);
    body.push(blank);
    if (r.failure) {
      body.push(...wrap(`FAIL  ${r.steps[r.failure.index]?.label}: ${r.failure.reason}`, "r"));
      body.push(txt("  Not changed:", "m"), ...r.failure.notChanged.map((x) => txt(`    ${x}`)));
      body.push(blank);
    }
    if (showLog) {
      body.push(txt("  Log", "m"), ...r.log.slice(-(BODY_ROWS - body.length - 1)).map((l) => txt(`  ${l}`, l.startsWith("[  OK") ? "g" : l.startsWith("[ FAIL") ? "r" : "m")));
    } else {
      r.steps.forEach((st, i) => {
        const status = r.stepStatus[i];
        const tag =
          status === "ok" ? seg("[  OK  ]", "g") : status === "fail" ? seg("[ FAIL ]", "r") : status === "running" ? seg("[ .... ]", "i") : seg("[      ]", "d");
        body.push([seg("  "), tag, seg(` ${st.label}`, status === "pending" ? "d" : undefined)]);
      });
    }
  } else {
    const kv = (k: string, v: string) => body.push([seg(`  ${pad(k, 12)}`, "m"), seg(v), seg("  OK", "g")]);
    kv("Image", `${s.facts?.image.version} signature verified`);
    kv("Encryption", `LUKS2 on ${disk?.device}, sealed to TPM 2.0`);
    kv("Node key", s.identity?.fingerprint ?? "");
    kv("Profile", profile?.name ?? "");
    body.push(blank, txt("  Remove the install media and restart."));
  }

  if (help) {
    body.splice(
      0,
      body.length,
      txt("  Keys", "b"),
      blank,
      txt("  Esc        back (or cancel, before writing starts)"),
      txt("  Tab        next field      Shift-Tab   previous field"),
      txt("  Up, Down   move in a list  Space       toggle or choose"),
      txt("  Enter      the step's action, named in the bar below"),
      txt("  F1         this help"),
      blank,
      txt("  Press any key to go back.", "m"),
    );
  }

  // ---- frame ----
  const counter = ` ${s.step + 1} of 6  ${STEPS_SHORT[s.step]} ─┐`;
  const head = "┌─ Trinity.OS installer ";
  const top: Line = [seg("┌─ ", "d"), seg("Trinity.OS installer", "b"), seg(" " + "─".repeat(COLS - head.length - counter.length), "d"), seg(` ${s.step + 1} of 6  ${STEPS_SHORT[s.step]} `), seg("─┐", "d")];
  const keys: Seg[] = [];
  if (secondary) keys.push(seg(`Esc ${secondary.label.toLowerCase()}   `));
  if ([0, 2, 3].includes(s.step) && !(s.step === 3 && s.idPhase !== "confirm")) keys.push(seg("Tab next field   "));
  if (s.step === 3 && s.idPhase === "show") keys.push(seg(`Space ${s.wordsHidden ? "show" : "hide"} words   `));
  if (s.step === 4) keys.push(seg(`Space ${showLog ? "hide" : "show"} log   `));
  if (primary) keys.push(seg(`Enter ${lowerFirst(primary.label)}   `, primary.disabled ? "d" : undefined));
  keys.push(seg("F1 help"));

  const lines: Line[] = [top];
  const bodyRows = body.slice(0, BODY_ROWS);
  while (bodyRows.length < BODY_ROWS) bodyRows.push(blank);
  for (const b of bodyRows) lines.push([seg("│ ", "d"), ...fit(b, INNER), seg(" │", "d")]);
  lines.push([seg(`├${"─".repeat(COLS - 2)}┤`, "d")]);
  lines.push([seg("│ ", "d"), ...fit([seg(" "), ...keys.map((k) => ({ ...k, c: k.c ?? "m" }))], INNER), seg(" │", "d")]);
  lines.push([seg(`└${"─".repeat(COLS - 2)}┘`, "d")]);

  // ---- keys ----
  const fieldCount = s.step === 0 ? 2 : s.step === 1 ? profiles.length : s.step === 2 ? 2 : s.step === 3 && s.idPhase === "confirm" ? 3 : 1;
  const onKey = (e: KeyboardEvent<HTMLPreElement>) => {
    if (help) {
      setHelp(false);
      e.preventDefault();
      return;
    }
    const k = e.key;
    const move = (d: number) => setFocus((f) => (f + d + fieldCount) % fieldCount);
    const typing = (s.step === 2 && focus === 1) || (s.step === 3 && s.idPhase === "confirm");
    if (k === "F1") setHelp(true);
    else if (k === "Escape") secondary?.run();
    else if (k === "Tab") move(e.shiftKey ? -1 : 1);
    else if (k === "Enter") {
      if (primary && !primary.disabled) primary.run();
    } else if (k === "ArrowUp" || k === "ArrowDown") {
      const d = k === "ArrowUp" ? -1 : 1;
      if (s.step === 1) {
        const next = (focus + d + profiles.length) % profiles.length;
        setFocus(next);
        set({ profile: profiles[next]!.id });
      } else if (s.step === 2 && focus === 0 && eligible.length) {
        const i = eligible.findIndex((x) => x.device === s.disk);
        set({ disk: eligible[(i + d + eligible.length) % eligible.length]!.device });
      } else move(d);
    } else if (k === " " && !typing) {
      if (s.step === 0 && s.facts) {
        const list = focus === 0 ? s.facts.languages : s.facts.keyboards;
        const cur = focus === 0 ? s.language : s.keyboard;
        const next = list[(list.findIndex((x) => x.id === cur) + 1) % list.length]!.id;
        set(focus === 0 ? { language: next } : { keyboard: next });
      } else if (s.step === 1) set({ profile: profiles[focus]!.id });
      else if (s.step === 2 && eligible.length && !s.disk) set({ disk: eligible[0]!.device });
      else if (s.step === 3 && s.idPhase === "show") set({ wordsHidden: !s.wordsHidden });
      else if (s.step === 4) setShowLog((v) => !v);
    } else if (typing && (k === "Backspace" || (k.length === 1 && !e.ctrlKey && !e.metaKey))) {
      const edit = (v: string) => (k === "Backspace" ? v.slice(0, -1) : v + k);
      if (s.step === 2) set({ eraseConfirm: edit(s.eraseConfirm) });
      else setConfirmInput(focus, edit(s.confirmInputs[focus] ?? ""));
    } else return;
    e.preventDefault();
  };

  // Entering the disk step with no disk chosen: focus the first eligible disk.
  useEffect(() => {
    if (s.step === 2 && !s.disk && eligible[0]) set({ disk: eligible[0].device });
  }, [s.step, s.disk, eligible, set]);

  return (
    <pre ref={ref} className="tr-term tui" tabIndex={0} onKeyDown={onKey} aria-label={`Text-mode installer, step ${s.step + 1} of 6: ${title}`}>
      {lines.map((l, i) => (
        <span key={i}>
          {l.map((x, j) =>
            x.c ? (
              <span key={j} className={x.c}>
                {x.t}
              </span>
            ) : (
              x.t
            ),
          )}
          {"\n"}
        </span>
      ))}
    </pre>
  );
}

export const _test = { fit, wrap, len };
