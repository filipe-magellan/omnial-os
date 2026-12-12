/** The six GUI installer step bodies. Copy and order match the text-mode front end (Tui.tsx). */
import { useState } from "react";
import { columnMajor, progressCount, size, sizeBinary } from "../lib/format";
import { diskEligible, type Installer } from "./useInstaller";

const CONTENTS_LABEL = { data: "Contains data", empty: "Empty", "install-media": "Install media" } as const;

export function Welcome({ inst }: { inst: Installer }) {
  const { s, set } = inst;
  const f = s.facts;
  if (!f) return <p className="tr-mono tr-faint">Checking this machine…</p>;
  return (
    <div className="stk">
      {!f.tpm.present && (
        <section className="tr-panel tr-panel--halt tr-panel--dense" role="alert">
          <div className="tr-panel__head">
            <h2 className="tr-h-s halt-t">TPM 2.0 not found</h2>
          </div>
          <p className="m0">TPM 2.0 not found. Trinity.OS cannot seal identity keys on this machine.</p>
          {/* GUESS: the design system gives the halt copy, not what to do next. */}
          <p className="m0 tr-small tr-faint">Turn on the TPM (often called fTPM or PTT) in the firmware settings, then start the installer again.</p>
        </section>
      )}
      <section className="tr-panel tr-panel--dense">
        <div className="tr-panel__head">
          <h2 className="tr-h-s">This machine</h2>
          {f.secureBoot === "off" && <span className="tr-state tr-state--boundary">Secure Boot off</span>}
        </div>
        <dl className="tr-kv">
          <dt>Image</dt>
          <dd className="tr-mono">{f.image.version}</dd>
          <dt>Signature</dt>
          <dd className="tr-mono">
            {f.image.signature} {f.image.signatureVerified ? <span className="ok-t">✓ verified</span> : <span className="halt-t">not verified</span>}
          </dd>
          <dt>TPM</dt>
          <dd className="tr-mono">{f.tpm.present ? <span className="ok-t">TPM {f.tpm.version} present</span> : <span className="halt-t">not found</span>}</dd>
          <dt>Secure Boot</dt>
          <dd className="tr-mono">{f.secureBoot === "on" ? <span className="ok-t">on</span> : <span className="caution-t">off</span>}</dd>
        </dl>
        {f.secureBoot === "off" && (
          // GUESS: explanatory copy for the Secure Boot caution.
          <p className="tr-small tr-muted mt12 m0">
            Without Secure Boot, the firmware does not check the boot image. Trinity.OS still installs and measures every boot into the TPM.
          </p>
        )}
      </section>
      <div className="fields">
        <label className="field">
          <span className="tr-label">Language</span>
          <select value={s.language} onChange={(e) => set({ language: e.target.value })}>
            {f.languages.map((l) => (
              <option key={l.id} value={l.id}>
                {l.label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="tr-label">Keyboard</span>
          <select value={s.keyboard} onChange={(e) => set({ keyboard: e.target.value })}>
            {f.keyboards.map((k) => (
              <option key={k.id} value={k.id}>
                {k.label}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
}

export function ProfileStep({ inst }: { inst: Installer }) {
  const { s, set, profiles } = inst;
  return (
    <div className="cards" role="radiogroup" aria-label="Node profile">
      {profiles.map((p) => {
        const on = s.profile === p.id;
        return (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={on}
            className={`card${on ? " on" : ""}`}
            onClick={() => set({ profile: p.id })}
          >
            <span className="card__top">
              <span className="card__name">{p.name}</span>
              <span className="card__check" aria-hidden="true">
                {on ? "✓" : ""}
              </span>
            </span>
            <span className="card__sum">{p.summary}</span>
            <dl className="card__kv">
              <dt>Inference</dt>
              <dd>{p.inferenceTier}</dd>
              <dt>Control Plane</dt>
              <dd>{p.controlPlane}</dd>
              <dt>Disk needed</dt>
              <dd>{size(p.minDiskBytes)}</dd>
            </dl>
            {on && p.note && <span className="card__note">{p.note}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function DiskStep({ inst }: { inst: Installer }) {
  const { s, set, profile, disk } = inst;
  const disks = s.facts?.disks ?? [];
  const parts = disk ? inst.layout(disk.sizeBytes) : null;
  return (
    <div className="stk">
      <div className="scroll">
        <table className="tr-log disks">
          <caption className="sr">Disks on this machine</caption>
          <thead>
            <tr>
              <th scope="col">
                <span className="sr">Selected</span>
              </th>
              <th scope="col">Device</th>
              <th scope="col">Model</th>
              <th scope="col">Size</th>
              <th scope="col">Contents</th>
            </tr>
          </thead>
          <tbody>
            {disks.map((d) => {
              const ok = diskEligible(d, profile);
              const on = s.disk === d.device;
              const why = d.contents === "install-media" ? "Install media" : !ok ? `Too small for ${profile?.name ?? "this profile"}` : undefined;
              return (
                <tr key={d.device} className={`${on ? "on" : ""}${ok ? "" : " off"}`} onClick={() => ok && set({ disk: d.device })}>
                  <td>
                    <input
                      type="radio"
                      name="disk"
                      aria-label={`${d.device}, ${d.model}, ${size(d.sizeBytes)}`}
                      checked={on}
                      disabled={!ok}
                      onChange={() => set({ disk: d.device })}
                    />
                  </td>
                  <td className="ev">{d.device}</td>
                  <td>{d.model}</td>
                  <td>{size(d.sizeBytes)}</td>
                  <td>
                    {d.contents === "data" ? (
                      <span className="tr-state tr-state--revoked">Contains data</span>
                    ) : (
                      (why ?? CONTENTS_LABEL[d.contents])
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div>
        <div className="tr-label">Layout{disk ? ` on ${disk.device}` : ""}</div>
        {parts ? (
          <div className="layout" aria-label="Partition layout">
            {parts.map((p) => (
              // Not to scale: the small partitions would vanish next to sovereign-memory.
              <span key={p.name} className={`seg${p.encrypted ? " enc" : p.name === "ESP" ? " esp" : ""}`} title={`${p.name}: ${p.detail}, ${sizeBinary(p.sizeBytes)}`}>
                <b>{p.name}</b> {p.encrypted ? `LUKS2  ${size(p.sizeBytes)}` : sizeBinary(p.sizeBytes)}
              </span>
            ))}
          </div>
        ) : (
          <p className="tr-small tr-faint m0 mt6">Choose a disk to see its layout.</p>
        )}
        <p className="tr-small tr-muted m0 mt12">
          Keys sealed to TPM 2.0 (PCR 7 + signed PCR 11 policy, which survives image updates), with the recovery phrase as fallback. Encryption cannot be turned off.
        </p>
      </div>

      {disk && (
        <div>
          {disk.contents === "data" && <p className="halt-t m0 tr-small">Erasing replaces everything on {disk.device}.</p>}
          <label className="field mt6">
            <span className="tr-label">Type the device name to erase it</span>
            <input
              className="mono-in"
              value={s.eraseConfirm}
              onChange={(e) => set({ eraseConfirm: e.target.value.trim() })}
              placeholder={disk.device}
              autoComplete="off"
              spellCheck={false}
            />
          </label>
        </div>
      )}
    </div>
  );
}

export function IdentityStep({ inst }: { inst: Installer }) {
  const { s, set, setConfirmInput } = inst;
  const id = s.identity;
  if (!id || s.idPhase === "creating")
    return (
      <pre className="tr-term mini" aria-live="polite">
        <span className="i">[ WAIT ]</span> Generating Ed25519 node key and sealing it to TPM 2.0…
      </pre>
    );
  return (
    <div className="stk">
      <pre className="tr-term mini">
        <span className="g">[  OK  ]</span> Generated Ed25519 node key{"\n"}
        <span className="g">[  OK  ]</span> Sealed to {id.sealedTo}
      </pre>
      <dl className="tr-kv">
        <dt>Node key</dt>
        <dd className="tr-mono fp">{id.fingerprint}</dd>
      </dl>
      {s.idPhase === "show" ? (
        <section className="tr-panel tr-panel--intent tr-seed seed" aria-labelledby="seed-t">
          <div className="tr-panel__head">
            <h2 className="tr-h" id="seed-t">
              Recovery phrase
            </h2>
            <span className="tr-panel__meta">BIP39, 24 words, 256-bit</span>
          </div>
          <p className="tr-muted m0">
            Write these words on paper, in order. They rebuild this node's identity keys if the TPM is lost. Trinity never stores them and cannot show them again.
          </p>
          {s.confirmError && (
            <p className="halt-t m0 mt12" role="alert">
              {s.confirmError}
            </p>
          )}
          {s.wordsHidden ? (
            <div className="seed-hidden">Words hidden.</div>
          ) : (
            <ol className="tr-seed__grid" aria-label="Recovery words">
              {columnMajor(id.recoveryWords, 6).map(({ item, n }) => (
                <li key={n} className="tr-seed__w" value={n}>
                  <span>{n}</span>
                  {item}
                </li>
              ))}
            </ol>
          )}
          {id.isTestVector && (
            <p className="tr-small tr-faint m0">Shown here: the public BIP39 test vector. It is an example and must never protect a real node.</p>
          )}
          <div className="row-end">
            <button type="button" className="tr-btn tr-btn--secondary" onClick={() => set({ wordsHidden: !s.wordsHidden })}>
              {s.wordsHidden ? "Show words" : "Hide words"}
            </button>
          </div>
        </section>
      ) : (
        <section className="tr-panel tr-panel--intent" aria-labelledby="confirm-t">
          <div className="tr-panel__head">
            <h2 className="tr-h-s" id="confirm-t">
              Confirm three words
            </h2>
            <span className="tr-panel__meta">from your paper copy</span>
          </div>
          <div className="confirm">
            {s.confirmPositions.map((n, i) => (
              <label key={n} className="field">
                <span className="tr-label">Word {n}</span>
                <input
                  className="mono-in"
                  value={s.confirmInputs[i] ?? ""}
                  onChange={(e) => setConfirmInput(i, e.target.value)}
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  autoFocus={i === 0}
                />
              </label>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export function InstallStep({ inst }: { inst: Installer }) {
  const { s } = inst;
  const [showLog, setShowLog] = useState(false);
  const r = s.install;
  const pct = r.totalBytes ? (r.doneBytes / r.totalBytes) * 100 : 0;
  return (
    <div className="stk">
      <div>
        <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)} aria-label="Install progress">
          <i style={{ width: `${pct}%` }} className={r.status === "failed" ? "bad" : ""} />
        </div>
        <div className="bar-meta tr-mono">
          <span>{progressCount(r.doneBytes, r.totalBytes)}</span>
          <span>{Math.floor(pct)}%</span>
        </div>
      </div>
      {r.failure && (
        <section className="tr-panel tr-panel--halt tr-panel--dense" role="alert">
          <div className="tr-panel__head">
            <h2 className="tr-h-s halt-t">{r.steps[r.failure.index]?.label} failed</h2>
          </div>
          <p className="m0 tr-mono tr-small">{r.failure.reason}</p>
          <div className="tr-label mt12">Not changed</div>
          <ul className="plain">
            {r.failure.notChanged.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </section>
      )}
      <ol className="isteps" aria-label="Install steps">
        {r.steps.map((st, i) => {
          const status = r.stepStatus[i] ?? "pending";
          return (
            <li key={st.id} className={status} aria-current={status === "running" ? "step" : undefined}>
              <span className="tag">{TAG[status]}</span>
              {st.label}
            </li>
          );
        })}
      </ol>
      <div>
        <button type="button" className="tr-btn tr-btn--ghost" aria-expanded={showLog} onClick={() => setShowLog((v) => !v)}>
          {showLog ? "Hide log" : "Show log"}
        </button>
        {showLog && (
          <pre className="tr-term log" aria-label="Install log">
            {r.log.map((l, i) => (
              <span key={i} className={l.startsWith("[  OK") ? "g" : l.startsWith("[ FAIL") ? "r" : "m"}>
                {l}
                {"\n"}
              </span>
            ))}
          </pre>
        )}
      </div>
    </div>
  );
}

const TAG = { pending: "[      ]", running: "[ .... ]", ok: "[  OK  ]", fail: "[ FAIL ]" } as const;

export function DoneStep({ inst }: { inst: Installer }) {
  const { s, profile, disk } = inst;
  return (
    <div className="stk">
      <dl className="tr-kv summary">
        <dt>Image</dt>
        <dd className="tr-mono">
          {s.facts?.image.version} <span className="ok-t">✓ signature verified</span>
        </dd>
        <dt>Encryption</dt>
        <dd className="tr-mono">
          sovereign-memory on {disk?.device}, LUKS2 <span className="ok-t">✓ sealed to TPM 2.0</span>
        </dd>
        <dt>Node key</dt>
        <dd className="tr-mono fp">
          {s.identity?.fingerprint} <span className="ok-t">✓ recovery phrase confirmed</span>
        </dd>
        <dt>Profile</dt>
        <dd>{profile?.name}</dd>
      </dl>
      <p className="m0">Remove the install media and restart.</p>
    </div>
  );
}
