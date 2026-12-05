import { mountComboboxFixture } from "@ui-foundation-research/combobox-web-fixture";
import type { Choice, ComboboxFixture } from "@ui-foundation-research/combobox-web-fixture";

// An independently wired admin-like view owns request cancellation and display history.
const root = document.getElementById("department-picker");
const history = document.getElementById("selection");
const load = document.getElementById("load");
const remove = document.getElementById("remove");
const mount = document.getElementById("mount");
const recovery = document.getElementById("recovery");
const loadStatus = document.getElementById("load-status");
if (!root || !history || !load || !remove || !mount || !recovery || !loadStatus) {
  throw new Error("Administration fixture markup is incomplete.");
}
let picker: ComboboxFixture | undefined;
let pending: AbortController | undefined;
let selected = 0;
const attach = (): void => {
  if (picker) return;
  picker = mountComboboxFixture(root, {
    id: "administration-department",
    label: "Department",
    direction: "rtl",
    choices: [
      { id: "finance", label: "Finance" },
      { id: "operations", label: "Operations" },
      { id: "support", label: "Support" },
    ],
    onSelect(choice) {
      selected += 1;
      history.textContent = `Department: ${choice.id}`;
      history.dataset.events = String(selected);
    },
  });
};
attach();
load.addEventListener("click", () => {
  pending?.abort();
  const request = new AbortController();
  pending = request;
  const owner = picker;
  loadStatus.textContent = "Loading departments";
  void (async () => {
    try {
      const response = await fetch("./choices.json", { signal: request.signal });
      if (!response.ok) throw new Error("Department fixture request failed.");
      const choices: Choice[] = await response.json();
      if (request.signal.aborted || picker !== owner || owner === undefined) return;
      owner.setChoices(choices);
      loadStatus.textContent = `${String(choices.length)} departments loaded`;
    } catch (error) {
      if (request.signal.aborted) return;
      loadStatus.textContent = error instanceof Error ? error.message : "Department request failed";
    }
  })();
});
remove.addEventListener("click", () => {
  pending?.abort();
  pending = undefined;
  picker?.destroy();
  picker = undefined;
  loadStatus.textContent = "Picker removed";
  recovery.focus();
});
mount.addEventListener("click", attach);
recovery.addEventListener("click", () => {
  history.textContent = "Administration remains usable";
});
