import type { Locale } from "./messages";

export interface Scenario {
  readonly locale: Locale;
  readonly saveDelay: number;
  readonly view: string | null;
  readonly theme: "touchLight" | "touchDark";
  /** The careless variant: every control that can have focus is disabled during a save. */
  readonly disableAll: boolean;
}

// Metro inlines the variables. A probe that acts during a save needs a longer one than the default.
export const scenario: Scenario = {
  locale: "en",
  saveDelay: Number(process.env.EXPO_PUBLIC_SAVE_DELAY_MS ?? 250),
  view: process.env.EXPO_PUBLIC_VIEW ?? null,
  theme: "touchLight",
  disableAll: false,
};
