import { useRef, type ReactElement, type Ref } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  View,
  type HostInstance,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { Dialog as Primitive, ScrollView, YStack } from "tamagui";
import { roleToken } from "../../theme/roleToken.js";
import { semibold } from "../../theme/semibold.js";
import type { DialogProps } from "./dialogProps.js";
import { useFocusReturn } from "./useFocusReturn.native.js";
import { useScreenReaderEntry } from "./useScreenReaderEntry.native.js";

export function Dialog(props: DialogProps): ReactElement {
  const trigger = useRef<unknown>(null);
  const panel = useRef<HostInstance | null>(null);
  const requestClose = () => {
    props.onOpenChange(false);
  };
  const restoreFocus = useFocusReturn(props.open, props.trigger ? trigger : undefined);
  const entry = useScreenReaderEntry(props.open, panel);
  return (
    <Primitive modal open={props.open} onOpenChange={props.onOpenChange}>
      {props.trigger ? (
        <Primitive.Trigger asChild ref={trigger as Ref<never>}>
          {props.trigger}
        </Primitive.Trigger>
      ) : null}
      {/* A native window excludes the application behind it from reader traversal and handles Back. */}
      <Modal
        visible={props.open}
        transparent
        animationType="none"
        presentationStyle="overFullScreen"
        // iOS intersects these with the app mask. Portrait alone excludes landscape-only hosts.
        supportedOrientations={["portrait", "portrait-upside-down", "landscape"]}
        onRequestClose={requestClose}
        onShow={entry.onShow}
        onDismiss={restoreFocus}
      >
        <SafeAreaProvider>
          <SafeAreaView style={{ flex: 1 }}>
            <KeyboardAvoidingView
              style={{ flex: 1 }}
              behavior={Platform.OS === "ios" ? "padding" : "height"}
            >
              <View
                style={{ flex: 1, justifyContent: "center", alignItems: "center", padding: 16 }}
              >
                <Pressable
                  accessible={false}
                  importantForAccessibility="no"
                  onPress={requestClose}
                  style={{ position: "absolute", inset: 0, backgroundColor: "rgba(0, 0, 0, 0.5)" }}
                />
                <YStack
                  ref={panel}
                  accessibilityViewIsModal
                  onAccessibilityEscape={requestClose}
                  width="100%"
                  maxWidth={560}
                  maxHeight="100%"
                  padding={16}
                  borderWidth={1}
                  borderRadius="md"
                  backgroundColor={roleToken("panel")}
                  borderColor={roleToken("border")}
                >
                  <ScrollView flexGrow={0} flexShrink={1} keyboardShouldPersistTaps="handled">
                    <YStack gap={12} padding={4}>
                      <Primitive.Title
                        ref={entry.title}
                        {...semibold("heading")}
                        fontSize={20}
                        lineHeight="28px"
                        color={roleToken("text")}
                      >
                        {props.title}
                      </Primitive.Title>
                      <Primitive.Description
                        fontFamily="body"
                        fontSize={16}
                        lineHeight="24px"
                        color={roleToken("muted")}
                      >
                        {props.description}
                      </Primitive.Description>
                      {props.children}
                      {props.actions}
                    </YStack>
                  </ScrollView>
                </YStack>
              </View>
            </KeyboardAvoidingView>
          </SafeAreaView>
        </SafeAreaProvider>
      </Modal>
    </Primitive>
  );
}
