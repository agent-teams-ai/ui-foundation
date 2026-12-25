import { createRoot } from "react-dom/client";
import Sample from "./Sample";

const root = document.getElementById("root");
if (!root) throw new Error("missing root");
const query = new URLSearchParams(location.search);
const locale = query.get("locale") === "long" ? "de" : "en";
document.documentElement.lang = locale; // the dialog portal is outside the root element
const saveDelay = Number(query.get("saveDelay") || 250);
createRoot(root).render(<Sample locale={locale} saveDelay={saveDelay >= 0 ? saveDelay : 250} />);
