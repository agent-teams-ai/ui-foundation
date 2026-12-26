import type { Theme } from "@agent-teams/ui-theme";
import {
  createV6Config,
  fonts as systemFonts,
  withTailwindTypeScale,
  type defaultSizing,
  type media,
  type settings,
  type shorthands,
  type tokens,
} from "@tamagui/config/v6-base";
import type { CreateTamaguiProps } from "tamagui";
import { toTamaguiTheme, type TamaguiTheme } from "../theme/toTamaguiTheme.js";

type Themes = Readonly<Record<string, Theme>>;
type Fonts = NonNullable<CreateTamaguiProps["fonts"]>;
type SystemFonts = typeof systemFonts;

export interface UiConfigOptions<ProductThemes extends Themes, ProductFonts extends Fonts> {
  /** One entry per product theme. Product colors go next to the shared roles. */
  readonly themes: ProductThemes;
  /** Made with Tamagui's `createFont`. The components use `body` and `heading`, by default the system font. */
  readonly fonts?: ProductFonts | undefined;
}

/** Input for `createTamagui`. */
export interface UiConfig<ProductThemes extends Themes, ProductFonts extends Fonts> {
  media: typeof media;
  shorthands: typeof shorthands;
  settings: Omit<typeof settings, "addThemeClassName">;
  sizing: typeof defaultSizing;
  tokens: typeof tokens;
  themes: { [Name in keyof ProductThemes]: TamaguiTheme<ProductThemes[Name]> };
  fonts: Omit<SystemFonts, keyof ProductFonts> & {
    [Name in keyof ProductFonts]: ProductFonts[Name] &
      Pick<SystemFonts["body"], "size" | "lineHeight">;
  };
}

/**
 * Builds the Tamagui config of a product. The product passes it to `createTamagui`, extends it when
 * needed and declares the type of the result.
 */
export function createUiConfig<ProductThemes extends Themes, ProductFonts extends Fonts = {}>({
  themes,
  fonts,
}: UiConfigOptions<ProductThemes, ProductFonts>): UiConfig<ProductThemes, ProductFonts> {
  const converted = Object.fromEntries(
    Object.entries(themes).map(([name, theme]) => [name, toTamaguiTheme(theme)]),
  );
  // The type scale keeps plain Tamagui text of the product working with a product font.
  const productFonts = Object.fromEntries(
    Object.entries<Fonts[string]>(fonts ?? {}).map(([name, font]) => {
      const scaled = withTailwindTypeScale({ ...font, lineHeight: font.lineHeight ?? {} });
      // The scale replaces entries of the same name, and those of the product must win.
      return [
        name,
        {
          ...scaled,
          size: { ...scaled.size, ...font.size },
          lineHeight: { ...scaled.lineHeight, ...font.lineHeight },
        },
      ];
    }),
  );
  const base = createV6Config({ themes: converted });
  // With a theme class on the document the provider leaves it out of its own markup, so HTML from a
  // server or a static export has no colors until JavaScript runs. An absent setting, unlike `false`,
  // makes the provider render the class itself.
  const { addThemeClassName: _documentClass, ...ownSettings } = base.settings;
  return {
    ...base,
    settings: ownSettings,
    fonts: { ...systemFonts, ...productFonts },
  } as unknown as UiConfig<ProductThemes, ProductFonts>;
}
