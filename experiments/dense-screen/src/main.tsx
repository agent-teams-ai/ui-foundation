import { useState } from "react";
import { createRoot } from "react-dom/client";
import type { Kit } from "./kit";
import { Screen } from "./Screen";

const variants: Record<string, () => Promise<{ kit: Kit }>> = {
  dom: () => import("./dom"),
  tamagui: () => import("./tamagui"),
  mixed: () => import("./mixed"),
};
const { kit } = await variants[new URLSearchParams(location.search).get("kit") ?? "tamagui"]!();

/** Opens and closes the whole screen, as a product does when it changes a tab. */
function App() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" data-testid="open" onClick={() => setOpen(!open)}>
        {open ? "Close the screen" : "Open the screen"}
      </button>
      {open ? <Screen kit={kit} /> : null}
    </>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
