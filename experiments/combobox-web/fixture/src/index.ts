import * as combobox from "@zag-js/combobox";
import { normalizeProps, spreadProps, VanillaMachine } from "@zag-js/vanilla";
import type { Attrs } from "@zag-js/vanilla";

/** Experiment-only data; no product models or authority travel through the widget. */
export interface Choice {
  readonly id: string;
  readonly label: string;
  readonly disabled?: boolean;
}

export interface ComboboxFixtureOptions {
  readonly id: string;
  readonly label: string;
  readonly choices: readonly Choice[];
  readonly direction?: "ltr" | "rtl";
  readonly onSelect: (choice: Choice) => void;
}

export interface ComboboxFixture {
  /** The Host owns async acquisition and decides which completed request may update the view. */
  setChoices(choices: readonly Choice[]): void;
  destroy(): void;
}

function snapshot(choices: readonly Choice[]): Choice[] {
  const ids = new Set<string>();
  return choices.map((choice) => {
    if (choice.id.length === 0 || ids.has(choice.id)) {
      throw new Error("Combobox fixture choices require unique non-empty ids.");
    }
    ids.add(choice.id);
    return Object.freeze({ ...choice });
  });
}

/**
 * Bounded Web adapter over Zag's existing accessibility/keyboard machine.
 * This private fixture has no production SPI, SSR or native-renderer claim.
 */
export function mountComboboxFixture(
  host: HTMLElement,
  options: ComboboxFixtureOptions,
): ComboboxFixture {
  const document = host.ownerDocument;
  let choices = snapshot(options.choices);
  let query = "";
  let destroyed = false;
  const bindings = new Map<Element, () => void>();
  const root = document.createElement("div");
  root.dataset.fixture = options.id;
  const label = document.createElement("label");
  label.textContent = options.label;
  const control = document.createElement("div");
  const input = document.createElement("input");
  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.textContent = "Show choices";
  const positioner = document.createElement("div");
  positioner.dataset.fixturePortal = options.id;
  const content = document.createElement("div");
  const empty = document.createElement("p");
  empty.textContent = "No matching choices";
  const status = document.createElement("p");
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  status.dataset.fixtureStatus = options.id;
  control.append(input, trigger);
  root.append(label, control, status);
  positioner.append(content, empty);
  host.append(root);
  document.body.append(positioner);

  const visibleChoices = (): Choice[] =>
    choices.filter((choice) => choice.label.toLowerCase().includes(query.toLowerCase()));
  const collection = (): ReturnType<typeof combobox.collection<Choice>> =>
    combobox.collection<Choice>({
      items: visibleChoices(),
      itemToValue: (choice) => choice.id,
      itemToString: (choice) => choice.label,
      isItemDisabled: (choice) => choice.disabled === true,
    });

  const machine = new VanillaMachine(combobox.machine, {
    id: options.id,
    collection: collection(),
    dir: options.direction ?? "ltr",
    inputBehavior: "none",
    selectionBehavior: "replace",
    onInputValueChange: (detail) => {
      if (destroyed || detail.reason !== "input-change") return;
      query = detail.inputValue;
      machine.updateProps({ collection: collection() });
    },
    onOpenChange: (detail) => {
      if (destroyed || !detail.open || detail.reason === "input-change") return;
      query = "";
      machine.updateProps({ collection: collection() });
    },
    onValueChange: (detail) => {
      if (destroyed) return;
      const choice = choices.find((item) => item.id === detail.value[0]);
      if (choice !== undefined) options.onSelect(choice);
    },
  });

  function bind(element: Element, attributes: Attrs): void {
    // spreadProps reconciles old attributes/listeners; retain only its latest cleanup.
    bindings.set(element, spreadProps(element, attributes, options.id));
  }

  const itemNodes = new Map<string, HTMLElement>();
  function render(): void {
    if (destroyed) return;
    const api = combobox.connect(machine.service, normalizeProps);
    bind(root, api.getRootProps());
    bind(label, api.getLabelProps());
    bind(control, api.getControlProps());
    bind(input, api.getInputProps());
    bind(trigger, api.getTriggerProps());
    bind(positioner, api.getPositionerProps());
    bind(content, api.getContentProps());
    const visible = visibleChoices();
    const ids = new Set(visible.map((choice) => choice.id));
    for (const [id, node] of itemNodes) {
      if (ids.has(id)) continue;
      bindings.get(node)?.();
      bindings.delete(node);
      node.remove();
      itemNodes.delete(id);
    }
    for (const choice of visible) {
      let node = itemNodes.get(choice.id);
      if (node === undefined) {
        node = document.createElement("div");
        itemNodes.set(choice.id, node);
      }
      node.textContent = choice.label;
      bind(node, api.getItemProps({ item: choice }));
      content.append(node);
    }
    empty.hidden = !api.open || visible.length !== 0;
    status.textContent = api.open && visible.length === 0 ? "No matching choices" : "";
  }

  render();
  const unsubscribe = machine.subscribe(render);
  machine.start();

  return {
    setChoices(next) {
      if (destroyed) throw new Error("The combobox fixture has been disposed.");
      choices = snapshot(next);
      machine.updateProps({ collection: collection() });
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      unsubscribe();
      machine.stop();
      for (const cleanup of bindings.values()) cleanup();
      bindings.clear();
      itemNodes.clear();
      positioner.remove();
      root.remove();
    },
  };
}
