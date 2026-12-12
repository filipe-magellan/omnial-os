/**
 * Picks the NodeClient the console talks to.
 *
 * Today only the in-memory sample client exists. When the node serves a local
 * API, add a client next to ./mock that implements NodeClient and return it
 * here (for example when `import.meta.env.VITE_NODE_API` is set).
 */
import type { NodeClient } from "./client";
import { MockNodeClient } from "./mock/MockNodeClient";

export function createNodeClient(): NodeClient {
  return new MockNodeClient();
}

export type { NodeClient } from "./client";
export { NodeCommandError } from "./client";
export * from "./types";
