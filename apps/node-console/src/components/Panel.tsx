import type { ReactNode } from "react";

interface PanelProps {
  title: ReactNode;
  meta?: ReactNode;
  /** Extra classes, e.g. `tr-panel--dense tr-panel--halt`. */
  className?: string;
  /** Use the larger `tr-h` heading. */
  large?: boolean;
  children: ReactNode;
}

/** Glass-box `tr-panel`: hairline bound with corner ticks. */
export function Panel({ title, meta, className = "", large, children }: PanelProps) {
  return (
    <section className={`tr-panel ${className}`.trim()}>
      <div className="tr-panel__head">
        <h2 className={large ? "tr-h" : "tr-h-s"}>{title}</h2>
        {meta}
      </div>
      {children}
    </section>
  );
}
