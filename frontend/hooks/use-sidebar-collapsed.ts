import { useCallback, useSyncExternalStore } from "react";

const STORAGE_KEY = "sidebar-collapsed";
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener); // changes made in other tabs
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

const read = () => localStorage.getItem(STORAGE_KEY) === "true";

/** A display preference only. Real app data belongs in the database. */
export function useSidebarCollapsed(): [collapsed: boolean, toggle: () => void] {
  const collapsed = useSyncExternalStore(subscribe, read, () => false);
  const toggle = useCallback(() => {
    localStorage.setItem(STORAGE_KEY, String(!read()));
    listeners.forEach((listener) => listener());
  }, []);
  return [collapsed, toggle];
}
