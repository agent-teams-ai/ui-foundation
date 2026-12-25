// The same look on plain React DOM: one class per element and colors in CSS variables.
import type { CSSProperties } from "react";
import { dark, light } from "./colors";
import "./dom.css";
import type { Kit } from "./kit";

const variables = (theme: object) => Object.fromEntries(Object.entries(theme).map(([role, color]) => [`--${role}`, color])) as CSSProperties;
export const themes = { light: variables(light), dark: variables(dark) };

export const kit: Kit = {
  Root: ({ theme, children }) => <div className="page" style={themes[theme]}>{children}</div>,
  Bar: (props) => <div className="bar" {...props} />,
  Panes: (props) => <div className="panes" {...props} />,
  Pane: ({ fill, ...props }) => <div className={fill ? "pane grow" : "pane"} {...props} />,
  Splitter: ({ testID, onPointerDown }) => <div className="splitter" data-testid={testID} onPointerDown={onPointerDown} />,
  Scroll: ({ testID, ref, ...props }) => <div className="scroll" data-testid={testID} ref={ref as never} {...props} />,
  Spacer: (props) => <div className="spacer" {...props} />,
  Row: ({ selected, onPress, ...props }) => <div className={selected ? "row selected" : "row"} onClick={onPress} {...props} />,
  TreeRow: ({ leaf, testID, onPress, ...props }) => (
    <div className={leaf ? "row leaf" : "row"} data-testid={testID} onClick={onPress} {...props} />
  ),
  Cell: ({ column, muted, children }) => <span className={`cell ${column}${muted ? " muted" : ""}`}>{children}</span>,
  Tag: ({ children }) => (
    <div className="tag">
      <span>{children}</span>
    </div>
  ),
  Badge: ({ state }) => <div className={`dot ${state}`} />,
  Meter: ({ value }) => (
    <div className="track">
      <div className="fill" style={{ width: `${value}%` }} />
    </div>
  ),
  Button: ({ label, icon, primary, pressed, testID, onPress }) => (
    <button
      type="button"
      className={`button${primary ? " primary" : ""}${icon ? " icon" : ""}`}
      aria-label={label}
      aria-pressed={pressed}
      data-testid={testID}
      onClick={onPress}
    >
      {icon ? (
        <span aria-hidden className="glyph">
          <span className={pressed ? "on" : ""}>{icon}</span>
        </span>
      ) : (
        <span>{label}</span>
      )}
    </button>
  ),
  TextField: ({ label, value, testID, onChange }) => (
    <div className="field">
      <label htmlFor={testID}>{label}</label>
      <input id={testID} data-testid={testID} value={value} onChange={(event) => onChange(event.target.value)} />
    </div>
  ),
};
