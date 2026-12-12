# Node console

The local console an Execution Node serves for supervising its NHIs: sign or reject Stamp requests, suspend or revoke NHIs, watch per-skill cgroup limits and architectural invariants, and verify the hash-chained audit log.

Built with React, TypeScript and Vite, styled with the Trinity.OS design system (Obsidian + Lime, Space Grotesk and JetBrains Mono, `tr-*` components). Fonts are bundled, so the console makes no outside requests.

## Run it

```sh
npm install
npm run dev        # http://localhost:5173
npm test           # unit + UI tests (Vitest, jsdom)
npm run build      # typecheck, then build to dist/
```

Number keys 1 to 6 switch views. In the sample console any 6-digit PIN signs a Stamp.

## Layout

```
src/
  api/
    types.ts            domain types: NHI, Passport modes, Skill, Invariant, Stamp, AuditEntry
    client.ts           NodeClient: the only interface the UI uses to reach the node
    index.ts            createNodeClient(): picks the implementation
    mock/               in-memory sample node (illustrative data, real SHA-256 chain)
  lib/chain.ts          hash-chain append and verify (Web Crypto SHA-256)
  state/                NodeProvider (snapshot + client), toasts, selection, hash routing
  components/           tr-* components: StampCard, QosGauge, InvariantGrid, AuditTable, dialogs
  views/                Overview, Stamps, Nhis, Skills, Invariants, Audit
  styles/               console.css (shell); tokens and tr-* styles come from packages/design
```

## Connecting a real node

All data comes through `NodeClient` (`src/api/client.ts`). The UI loads a `NodeSnapshot`, subscribes to new snapshots, and sends commands (`signStamp`, `rejectStamp`, `inspectStamp`, `setNhiState`, `suspendAll`, `runConformance`, `verifyChain`). To use a real node:

1. Add a client next to `mock/` that maps commands onto the node's local HTTP API and `subscribe` onto an event stream (SSE or WebSocket).
2. Return it from `createNodeClient()` in `src/api/index.ts`, for example when `VITE_NODE_API` is set.

Leave `simulateStampRequest` undefined in a real client; the console then hides the "Simulate a new request" button. Stamp expiry, telemetry and invariant re-checks are the node's job, so the UI only renders what the snapshot says.
