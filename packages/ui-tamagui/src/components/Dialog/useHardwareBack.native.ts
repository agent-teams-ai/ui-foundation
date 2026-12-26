import { useEffect, useEffectEvent } from "react";
import { BackHandler } from "react-native";

/**
 * The dialog is not a native window, so Android Back would leave the screen underneath.
 * While open, Back becomes a close request.
 */
export function useHardwareBack(open: boolean, onRequestClose: () => void): void {
  const request = useEffectEvent(onRequestClose);
  useEffect(() => {
    if (!open) {
      return;
    }
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      request();
      return true;
    });
    return () => {
      subscription.remove();
    };
  }, [open]);
}
