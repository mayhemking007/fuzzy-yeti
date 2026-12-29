export function coffeeProfile(value?: string) {
  const url = value?.trim();
  return url &&
    /^https:\/\/(?:www\.)?buymeacoffee\.com\/[a-z0-9_-]+\/?$/i.test(url)
    ? url
    : undefined;
}
export const coffeeUrl = coffeeProfile(
  process.env.NEXT_PUBLIC_BUY_ME_A_COFFEE_URL,
);
