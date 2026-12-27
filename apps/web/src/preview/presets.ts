// Logical CSS pixels. E-reader panels use two reference pixels per CSS pixel.
// See ARCHITECTURE.md for the source dimensions and simulation limits.
export const categories = [
  "Kobo",
  "Kindle",
  "Mobile",
  "Tablet",
  "Desktop",
] as const;
export type Category = (typeof categories)[number];
export type Preset = {
  category: Category;
  name: string;
  width: number;
  height: number;
};
export const presets: Preset[] = [
  { category: "Kobo", name: "Clara BW", width: 536, height: 724 },
  { category: "Kobo", name: "Libra 2", width: 632, height: 840 },
  { category: "Kobo", name: "Sage", width: 720, height: 960 },
  { category: "Kindle", name: "Basic (2024)", width: 536, height: 724 },
  { category: "Kindle", name: "Paperwhite (2024)", width: 632, height: 840 },
  { category: "Kindle", name: "Scribe (2024)", width: 930, height: 1240 },
  { category: "Mobile", name: "Standard phone", width: 390, height: 844 },
  { category: "Mobile", name: "Large phone", width: 430, height: 932 },
  { category: "Tablet", name: "Standard tablet", width: 768, height: 1024 },
  { category: "Tablet", name: "Large tablet", width: 1024, height: 1366 },
  { category: "Desktop", name: "Laptop", width: 1366, height: 768 },
  { category: "Desktop", name: "Desktop monitor", width: 1920, height: 1080 },
];
export function presetDefaults(device: Preset) {
  return {
    device,
    landscape: device.width > device.height,
    grayscale: device.category === "Kobo" || device.category === "Kindle",
    zoom: 1,
  };
}
export function viewport(device: Preset, landscape: boolean) {
  const short = Math.min(device.width, device.height),
    long = Math.max(device.width, device.height);
  return { width: landscape ? long : short, height: landscape ? short : long };
}
export function fit(
  width: number,
  height: number,
  availableWidth: number,
  availableHeight: number,
) {
  return Math.min(
    Math.max(1, availableWidth) / width,
    Math.max(1, availableHeight) / height,
  );
}
