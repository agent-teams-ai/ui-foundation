import { installThemeStyles } from "@agent-teams/ui-tamagui/styles";
import { createRoot } from "react-dom/client";
import Gallery from "./Gallery";
import Sample from "./Sample";
import { config } from "./ui";

const query = new URLSearchParams(location.search);
const locale = query.get("locale") === "long" ? "de" : "en";
document.documentElement.lang = locale; // the dialog is outside the root element
// A repeated call, as after a hot reload.
if (query.has("reinstall")) installThemeStyles(() => config.getCSS());
const theme = query.get("theme") === "light" ? "compactLight" : "compactDark";
createRoot(document.getElementById("root")!).render(
  query.get("view") === "gallery" ? (
    <Gallery theme={theme} />
  ) : (
    <Sample
      locale={locale}
      initialTheme={theme}
      saveDelay={Number(query.get("saveDelay") ?? 250)}
      disableAll={query.has("disableAll")}
    />
  ),
);
