import type { Scenario } from "./scenario";

const query = new URLSearchParams(location.search);
const locale = query.get("locale") === "long" ? "fr" : "en";
document.documentElement.lang = locale; // the dialog is outside the root element
export const scenario: Scenario = {
  locale,
  saveDelay: Number(query.get("saveDelay") ?? 250),
  view: query.get("view"),
  disableAll: query.has("disableAll"),
};
