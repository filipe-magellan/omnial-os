/**
 * The Trinity.OS mark: three square links. The back and front links take the ink colour,
 * the middle link takes `--mark-node` (Lime on dark grounds).
 *
 * With `sequence`, the links appear back, front, then the Lime middle link, 600ms linear,
 * once (the boot splash). Reduced motion skips it (see boot.css).
 */
const BACK = "M204 216 L120 216 L120 24 L312 24 L312 216 L300 216 L300 240 L336 240 L336 0 L96 0 L96 240 L204 240 Z";
const FRONT = "M240 96 L132 96 L132 120 L216 120 L216 312 L24 312 L24 120 L36 120 L36 96 L0 96 L0 336 L240 336 Z";
const MIDDLE =
  "M204 288 L204 264 L72 264 L72 72 L84 72 L84 48 L48 48 L48 288 Z M264 72 L264 264 L252 264 L252 288 L288 288 L288 48 L132 48 L132 72 Z";

export function Mark({ size, sequence, className }: { size?: number | string; sequence?: boolean; className?: string }) {
  return (
    <svg
      className={`mark${sequence ? " mark--seq" : ""}${className ? ` ${className}` : ""}`}
      width={size}
      height={size}
      viewBox="0 0 336 336"
      aria-hidden="true"
    >
      <path className="mark__back" fill="var(--ink-100)" d={BACK} />
      <path className="mark__front" fill="var(--ink-100)" d={FRONT} />
      <path className="mark__mid" fill="var(--mark-node)" d={MIDDLE} />
    </svg>
  );
}

/** `Trinity` bold + `.OS` light, as in the lockups. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={`wordmark${className ? ` ${className}` : ""}`}>
      Trinity<span className="wordmark__os">.OS</span>
    </span>
  );
}
