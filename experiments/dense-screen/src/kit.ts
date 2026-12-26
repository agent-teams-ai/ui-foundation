import type { ComponentType, CSSProperties, PointerEvent, ReactNode, Ref } from "react";
import type { State } from "./model";

export type ThemeName = "light" | "dark";

interface Box {
  readonly children?: ReactNode;
  /** Only for values that change while the screen is used, such as a position or the width of a pane. */
  readonly style?: CSSProperties;
}

/** The elements of the screen. Each variant implements them in its own usual way, and the screen itself is shared. */
export interface Kit {
  readonly Root: ComponentType<{ readonly theme: ThemeName; readonly children: ReactNode }>;
  readonly Bar: ComponentType<Box>;
  readonly Panes: ComponentType<Box>;
  readonly Pane: ComponentType<Box & { readonly fill?: boolean }>;
  readonly Splitter: ComponentType<{ readonly testID: string; readonly onPointerDown: (event: PointerEvent) => void }>;
  readonly Scroll: ComponentType<Box & { readonly testID: string; readonly ref: Ref<HTMLElement> }>;
  readonly Spacer: ComponentType<Box>;
  readonly Row: ComponentType<Box & { readonly selected: boolean; readonly onPress: () => void }>;
  readonly TreeRow: ComponentType<Box & { readonly leaf: boolean; readonly testID: string; readonly onPress: () => void }>;
  readonly Cell: ComponentType<{ readonly column: "sm" | "md" | "grow"; readonly muted?: boolean; readonly children: ReactNode }>;
  readonly Tag: ComponentType<{ readonly children: string }>;
  readonly Badge: ComponentType<{ readonly state: State }>;
  readonly Meter: ComponentType<{ readonly value: number }>;
  readonly Button: ComponentType<{
    readonly label: string;
    readonly icon?: string;
    readonly primary?: boolean;
    readonly pressed?: boolean;
    readonly testID?: string;
    readonly onPress: () => void;
  }>;
  readonly TextField: ComponentType<{
    readonly label: string;
    readonly value: string;
    readonly testID: string;
    readonly onChange: (value: string) => void;
  }>;
}
