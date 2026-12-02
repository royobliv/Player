import { useCallback, useEffect, useState } from "react";

export type ThemeMode = "dark" | "light" | "system";
const KEY = "pots_theme";

function apply(mode: ThemeMode) {
  const dark =
    mode === "dark" ||
    (mode === "system" &&
      (typeof window === "undefined" || window.matchMedia("(prefers-color-scheme: dark)").matches));
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.classList.toggle("light", !dark);
  let meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.setAttribute("name", "theme-color");
    document.head.appendChild(meta);
  }
  meta.setAttribute("content", dark ? "#161316" : "#FBF6F2");
  return dark;
}

/** Theme state persisted in localStorage; `forced` (e.g. from an embed param) skips persistence. */
export function useTheme(forced?: ThemeMode) {
  const [mode, setMode] = useState<ThemeMode>("dark");
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    if (forced) return setMode(forced);
    const saved = localStorage.getItem(KEY) as ThemeMode | null;
    if (saved === "dark" || saved === "light" || saved === "system") setMode(saved);
    else setMode("dark");
  }, [forced]);

  useEffect(() => {
    setIsDark(apply(mode));
    if (mode !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const h = () => setIsDark(apply("system"));
    mq.addEventListener("change", h);
    return () => mq.removeEventListener("change", h);
  }, [mode]);

  const cycle = useCallback(() => {
    setMode((m) => {
      const next: ThemeMode =
        m === "system" ? (isDark ? "light" : "dark") : m === "dark" ? "light" : "system";
      if (!forced) localStorage.setItem(KEY, next);
      return next;
    });
  }, [isDark, forced]);

  return { mode, isDark, cycle };
}
