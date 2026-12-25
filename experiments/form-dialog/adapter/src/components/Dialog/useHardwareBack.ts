import { useEffect, useRef } from "react";
import { BackHandler } from "react-native";
import { isWeb } from "tamagui";

/**
 * The portal is not a native window, so Android Back would leave the screen underneath.
 * While open, Back becomes a close request; the host still decides whether to accept it.
 */
export function useHardwareBack(open: boolean, onRequestClose: () => void): void {
  const request = useRef(onRequestClose);
  request.current = onRequestClose;
  useEffect(() => {
    if (isWeb || !open) return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => { request.current(); return true; });
    return () => subscription.remove();
  }, [open]);
}
