import type { Locale } from "./messages";

// Metro inlines the variable. A probe that acts during a save needs a longer one than the default.
export const scenario: { readonly locale: Locale; readonly saveDelay: number } = {
  locale: "en",
  saveDelay: Number(process.env.EXPO_PUBLIC_SAVE_DELAY_MS ?? 250),
};
