// @ts-nocheck
import { createContext, useSyncExternalStore } from "react";
import { THEMES } from "../ChainmailFlow.utils";

export const ThemeCtx = createContext(THEMES.light);

function readMode() {
  if (typeof document === "undefined") return "light";
  for (const el of [document.documentElement, document.body]) {
    if (!el) continue;
    const dt = el.getAttribute("data-theme") || el.getAttribute("data-mode");
    if (dt === "dark" || dt === "light") return dt;
    if (el.classList.contains("dark")) return "dark";
    if (el.classList.contains("light")) return "light";
  }
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function subscribe(onStoreChange) {
  const update = () => onStoreChange();
  const mo = new MutationObserver(update);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme", "data-mode"] });
  if (document.body) mo.observe(document.body, { attributes: true, attributeFilter: ["class", "data-theme", "data-mode"] });
  const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
  mq?.addEventListener?.("change", update);
  return () => {
    mo.disconnect();
    mq?.removeEventListener?.("change", update);
  };
}

const getServerMode = () => "light";

export function useThemeMode(theme) {
  const domMode = useSyncExternalStore(subscribe, readMode, getServerMode);
  return theme === "light" || theme === "dark" ? theme : domMode;
}