"use client";

import { useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
let historyPatched = false;

function notifyQuery() {
  listeners.forEach((listener) => listener());
}

function patchHistory() {
  if (historyPatched) return;
  historyPatched = true;
  const push = history.pushState.bind(history);
  const replace = history.replaceState.bind(history);
  history.pushState = (...args: Parameters<History["pushState"]>) => {
    push(...args);
    notifyQuery();
  };
  history.replaceState = (...args: Parameters<History["replaceState"]>) => {
    replace(...args);
    notifyQuery();
  };
  window.addEventListener("popstate", notifyQuery);
}

function subscribe(onChange: () => void) {
  patchHistory();
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

/** Read a query param without suspending. useSearchParams() never resolves on the static iPhone build. */
export function useQueryParam(name: string): string | null {
  return useSyncExternalStore(
    subscribe,
    () => new URLSearchParams(window.location.search).get(name),
    () => null,
  );
}
