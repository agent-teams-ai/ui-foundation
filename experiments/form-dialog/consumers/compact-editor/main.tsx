import { createRoot } from "react-dom/client";
import Sample from "./Sample";

const root = document.getElementById("root");
if (!root) throw new Error("missing root");
const query = new URLSearchParams(location.search);
createRoot(root).render(<Sample locale={query.get("locale") === "long" ? "de" : "en"} saveDelay={Number(query.get("saveDelay") ?? 250)} />);
