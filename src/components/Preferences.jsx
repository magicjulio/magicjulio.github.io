import { useCallback, useEffect, useMemo, useState } from "react";
import { PreferencesContext } from "./preferences-context";

/** Site-wide theme (dark/light) and language (en/de), remembered between visits. */

function readStored(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function store(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Private mode or blocked storage: the choice just won't be remembered.
  }
}

function initialTheme() {
  // index.html sets this before the first paint, so there's no flash of the wrong theme.
  const fromDocument = document.documentElement.dataset.theme;
  if (fromDocument === "light" || fromDocument === "dark") return fromDocument;
  return window.matchMedia?.("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

function initialLang() {
  const stored = readStored("lang");
  if (stored === "en" || stored === "de") return stored;
  return navigator.language?.toLowerCase().startsWith("de") ? "de" : "en";
}

export function PreferencesProvider({ children }) {
  const [theme, setTheme] = useState(initialTheme);
  const [lang, setLang] = useState(initialLang);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.style.colorScheme = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", theme === "light" ? "#fafafa" : "#09090b");
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const toggleTheme = useCallback(() => {
    setTheme((current) => {
      const next = current === "light" ? "dark" : "light";
      store("theme", next);
      return next;
    });
  }, []);

  const chooseLang = useCallback((next) => {
    setLang(next);
    store("lang", next);
  }, []);

  /** Pick the right language from an { en, de } pair; anything else passes through. */
  const t = useCallback(
    (value) => (value && typeof value === "object" && "en" in value ? value[lang] : value),
    [lang]
  );

  const value = useMemo(
    () => ({ theme, toggleTheme, lang, setLang: chooseLang, t }),
    [theme, toggleTheme, lang, chooseLang, t]
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}
