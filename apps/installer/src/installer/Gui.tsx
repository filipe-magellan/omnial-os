/** GUI installer: fixed step rail on the left, one step's content on the right, Back and one named primary action. */
import { useEffect, useRef } from "react";
import { Mark, Wordmark } from "../components/Mark";
import { stepTitle } from "./copy";
import { DiskStep, DoneStep, IdentityStep, InstallStep, ProfileStep, Welcome } from "./steps";
import { STEPS, type Installer } from "./useInstaller";

const BODIES = [Welcome, ProfileStep, DiskStep, IdentityStep, InstallStep, DoneStep];

export function InstallerGui({ inst }: { inst: Installer }) {
  const { s, primary, secondary } = inst;
  const { title, purpose, hero } = stepTitle(s);
  const Body = BODIES[s.step]!;
  const h1 = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);

  // Move focus to the new step's title so screen readers announce it; skip the first render.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    h1.current?.focus();
  }, [s.step]);

  const img = s.facts?.image;
  return (
    <div className="tr-root inst">
      <nav className="rail" aria-label="Installer steps">
        <div className="rail__brand">
          <Mark size={24} />
          <Wordmark />
        </div>
        <ol className="rail__steps">
          {STEPS.map((name, i) => {
            const st = i < s.step ? "done" : i === s.step ? "cur" : "todo";
            return (
              <li key={name} className={st} aria-current={st === "cur" ? "step" : undefined}>
                <span className="sq" aria-hidden="true" />
                <span>
                  {i + 1} {name}
                </span>
                {st === "done" && <span className="sr"> (done)</span>}
              </li>
            );
          })}
        </ol>
        <div className="rail__foot tr-mono">
          Image {img?.version ?? "…"}
          <br />
          {img ? (
            img.signatureVerified ? (
              <span className="ok-t">✓ signature verified</span>
            ) : (
              <span className="halt-t">signature not verified</span>
            )
          ) : (
            "checking signature…"
          )}
        </div>
      </nav>
      <main className="content">
        <div className="content__in">
          <div key={`${s.step}-${s.idPhase}`} className="xfade">
            <h1 ref={h1} tabIndex={-1} className={hero ? "hero" : "title"}>
              {title}
            </h1>
            <p className="purpose">{purpose}</p>
            <Body inst={inst} />
          </div>
        </div>
        <footer className="foot">
          {secondary ? (
            <button type="button" className="tr-btn tr-btn--secondary" onClick={secondary.run}>
              {secondary.label}
            </button>
          ) : (
            <span />
          )}
          {primary && (
            <button
              type="button"
              className={`tr-btn ${primary.danger ? "tr-btn--danger" : "tr-btn--primary"}`}
              disabled={primary.disabled}
              onClick={primary.run}
            >
              {primary.label}
            </button>
          )}
        </footer>
      </main>
    </div>
  );
}
