/** Native components read theme values directly, so there is no style sheet to install. */
export function installThemeStyles(_owner: string, _readCss: () => string): boolean {
  return false;
}
