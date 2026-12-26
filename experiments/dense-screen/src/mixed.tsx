// The way out in the plan: the parts that repeat in lists are on DOM, everything else stays on Tamagui.
import { kit as dom, themes } from "./dom";
import type { Kit } from "./kit";
import { kit as tamagui } from "./tamagui";

export const kit: Kit = {
  ...tamagui,
  Root: ({ theme, children }) => (
    <tamagui.Root theme={theme}>
      <div className="rows" style={themes[theme]}>{children}</div>
    </tamagui.Root>
  ),
  Row: dom.Row,
  TreeRow: dom.TreeRow,
  Cell: dom.Cell,
  Tag: dom.Tag,
  Badge: dom.Badge,
  Meter: dom.Meter,
  Button: (props) => (props.icon ? <dom.Button {...props} /> : <tamagui.Button {...props} />),
};
