import { useEffect, useState } from "react";
import { Keyboard } from "react-native";

/** Height of the software keyboard, which covers the dialog instead of resizing it. */
export function useKeyboardInset(): number {
  const [inset, setInset] = useState(() => Keyboard.metrics()?.height ?? 0);
  useEffect(() => {
    const shown = Keyboard.addListener("keyboardDidShow", (event) => {
      setInset(event.endCoordinates.height);
    });
    const hidden = Keyboard.addListener("keyboardDidHide", () => {
      setInset(0);
    });
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);
  return inset;
}
