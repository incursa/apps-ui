/*
 * Copyright (c) Incursa
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

export type AppsTheme = "light" | "dark" | "system";
export type AppsThemeChangeDetail = { theme: AppsTheme; resolvedTheme: "light" | "dark" };

export function setAppsTheme(theme: AppsTheme, root: HTMLElement = document.documentElement): void {
  const resolvedTheme = theme === "system" ? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : theme;
  root.dataset.theme = resolvedTheme;
  root.dataset.themeMode = theme;
  root.style.colorScheme = resolvedTheme;
  root.dispatchEvent(new CustomEvent<AppsThemeChangeDetail>("apps-theme-change", { bubbles: true, detail: { theme, resolvedTheme } }));
}
