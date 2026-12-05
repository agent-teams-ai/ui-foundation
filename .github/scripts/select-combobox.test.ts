import assert from "node:assert/strict";
import test from "node:test";
import { classify, requireResult } from "./select-combobox.ts";

test("affected, shared, workflow and selector inputs cannot omit the experiment", () => {
  for (const path of [
    "experiments/combobox-web/fixture/src/index.ts", "experiments/combobox-web/hosts/catalogue/pnpm-lock.yaml",
    "experiments/combobox-web/tests/browser-cases.ts", ".node-version", "package.json", "pnpm-lock.yaml",
    "docs/research/ui-foundation-plan.md", ".github/workflows/combobox-experiment.yml",
    ".github/scripts/select-combobox.ts", ".github/scripts/select-combobox.test.ts",
  ]) assert.equal(classify([path], true).selected, true, path);
});

test("only a complete known unrelated diff supplies an omission witness", () => {
  assert.equal(classify(["README.md", "docs/README.md", ".docs-protocol/owners.yaml"], true).selected, false);
  assert.equal(classify(["README.md"], false).selected, true);
  assert.equal(classify([], true).selected, true);
  assert.equal(classify(["new-dependency-config.toml"], true).selected, true);
});

test("deletions and either side of a rename preserve affectedness", () => {
  assert.equal(classify(["experiments/combobox-web/fixture/src/removed.ts"], true).selected, true);
  assert.equal(classify(["experiments/combobox-web/fixture/src/old.ts", "docs/moved.md"], true).selected, true);
  assert.equal(classify(["docs/old.md", "experiments/combobox-web/fixture/src/new.ts"], true).selected, true);
});

test("the result requires classification and every selected job", () => {
  requireResult("success", "true", "success");
  requireResult("success", "false", "skipped");
  for (const result of ["failure", "cancelled", "skipped", undefined]) {
    assert.throws(() => requireResult("success", "true", result));
  }
  assert.throws(() => requireResult("failure", "false", "skipped"));
  assert.throws(() => requireResult("success", undefined, "skipped"));
  assert.throws(() => requireResult("success", "false", "failure"));
});
