import { getConfig, getVariableValue } from "tamagui";

/**
 * The system font, as Tamagui calls it, and the families that every Android has. Not here: families such as
 * `sans-serif-medium`, whose name already chooses a weight.
 */
const systemFamilies: ReadonlySet<unknown> = new Set([
  "System",
  "sans-serif",
  "sans-serif-condensed",
  "serif",
  "monospace",
  "serif-monospace",
  "casual",
  "cursive",
]);

/**
 * The font and weight of text that stands out. For a font with a name, React Native on Android knows only
 * regular and bold, so 600 would look regular. A font that the product loads has a file for each weight,
 * which its `face` names. Bold would replace such a font without `face` by the system font.
 */
export function semibold(font: "body" | "heading") {
  const { family, face } = getConfig().fontsParsed[font] ?? {};
  const bold = !face && systemFamilies.has(getVariableValue(family));
  return { fontFamily: font, fontWeight: bold ? "600 android:700" : "600" } as const;
}
