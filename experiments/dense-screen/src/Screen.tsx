import { useVirtualizer } from "@tanstack/react-virtual";
import { memo, useCallback, useEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { Editor } from "./Editor";
import type { Kit, ThemeName } from "./kit";
import { createItems, filterItems, GROUP_SIZE, GROUPS, states, updateItems, type Item, type State } from "./model";

const ROW_HEIGHT = 36; // the smallest shared button is 32
const TREE_ROW_HEIGHT = 28;
const UPDATE_INTERVAL = 100;

interface RowProps {
  readonly kit: Kit;
  readonly item: Item;
  readonly top: number;
  readonly selected: boolean;
  readonly pinned: boolean;
  readonly onSelect: (id: number) => void;
  readonly onPin: (id: number) => void;
}

const TableRow = memo(function TableRow({ kit, item, top, selected, pinned, onSelect, onPin }: RowProps) {
  return (
    <kit.Row selected={selected} onPress={() => onSelect(item.id)} style={{ height: ROW_HEIGHT, transform: `translateY(${top}px)` }}>
      <kit.Badge state={item.state} />
      <kit.Cell column="sm" muted>{`#${item.id}`}</kit.Cell>
      <kit.Cell column="grow">{item.title}</kit.Cell>
      <kit.Cell column="md">{item.owner}</kit.Cell>
      <kit.Tag>{item.tags[0]}</kit.Tag>
      <kit.Tag>{item.tags[1]}</kit.Tag>
      <kit.Meter value={item.progress} />
      <kit.Cell column="sm" muted>{`${item.progress}%`}</kit.Cell>
      <kit.Cell column="sm" muted>{`t${item.updated}`}</kit.Cell>
      <kit.Button label={`Pin ${item.id}`} icon="★" pressed={pinned} onPress={() => onPin(item.id)} />
      <kit.Button label={`Open ${item.id}`} icon="›" onPress={() => onSelect(item.id)} />
    </kit.Row>
  );
});

interface TreeNode {
  readonly key: string;
  readonly group: number;
  readonly leaf: boolean;
  readonly collapsed: boolean;
}

const TreeLine = memo(function TreeLine({ kit, node, top, onToggle }: { kit: Kit; node: TreeNode; top: number; onToggle: (group: number) => void }) {
  return (
    <kit.TreeRow
      leaf={node.leaf}
      testID={node.key}
      onPress={() => onToggle(node.group)}
      style={{ height: TREE_ROW_HEIGHT, transform: `translateY(${top}px)` }}
    >
      <kit.Cell column="sm" muted>{node.leaf ? "–" : node.collapsed ? "▸" : "▾"}</kit.Cell>
      <kit.Cell column="grow">{node.leaf ? `Task ${node.key}` : `Team ${node.group}`}</kit.Cell>
      <kit.Tag>{node.leaf ? "task" : "team"}</kit.Tag>
    </kit.TreeRow>
  );
});

function List({ kit, testID, count, size, getKey, onVisible, children }: {
  readonly kit: Kit;
  readonly testID: string;
  readonly count: number;
  readonly size: number;
  readonly getKey: (index: number) => string | number;
  readonly onVisible?: (indexes: number[]) => void;
  readonly children: (index: number, top: number) => ReactNode;
}) {
  const scroller = useRef<HTMLElement>(null);
  const virtualizer = useVirtualizer({
    count,
    getScrollElement: () => scroller.current,
    estimateSize: () => size,
    getItemKey: getKey,
    overscan: 6,
  });
  const items = virtualizer.getVirtualItems();
  useEffect(() => onVisible?.(items.map(({ index }) => index)));
  return (
    <kit.Scroll ref={scroller} testID={testID}>
      <kit.Spacer style={{ height: virtualizer.getTotalSize() }}>{items.map(({ index, start }) => children(index, start))}</kit.Spacer>
    </kit.Scroll>
  );
}

const Tree = memo(function Tree({ kit }: { readonly kit: Kit }) {
  const [collapsed, setCollapsed] = useState<ReadonlySet<number>>(new Set());
  const toggle = useCallback((group: number) => setCollapsed((previous) => previous.symmetricDifference(new Set([group]))), []);
  const nodes = useMemo(() => {
    const list: TreeNode[] = [];
    for (let group = 0; group < GROUPS; group++) {
      const closed = collapsed.has(group);
      list.push({ key: `group-${group}`, group, leaf: false, collapsed: closed });
      if (closed) continue;
      for (let task = 0; task < GROUP_SIZE; task++) list.push({ key: `${group}-${task}`, group, leaf: true, collapsed: false });
    }
    return list;
  }, [collapsed]);
  return (
    <List kit={kit} testID="tree" count={nodes.length} size={TREE_ROW_HEIGHT} getKey={(index) => nodes[index]!.key}>
      {(index, top) => <TreeLine key={nodes[index]!.key} kit={kit} node={nodes[index]!} top={top} onToggle={toggle} />}
    </List>
  );
});

const Toolbar = memo(function Toolbar({ kit, query, hidden, onQuery, onHidden, onTheme }: {
  readonly kit: Kit;
  readonly query: string;
  readonly hidden: ReadonlySet<State>;
  readonly onQuery: (query: string) => void;
  readonly onHidden: (state: State) => void;
  readonly onTheme: () => void;
}) {
  return (
    <kit.Bar>
      <kit.TextField label="Filter" testID="filter" value={query} onChange={onQuery} />
      {states.map((state) => (
        <kit.Button key={state} label={state} pressed={!hidden.has(state)} onPress={() => onHidden(state)} />
      ))}
      <kit.Button label="Switch theme" primary testID="theme" onPress={onTheme} />
    </kit.Bar>
  );
});

const toggled = <T,>(set: ReadonlySet<T>, value: T): ReadonlySet<T> => set.symmetricDifference(new Set([value]));

export function Screen({ kit }: { readonly kit: Kit }) {
  const [theme, setTheme] = useState<ThemeName>("light");
  const [items, setItems] = useState(createItems);
  const [query, setQuery] = useState("");
  const [hidden, setHidden] = useState<ReadonlySet<State>>(new Set());
  const [selected, setSelected] = useState(0);
  const [pinned, setPinned] = useState<ReadonlySet<number>>(new Set());
  const [editorWidth, setEditorWidth] = useState(440);
  const visible = useRef<number[]>([]);
  const shown = useMemo(() => filterItems(items, query, hidden), [items, query, hidden]);

  useEffect(() => {
    let tick = 0;
    const timer = setInterval(() => {
      const count = ++tick;
      setItems((previous) => updateItems(previous, visible.current, count));
    }, UPDATE_INTERVAL);
    return () => clearInterval(timer);
  }, []);

  const pin = useCallback((id: number) => setPinned((previous) => toggled(previous, id)), []);
  const hide = useCallback((state: State) => setHidden((previous) => toggled(previous, state)), []);
  const switchTheme = useCallback(() => setTheme((previous) => (previous === "light" ? "dark" : "light")), []);
  function resize(event: PointerEvent) {
    const start = event.clientX;
    const drag = new AbortController();
    addEventListener("pointermove", (move) => setEditorWidth(editorWidth + start - move.clientX), drag);
    addEventListener("pointerup", () => drag.abort(), drag);
  }

  return (
    <kit.Root theme={theme}>
      <Toolbar kit={kit} query={query} hidden={hidden} onQuery={setQuery} onHidden={hide} onTheme={switchTheme} />
      <kit.Panes>
        <kit.Pane style={{ width: 240 }}>
          <Tree kit={kit} />
        </kit.Pane>
        <kit.Pane fill>
          <List
            kit={kit}
            testID="table"
            count={shown.length}
            size={ROW_HEIGHT}
            getKey={(index) => shown[index]!.id}
            onVisible={(indexes) => (visible.current = indexes.flatMap((index) => shown[index]?.id ?? []))}
          >
            {(index, top) => {
              const item = shown[index]!;
              return (
                <TableRow
                  key={item.id}
                  kit={kit}
                  item={item}
                  top={top}
                  selected={selected === item.id}
                  pinned={pinned.has(item.id)}
                  onSelect={setSelected}
                  onPin={pin}
                />
              );
            }}
          </List>
        </kit.Pane>
        <kit.Splitter testID="splitter" onPointerDown={resize} />
        <kit.Pane style={{ width: editorWidth }}>
          <Editor />
        </kit.Pane>
      </kit.Panes>
    </kit.Root>
  );
}
