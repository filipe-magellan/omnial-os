/**
 * Boot menu: a browser rendering of the GRUB theme in the design system (Part VI). Obsidian
 * ground, mono entries, one solid Lime selection bar, a 2px timeout line. Positions are
 * fractions of the screen, as in theme.txt.
 */
import { useEffect, useRef, useState } from "react";
import type { BootEntry } from "../api/types";
import { Mark } from "../components/Mark";

interface Props {
  entries: BootEntry[];
  defaultEntry: string;
  timeoutSec: number;
  onBoot: (entry: BootEntry) => void;
}

export function BootMenu({ entries, defaultEntry, timeoutSec, onBoot }: Props) {
  const [sel, setSel] = useState(() => Math.max(0, entries.findIndex((e) => e.id === defaultEntry)));
  const [left, setLeft] = useState<number | null>(timeoutSec); // null = countdown stopped
  const [note, setNote] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const boot = useRef(onBoot);
  boot.current = onBoot;

  useEffect(() => {
    root.current?.focus();
  }, []);

  useEffect(() => {
    if (left === null) return;
    if (left <= 0) {
      boot.current(entries[sel]!);
      return;
    }
    const t = setTimeout(() => setLeft((l) => (l === null ? null : l - 1)), 1000);
    return () => clearTimeout(t);
  }, [left, sel, entries]);

  const onKey = (e: React.KeyboardEvent) => {
    setLeft(null); // any key stops the countdown, as GRUB does
    setNote(null);
    if (e.key === "ArrowDown") setSel((i) => Math.min(entries.length - 1, i + 1));
    else if (e.key === "ArrowUp") setSel((i) => Math.max(0, i - 1));
    else if (e.key === "Home") setSel(0);
    else if (e.key === "End") setSel(entries.length - 1);
    else if (e.key === "Enter") onBoot(entries[sel]!);
    else if (e.key === "e" || e.key === "c")
      setNote(e.key === "e" ? "The entry editor is not part of this preview." : "The GRUB console is not part of this preview.");
    else return;
    e.preventDefault();
  };

  return (
    <div
      ref={root}
      className="screen grub"
      tabIndex={0}
      onKeyDown={onKey}
      role="listbox"
      aria-label="Boot menu"
      aria-activedescendant={`grub-${entries[sel]!.id}`}
    >
      <Mark className="grub__mark" />
      <ul className="grub__menu">
        {entries.map((e, i) => (
          <li
            key={e.id}
            id={`grub-${e.id}`}
            role="option"
            aria-selected={i === sel}
            className={i === sel ? "on" : ""}
            onClick={() => {
              setLeft(null);
              setSel(i);
            }}
            onDoubleClick={() => onBoot(e)}
          >
            {e.title}
          </li>
        ))}
      </ul>
      {left !== null && (
        <>
          <div className="grub__timeout" aria-hidden="true">
            <i style={{ width: `${(left / timeoutSec) * 100}%` }} />
          </div>
          <div className="grub__label" aria-live="polite">
            Booting in {left} s
          </div>
        </>
      )}
      <div className="grub__help">{note ?? "Enter boot   e edit   c console"}</div>
    </div>
  );
}
