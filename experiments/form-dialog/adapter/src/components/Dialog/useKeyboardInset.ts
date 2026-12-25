import { useEffect, useState } from "react";
import { Keyboard } from "react-native";
import { isWeb } from "tamagui";

/** Height of the native software keyboard. It overlays a modal portal instead of resizing it. */
export function useKeyboardInset(): number {
  const [inset, setInset] = useState(() => (isWeb ? 0 : Keyboard.metrics()?.height ?? 0));
  useEffect(() => {
    if (isWeb) return;
    const shown = Keyboard.addListener("keyboardDidShow", event => setInset(event.endCoordinates.height));
    const hidden = Keyboard.addListener("keyboardDidHide", () => setInset(0));
    return () => { shown.remove(); hidden.remove(); };
  }, []);
  return inset;
}
