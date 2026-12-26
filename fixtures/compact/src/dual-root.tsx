import { createRoot, type Root } from "react-dom/client";
import { TamaguiProvider } from "tamagui";
import Editor from "./Editor";
import { config, stylesInstalled } from "./ui";

const roots = new Map<"a" | "b", Root>();
function mount(id: "a" | "b") {
  if (roots.has(id)) {
    return;
  }
  const root = createRoot(document.getElementById(`root-${id}`)!);
  roots.set(id, root);
  root.render(
    <TamaguiProvider
      config={config}
      disableInjectCSS={stylesInstalled}
      defaultTheme={id === "a" ? "compactDark" : "compactLight"}
      isSubtreeRoot
    >
      <Editor
        heading={`Compact ${id.toUpperCase()}`}
        initialTheme={id === "a" ? "compactDark" : "compactLight"}
        landmark={id === "a" ? "main" : "region"}
      />
    </TamaguiProvider>,
  );
}
for (const id of ["a", "b"] as const) {
  document.getElementById(`remove-${id}`)!.addEventListener("click", () => {
    roots.get(id)?.unmount();
    roots.delete(id);
  });
  document.getElementById(`mount-${id}`)!.addEventListener("click", () => mount(id));
  mount(id);
}
