const KEY = "theme";

/** Returns "dark" (default) or "light". Storage can be blocked, so every access is guarded. */
export function getStoredTheme() {
  try {
    return localStorage.getItem(KEY) === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

export function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    /* Storage unavailable: the theme still applies for this visit. */
  }
}
