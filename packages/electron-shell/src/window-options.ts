import type { BrowserWindowConstructorOptions, WebPreferences } from "electron";

const configurable = ["devTools", "preload", "spellcheck"] as const;

/** The only web preferences a product controls. */
export type AppWebPreferences = Readonly<Pick<WebPreferences, (typeof configurable)[number]>>;

export type AppWindowOptions = Readonly<Omit<BrowserWindowConstructorOptions, "webPreferences">> & {
  readonly webPreferences?: AppWebPreferences | undefined;
  /** Opens `https` links that ask for a new window in the default browser. Off by default. */
  readonly openExternalLinks?: boolean | undefined;
};

/** Refuses unknown web preferences instead of ignoring them, so new Electron options stay closed. */
export function secureWindowOptions(
  options: Omit<AppWindowOptions, "openExternalLinks"> = {},
): BrowserWindowConstructorOptions {
  const { webPreferences = {}, ...windowOptions } = options;
  // Electron adopts existing contents from this untyped option and ignores the preferences below.
  if ("webContents" in windowOptions) {
    throw new TypeError("webContents cannot be passed to an application window");
  }
  const preferences = { ...webPreferences };
  for (const name of Object.keys(preferences)) {
    if (!(configurable as readonly string[]).includes(name)) {
      throw new TypeError(
        `webPreferences.${name} cannot be changed, expected one of: ${configurable.join(", ")}`,
      );
    }
  }
  return {
    ...windowOptions,
    webPreferences: {
      ...preferences,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      webviewTag: false,
    },
  };
}
