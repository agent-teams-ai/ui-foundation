const elementId = "ui-theme-styles";
const ownerAttribute = "data-ui-theme-owner";
const configRuleCountAttribute = "data-ui-theme-config-rules";

function rules(sheet: CSSStyleSheet): string[] {
  return [...sheet.cssRules].map((rule) => rule.cssText);
}

function matches(expected: readonly string[], actual: readonly string[]): boolean {
  return (
    expected.length === actual.length && expected.every((rule, index) => rule === actual[index])
  );
}

function validateInstalledSheets(installed: readonly HTMLStyleElement[]): void {
  if (
    installed.some((element) => {
      const count = element.getAttribute(configRuleCountAttribute);
      return (
        element.tagName !== "STYLE" ||
        element.sheet === null ||
        count === null ||
        !/^\d+$/u.test(count) ||
        Number(count) > element.sheet.cssRules.length
      );
    })
  ) {
    throw new Error("UI_THEME_STYLES_CONFIG_CONFLICT: installed CSS ownership is invalid");
  }
}

/**
 * Installs the theme CSS where the content policy refuses inline style text: an empty style element
 * is filled through CSSOM, so the policy only needs the hash of an empty style.
 * The document has one Host-owned Tamagui config. Pass its stable owner ID before the first render:
 * `installThemeStyles("my-product", () => config.getCSS())`, and give the
 * result to `TamaguiProvider` as `disableInjectCSS`. Returns `false` on a server and in native,
 * where the provider handles the CSS itself.
 * A server Host emits `<meta name="ui-theme-owner" content="my-product" />` in its HTML so its
 * additional SSR atomic rules can be retained after the complete config rules are checked.
 */
export function installThemeStyles(owner: string, readCss: () => string): boolean {
  if (typeof owner !== "string" || owner.trim().length === 0) {
    throw new TypeError("UI_THEME_STYLES_INVALID_OWNER: provide a non-empty Host ID");
  }
  if (typeof document === "undefined") {
    return false;
  }
  // The DOM retains ownership across module reloads and copies of this entry point.
  const installed = [...document.querySelectorAll<HTMLStyleElement>(`[${ownerAttribute}]`)];
  const previous = document.getElementById(elementId);
  // The Host emits this in server HTML, before the client installer runs. Tamagui can append
  // atomic rules while rendering, so those server rules require an explicit owner as well.
  const markers = [...document.querySelectorAll<HTMLMetaElement>('meta[name="ui-theme-owner"]')];
  if (
    markers.some((marker) => marker.content !== owner) ||
    installed.some((element) => element.getAttribute(ownerAttribute) !== owner) ||
    (previous !== null && !installed.includes(previous as HTMLStyleElement))
  ) {
    throw new Error("UI_THEME_STYLES_OWNER_CONFLICT: this document already has a style owner");
  }
  validateInstalledSheets(installed);
  const parsed = new CSSStyleSheet();
  parsed.replaceSync(readCss());
  const expected = rules(parsed);
  if (expected.length === 0) {
    throw new Error("UI_THEME_STYLES_EMPTY: the Host config must provide CSS rules");
  }
  // Without a server owner, require the entire sheet. With one, compare every rule from
  // the current config, and let that owner retain the atomic rules appended by server rendering.
  const rendered = [
    ...document.querySelectorAll<HTMLStyleElement>('style[data-href~="tamagui-css"]'),
  ].filter(({ sheet }) => sheet !== null && sheet.cssRules.length > 0);
  const unclaimed = rendered.filter((element) => !installed.includes(element));
  if (unclaimed.length > 0) {
    const actual = unclaimed.flatMap((element) => rules(element.sheet!));
    if (!matches(expected, markers.length === 0 ? actual : actual.slice(0, expected.length))) {
      throw new Error("UI_THEME_STYLES_CONFIG_CONFLICT: server CSS belongs to another config");
    }
    let remaining = expected.length;
    for (const element of unclaimed) {
      const count = Math.min(remaining, element.sheet!.cssRules.length);
      element.setAttribute(ownerAttribute, owner);
      element.setAttribute(configRuleCountAttribute, String(count));
      remaining -= count;
    }
  }
  const owned = [...new Set([...installed, ...unclaimed])];
  const currentConfigRules = owned.flatMap((element) =>
    rules(element.sheet!).slice(0, Number(element.getAttribute(configRuleCountAttribute))),
  );
  if (unclaimed.length > 0 || (owned.length > 0 && matches(expected, currentConfigRules))) {
    return true;
  }
  // Same-owner HMR replaces its sheet only after the new sheet was fully installed.
  // A callback, parse or policy failure leaves the last working sheet intact.
  const element = document.createElement("style");
  // First in the head, so the styles of components stay above the theme defaults.
  document.head.prepend(element);
  if (element.sheet === null) {
    element.remove();
    throw new Error("The content policy must allow an empty style element");
  }
  try {
    const retained = owned.flatMap((old) =>
      rules(old.sheet!).slice(Number(old.getAttribute(configRuleCountAttribute))),
    );
    for (const [index, rule] of [...expected, ...retained].entries()) {
      element.sheet.insertRule(rule, index);
    }
  } catch (error) {
    element.remove();
    throw error;
  }
  for (const old of owned) {
    old.remove();
  }
  element.id = elementId;
  element.setAttribute(ownerAttribute, owner);
  element.setAttribute(configRuleCountAttribute, String(expected.length));
  return true;
}
