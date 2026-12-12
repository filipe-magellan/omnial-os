import { InvariantGrid } from "../components/InvariantGrid";
import { PageHead } from "../components/Shell";
import { errorText } from "../lib/errors";
import { useNode } from "../state/NodeProvider";
import { useToast } from "../state/toast";

export function Invariants() {
  const { snapshot: s, client } = useNode();
  const toast = useToast();
  return (
    <>
      <PageHead
        title="Invariants"
        actions={
          <button
            className="tr-btn tr-btn--secondary"
            onClick={async () => {
              try {
                await client.runConformance();
                toast("Conformance vectors ran. Results are in the audit log.");
              } catch (e) {
                toast(errorText(e), "bad");
              }
            }}
          >
            Run conformance check
          </button>
        }
      >
        One cell per architectural invariant. A trip fires the kill-switch on the skill involved and writes to the audit log.
      </PageHead>
      <InvariantGrid invariants={s.invariants} />
      <p className="note">A tripped invariant stays visible until the skill is re-certified. It cannot be dismissed.</p>
    </>
  );
}
