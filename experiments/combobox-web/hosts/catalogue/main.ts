import { mountComboboxFixture } from "@ui-foundation-research/combobox-web-fixture";
import type { ComboboxFixture } from "@ui-foundation-research/combobox-web-fixture";

// A generic produce catalogue: no Agent Teams models, SDK, framework or Host helper.
const productRoot = document.querySelector<HTMLElement>("#product-picker");
const drinkRoot = document.querySelector<HTMLElement>("#drink-picker");
const output = document.querySelector<HTMLOutputElement>("#selection");
const removeButton = document.querySelector<HTMLButtonElement>("#remove");
const mountButton = document.querySelector<HTMLButtonElement>("#mount");
const recovery = document.querySelector<HTMLButtonElement>("#recovery");
const form = document.querySelector<HTMLFormElement>("form");
if (!productRoot || !drinkRoot || !output || !removeButton || !mountButton || !recovery || !form) {
  throw new Error("Catalogue fixture markup is incomplete.");
}
let picker: ComboboxFixture | undefined;
let events = 0;
const mount = (): void => {
  if (picker) return;
  picker = mountComboboxFixture(productRoot, {
    id: "catalogue-product",
    label: "Produce",
    choices: [
      { id: "apple", label: "Apple" },
      { id: "kiwi", label: "Kiwi" },
      { id: "pear", label: "Pear" },
      { id: "unavailable", label: "Unavailable", disabled: true },
    ],
    onSelect(choice) {
      events += 1;
      output.value = `Produce: ${choice.id}`;
      output.dataset.events = String(events);
    },
  });
};
mount();
mountComboboxFixture(drinkRoot, {
  id: "catalogue-drink",
  label: "Drink",
  choices: [
    { id: "water", label: "Water" },
    { id: "tea", label: "Tea" },
  ],
  onSelect(choice) {
    const drinkOutput = document.querySelector<HTMLOutputElement>("#drink-selection");
    if (drinkOutput) drinkOutput.value = `Drink: ${choice.id}`;
  },
});
removeButton.addEventListener("click", () => {
  picker?.destroy();
  picker = undefined;
  recovery.focus();
});
mountButton.addEventListener("click", mount);
recovery.addEventListener("click", () => {
  output.value = "Catalogue remains usable";
});
form.addEventListener("submit", (event) => {
  event.preventDefault();
  output.dataset.submitted = "true";
});
