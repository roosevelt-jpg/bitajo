"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";

const KEY = "bitajo_theme";

export type ThemeMode = "light" | "dark";

export function readStoredTheme(): ThemeMode | null {
  if (typeof window === "undefined") return null;
  const v = window.localStorage.getItem(KEY);
  return v === "light" || v === "dark" ? v : null;
}

export function applyTheme(mode: ThemeMode) {
  document.documentElement.dataset.theme = mode;
  window.localStorage.setItem(KEY, mode);
}

export function ThemeToggle({ className }: { className?: string }) {
  const [mode, setMode] = useState<ThemeMode>("light");

  useEffect(() => {
    const stored = readStoredTheme();
    if (stored) {
      setMode(stored);
      return;
    }
    const preferred = window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
    setMode((document.documentElement.dataset.theme as ThemeMode) || preferred);
  }, []);

  function toggle() {
    const next: ThemeMode = mode === "dark" ? "light" : "dark";
    applyTheme(next);
    setMode(next);
  }

  return (
    <button
      type="button"
      className={`iconbtn${className ? ` ${className}` : ""}`}
      aria-label={mode === "dark" ? "Switch to light theme" : "Switch to dark theme"}
      title="Light / dark"
      onClick={toggle}
    >
      <Icon name="sun" />
    </button>
  );
}

/** Inline before paint — keeps FOUC down. */
export const THEME_BOOT_SCRIPT = `(function(){try{var k='bitajo_theme';var s=localStorage.getItem(k);var m=s==='light'||s==='dark'?s:(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.dataset.theme=m;}catch(e){document.documentElement.dataset.theme='light';}})();`;
