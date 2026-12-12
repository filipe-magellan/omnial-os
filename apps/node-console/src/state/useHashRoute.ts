import { useEffect, useState } from "react";

/** Minimal hash router: `#audit` → "audit". Falls back to `fallback` for unknown routes. */
export function useHashRoute<T extends string>(routes: readonly T[], fallback: T): T {
  const read = (): T => {
    const h = window.location.hash.slice(1) as T;
    return routes.includes(h) ? h : fallback;
  };
  const [route, setRoute] = useState<T>(read);
  useEffect(() => {
    const on = () => {
      setRoute(read());
      window.scrollTo(0, 0);
      document.getElementById("main")?.focus({ preventScroll: true });
    };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return route;
}
