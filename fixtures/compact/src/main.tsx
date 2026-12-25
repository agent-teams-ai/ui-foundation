import { createRoot } from "react-dom/client";
import Gallery from "./Gallery";
import Sample from "./Sample";

const query = new URLSearchParams(location.search);
const locale = query.get("locale") === "long" ? "de" : "en";
document.documentElement.lang = locale; // the dialog is outside the root element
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
