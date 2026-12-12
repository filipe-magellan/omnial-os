import { useState, type ReactNode } from "react";
import { Dialog } from "./Dialog";

interface ConfirmDialogProps {
  title: string;
  body: ReactNode;
  confirm: string;
  /** If set, the user must type this word before the confirm button enables. */
  word?: string;
  onYes: () => void | Promise<void>;
  onClose: () => void;
}

/** Destructive confirmation, optionally gated on typing the subject's name. */
export function ConfirmDialog({ title, body, confirm, word, onYes, onClose }: ConfirmDialogProps) {
  const [typed, setTyped] = useState("");
  return (
    <Dialog title={title} tone="tr-panel--halt" onClose={onClose}>
      <p>{body}</p>
      {word && (
        <div className="field">
          <label className="tr-label" htmlFor="cw">
            Type <span className="tr-mono">{word}</span> to confirm
          </label>
          <input id="cw" autoComplete="off" value={typed} onChange={(e) => setTyped(e.target.value)} />
        </div>
      )}
      <div className="row">
        <button className="tr-btn tr-btn--secondary" onClick={onClose}>
          Cancel
        </button>
        <button
          className="tr-btn tr-btn--danger"
          disabled={!!word && typed !== word}
          onClick={() => {
            onClose();
            void onYes();
          }}
        >
          {confirm}
        </button>
      </div>
    </Dialog>
  );
}
