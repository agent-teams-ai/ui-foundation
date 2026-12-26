const elementId = "ui-theme-styles";

/**
 * Installs the theme CSS where the content policy refuses inline style text: an empty style element
 * is filled through CSSOM, so the policy only needs the hash of an empty style.
 * Call it once, before the first render: `installThemeStyles(() => config.getCSS())`, and give the
 * result to `TamaguiProvider` as `disableInjectCSS`. Returns `false` on a server and in native,
 * where the provider handles the CSS itself.
 */
export function installThemeStyles(readCss: () => string): boolean {
  if (typeof document === "undefined") {
    return false;
  }
  // HTML rendered on a server already has the provider's sheet, unless the policy refused it.
  const rendered = [
    ...document.querySelectorAll<HTMLStyleElement>('style[data-href~="tamagui-css"]'),
  ];
  if (rendered.some(({ sheet }) => sheet !== null && sheet.cssRules.length > 0)) {
    return true;
  }
  // A repeated call, for example after a hot reload, replaces the sheet.
  document.getElementById(elementId)?.remove();
  const element = document.createElement("style");
  element.id = elementId;
  // First in the head, so the styles of components stay above the theme defaults.
  document.head.prepend(element);
  if (element.sheet === null) {
    element.remove();
    throw new Error("The content policy must allow an empty style element");
  }
  const parsed = new CSSStyleSheet();
  parsed.replaceSync(readCss());
  for (const [index, rule] of [...parsed.cssRules].entries()) {
    element.sheet.insertRule(rule.cssText, index);
  }
  return true;
}
