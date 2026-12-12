# Installer and boot screens

Reference renderings of the Trinity.OS boot path and the first-run installer, built from *Part VI · OS and installation surfaces* of the Trinity.OS design system. They run on a sample machine: nothing is written anywhere.

- **Boot** (`#boot`): the GRUB boot menu (3 s countdown, any key stops it), the Plymouth splash (mark sequence, linear forward-only progress, one status line), the LUKS2 disk unlock prompt, the verbose console on Esc, then a hand-off card.
- **Installer** (`#install`): the six GUI steps, Welcome, Profile, Disk and encryption, Identity, Install, Done, with the step rail, the image signature in the rail footer, and one named primary action per step.
- **Text-mode installer** (`#install-tui`): the same installer at 80 × 24, keyboard only. Both front ends render from one state hook (`useInstaller`) and one copy module (`copy.ts`), so they always show the same step, copy and primary action.

## Run it

```sh
npm install
npm run dev        # http://localhost:5173, opens an index of every screen and state
npm test           # Vitest, jsdom
npm run build      # typecheck, then build to dist/
```

## Sample-machine switches

Add these to the hash query, e.g. `#install?tpm=0&secureboot=0`:

| Switch | Effect |
| --- | --- |
| `tpm=0` | No TPM 2.0: Welcome shows the halt panel and the installation cannot start |
| `secureboot=0` | Secure Boot off: Welcome shows the caution badge |
| `fail=<step id>` | That install step fails part way, e.g. `fail=usr-b`; ids are in `src/api/mock/sampleData.ts` |
| `unlock=1` | Boot stops for the disk passphrase. The sample passphrase is `trinity`; three attempts |
| `speed=10` | Runs the simulated work ten times faster |

## Layout

```
src/
  api/
    types.ts            machine facts, disks, profiles, identity, install events, boot entries and units
    client.ts           InstallerClient and BootClient: the only way the UI reaches the machine
    scenario.ts         the sample-machine switches above
    mock/               the sample machine (values marked GUESS are not in the design system)
  boot/                 BootMenu (GRUB), BootFlow (splash, unlock prompt, verbose console, hand-off)
  installer/
    useInstaller.ts     shared state and actions; derives each step's primary and secondary action
    copy.ts             step titles and purposes, shared by both front ends
    Gui.tsx, steps.tsx  the GUI installer
    Tui.tsx             the text-mode installer
  components/Mark.tsx   the mark (with the boot sequence) and the wordmark
  styles/               boot.css (sized in vh, like the themes), installer.css, app.css
```

Design tokens and `tr-*` styles come from [`packages/design`](../../packages/design).

## Connecting the real machine

The real boot path is a GRUB theme and a Plymouth theme, and the real installer backend does not exist yet. To wire this up:

1. Add an `InstallerClient` next to `mock/` that maps `probe`, `createIdentity` and `install` onto the installer backend (for example a local HTTP API served by the install image, with install events over SSE), and return it from `createClients()` in `src/api/index.ts`.
2. Keep the GRUB `theme.txt` and Plymouth script in step with `boot.css`: positions there are fractions of the screen, as here.

## Open questions

Marked `GUESS` in the code:

- Install steps, their sizes and the failure copy; what *Start over* does after a failure (it returns to the disk step).
- Profile disk minimums and inference tiers for the headless and air-gapped profiles.
- Partition sizes (ESP 1 GiB is in the spec; `/usr` slots are 8 GiB here).
- Boot units and their console lines; what happens after the last passphrase attempt.
- The TTY emblem is printed in the default foreground; colouring the middle link Lime needs the per-cell map from the 16 px mark.
- The hand-off card after boot stands in for the lock screen, which is not built yet.
