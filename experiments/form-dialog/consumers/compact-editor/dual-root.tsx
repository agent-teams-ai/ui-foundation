import { createRoot, type Root } from "react-dom/client";
import Sample from "./Sample";

const roots = new Map<"a" | "b", Root>();
function mount(id: "a" | "b") {
  if (roots.has(id)) return;
  const node = document.getElementById(`root-${id}`);
  if (!node) throw new Error(`missing root ${id}`);
  const root = createRoot(node);
  roots.set(id, root);
  root.render(<Sample heading={`Compact ${id.toUpperCase()}`} initialTheme={id === "a" ? "fixtureDark" : "fixtureLight"} landmark={id === "a" ? "main" : "region"} />);
}
for (const id of ["a", "b"] as const) {
  document.getElementById(`remove-${id}`)?.addEventListener("click", () => { roots.get(id)?.unmount(); roots.delete(id); });
  document.getElementById(`mount-${id}`)?.addEventListener("click", () => mount(id));
  mount(id);
}
