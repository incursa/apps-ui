export type AppsTheme = "light" | "dark" | "system";
export type AppsThemeChangeDetail = { theme: AppsTheme; resolvedTheme: "light" | "dark" };

export function setAppsTheme(theme: AppsTheme, root: HTMLElement = document.documentElement): void {
  const resolvedTheme = theme === "system" ? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : theme;
  root.dataset.theme = resolvedTheme;
  root.dataset.themeMode = theme;
  root.style.colorScheme = resolvedTheme;
  root.dispatchEvent(new CustomEvent<AppsThemeChangeDetail>("apps-theme-change", { bubbles: true, detail: { theme, resolvedTheme } }));
}
