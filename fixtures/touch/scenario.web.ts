import type { Scenario } from "./scenario";

const query = new URLSearchParams(location.search);
const view = query.get("view");
const locale = query.get("locale") === "long" && view === null ? "fr" : "en"; // the gallery is only in English
document.documentElement.lang = locale; // the dialog is outside the root element
export const scenario: Scenario = {
  locale,
  saveDelay: Number(query.get("saveDelay") ?? 250),
  view,
  theme: query.get("theme") === "dark" ? "touchDark" : "touchLight",
  disableAll: query.has("disableAll"),
};
