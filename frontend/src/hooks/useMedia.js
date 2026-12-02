import { useEffect, useState } from "react";

/** True while the viewport matches `query`. Starts false on the server and on first paint. */
export function useMedia(query) {
  const [matches, setMatches] = useState(() => (typeof window !== "undefined" ? window.matchMedia(query).matches : false));

  useEffect(() => {
    const mql = window.matchMedia(query);
    const update = () => setMatches(mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, [query]);

  return matches;
}

export const isDesktop = "(min-width: 768px)";
