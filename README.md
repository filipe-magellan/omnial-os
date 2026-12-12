# omnial-os

Trinity.OS (formerly Omnial).

## Contents

- [`apps/node-console`](apps/node-console): the local console an Execution Node serves for supervising its NHIs (Stamp requests, Passports, skills and limits, invariants, hash-chained audit log). React + TypeScript + Vite, currently on sample data behind a `NodeClient` interface.
- [`apps/installer`](apps/installer): the boot screens (boot menu, splash, disk unlock, verbose console) and the first-run installer, GUI and text-mode, on a sample machine.
- [`packages/design`](packages/design): the design tokens and `tr-*` component styles both apps share.
