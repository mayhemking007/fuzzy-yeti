export const defaults = {
  font: "Literata",
  size: 19,
  spacing: 1.7,
  margin: 8,
  appearance: "Paper",
  mode: "Pages",
  layout: "Paper",
  width: 860,
};
export type Preferences = typeof defaults;
const prefix = "fy-reader:";
export function restore<T extends Record<string, string | number>>(
  key: string,
  defaultValue: T,
) {
  try {
    const raw = JSON.parse(localStorage.getItem(prefix + key) ?? "null");
    if (
      raw &&
      Object.keys(defaultValue).every(
        (k) => typeof raw[k] === typeof defaultValue[k],
      )
    )
      return raw as T;
  } catch {}
  return defaultValue;
}
export const fonts = ["Literata", "Publisher", "Serif", "Sans serif"];
export const layouts = ["Paper", "Seamless", "Framed"];
export const appearances = ["Paper", "Sepia", "Dark"];
export function preferences() {
  // Older saved preferences predate the layout and width controls.
  const { layout, width, ...previous } = defaults;
  const p = { layout, width, ...restore("settings", previous) };
  if (!layouts.includes(p.layout)) p.layout = layout;
  if (!Number.isInteger(p.width) || p.width < 540 || p.width > 1080)
    p.width = width;
  return fonts.includes(p.font) &&
    appearances.includes(p.appearance) &&
    ["Pages", "Scroll"].includes(p.mode) &&
    p.size >= 14 &&
    p.size <= 34 &&
    p.margin >= 2 &&
    p.margin <= 18 &&
    p.spacing >= 1.2 &&
    p.spacing <= 2.4
    ? p
    : defaults;
}
export function save(key: string, value: object) {
  try {
    localStorage.setItem(prefix + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
export function clearReader(scope: "all" | "progress" | "preferences" = "all") {
  for (const key of Object.keys(localStorage))
    if (
      key.startsWith(prefix) &&
      (scope === "all" ||
        (scope === "preferences") === (key === prefix + "settings"))
    )
      localStorage.removeItem(key);
}
