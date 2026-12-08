import { createContext, useContext } from "react";

export const PreferencesContext = createContext(null);

/** { theme, toggleTheme, lang, setLang, t } from the PreferencesProvider. */
export function usePreferences() {
  return useContext(PreferencesContext);
}
