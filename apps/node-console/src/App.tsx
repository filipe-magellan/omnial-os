import type { NodeClient } from "./api";
import { Shell } from "./components/Shell";
import { ROUTES, type Route } from "./routes";
import { NodeProvider } from "./state/NodeProvider";
import { SelectionProvider } from "./state/selection";
import { ToastProvider } from "./state/toast";
import { useHashRoute } from "./state/useHashRoute";
import { Audit } from "./views/Audit";
import { Invariants } from "./views/Invariants";
import { Nhis } from "./views/Nhis";
import { Overview } from "./views/Overview";
import { Skills } from "./views/Skills";
import { Stamps } from "./views/Stamps";

const VIEWS: Record<Route, () => React.JSX.Element> = {
  overview: Overview,
  stamps: Stamps,
  nhis: Nhis,
  skills: Skills,
  invariants: Invariants,
  audit: Audit,
};

function Console() {
  const route = useHashRoute(ROUTES, "overview");
  const View = VIEWS[route];
  return (
    <Shell route={route}>
      <View />
    </Shell>
  );
}

export function App({ client }: { client: NodeClient }) {
  return (
    <ToastProvider>
      <NodeProvider client={client} fallback={<div className="tr-root boot tr-mono tr-faint">Connecting to the node…</div>}>
        <SelectionProvider>
          <Console />
        </SelectionProvider>
      </NodeProvider>
    </ToastProvider>
  );
}
