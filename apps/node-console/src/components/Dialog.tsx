import { useEffect, useRef, type ReactNode } from "react";

interface DialogProps {
  title: string;
  /** Corner-tick colour, e.g. `tr-panel--intent`. */
  tone?: string;
  onClose: () => void;
  children: ReactNode;
}

/** Modal dialog: focus moves in, Tab is trapped, Escape or a scrim click closes, focus returns. */
export function Dialog({ title, tone = "", onClose, children }: DialogProps) {
  const ref = useRef<HTMLDivElement>(null);
  // Keep the latest onClose without re-running the focus effect on every render.
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const last = document.activeElement as HTMLElement | null;
    const d = ref.current!;
    (d.querySelector<HTMLElement>("input, button.tr-btn--primary, button") ?? d).focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return closeRef.current();
      if (e.key !== "Tab") return;
      const f = [...d.querySelectorAll<HTMLElement>("button, input")].filter((x) => !(x as HTMLButtonElement).disabled);
      const first = f[0];
      const end = f[f.length - 1];
      if (!first || !end) return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        end.focus();
      } else if (!e.shiftKey && document.activeElement === end) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      if (last && document.contains(last)) last.focus();
    };
  }, []);

  return (
    <div className="scrim on" role="presentation" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} className={`dlg tr-panel ${tone}`} role="dialog" aria-modal="true" aria-labelledby="dlg-t" tabIndex={-1}>
        <h2 id="dlg-t">{title}</h2>
        {children}
      </div>
    </div>
  );
}
