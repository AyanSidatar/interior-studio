import { useEffect, useState } from "react";
import { api } from "./api";

/** Fetches an API path and tracks loading and error state. Aborts on change. */
export function useApi(path) {
  const [state, setState] = useState({ data: null, error: null, loading: true });

  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    setState({ data: null, error: null, loading: true });

    api(path, { signal: controller.signal })
      .then((data) => setState({ data, error: null, loading: false }))
      .catch((error) => {
        if (error.name !== "AbortError") {
          setState({ data: null, error, loading: false });
        }
      });

    return () => controller.abort();
  }, [path]);

  return state;
}
