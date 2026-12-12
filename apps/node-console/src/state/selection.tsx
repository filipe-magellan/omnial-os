import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

/** Which item each list view has selected. Kept above the router so it survives navigation. */
export interface Selection {
  stamp: string | null;
  nhi: string;
  skill: string;
}

type Ctx = [Selection, (patch: Partial<Selection>) => void];
const SelectionContext = createContext<Ctx | null>(null);

export function SelectionProvider({ children }: { children: ReactNode }) {
  const [sel, setSel] = useState<Selection>({ stamp: null, nhi: "finance-reconciler", skill: "skill-sepa-bank" });
  const update = useCallback((patch: Partial<Selection>) => setSel((s) => ({ ...s, ...patch })), []);
  return <SelectionContext.Provider value={[sel, update]}>{children}</SelectionContext.Provider>;
}

export function useSelection(): Ctx {
  const ctx = useContext(SelectionContext);
  if (!ctx) throw new Error("useSelection must be used inside <SelectionProvider>");
  return ctx;
}
