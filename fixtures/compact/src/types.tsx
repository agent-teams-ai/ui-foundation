// Compiled, never run: each marked line must be a type error in the product.
import { Text, Theme } from "tamagui";

export const typed = (
  <Theme name="compactLight">
    <Text color="success" fontFamily="code" />
    <Text color="onAccent" />
  </Theme>
);
// @ts-expect-error The product has no such theme.
export const wrongTheme = <Theme name="compactBlue" />;
