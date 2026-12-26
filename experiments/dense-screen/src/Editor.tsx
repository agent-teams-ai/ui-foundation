import { javascript } from "@codemirror/lang-javascript";
import { basicSetup, EditorView } from "codemirror";
import { memo, useEffect, useRef } from "react";
import { source } from "./model";

/** The embedded DOM editor, the same in both variants. The shadow root lets its styles pass the strict content policy. */
export const Editor = memo(function Editor() {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = host.current!.shadowRoot ?? host.current!.attachShadow({ mode: "open" });
    const view = new EditorView({
      doc: source,
      root,
      parent: root,
      extensions: [basicSetup, javascript(), EditorView.theme({ "&": { height: "100%", color: "#142538", background: "#fff", fontSize: "12px" } })],
    });
    return () => view.destroy();
  }, []);
  return <div ref={host} data-testid="editor" style={{ height: "100%" }} />;
});
