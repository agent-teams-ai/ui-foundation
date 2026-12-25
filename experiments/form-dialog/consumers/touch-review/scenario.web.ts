import type { Locale } from "./messages";

const query = new URLSearchParams(location.search);
export const scenario: { readonly locale: Locale; readonly saveDelay: number } = {
  locale: query.get("locale") === "long" ? "fr" : "en",
  saveDelay: Number(query.get("saveDelay") ?? 250),
};
