import type { Locale } from "./messages";

const query = new URLSearchParams(location.search);
const locale = query.get("locale") === "long" ? "fr" : "en";
document.documentElement.lang = locale; // the dialog portal is outside the root element
const saveDelay = Number(query.get("saveDelay") || 250);
export const scenario: { readonly locale: Locale; readonly saveDelay: number } = {
  locale,
  saveDelay: saveDelay >= 0 ? saveDelay : 250,
};
