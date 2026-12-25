import assert from "node:assert/strict";
import test from "node:test";
import { decide, type RegistryState } from "./release.ts";

const item = (registry: RegistryState["registry"], name = "a"): RegistryState => ({ name, version: "0.2.0", integrity: "checked", registry });

test("publishes only a new version of packages that exist on npm", () => {
  assert.equal(decide([item({ integrity: undefined, latest: "0.1.0" })]).state, "pending");
  assert.equal(decide([item({ integrity: "checked", latest: "0.1.0" })]).state, "pending", "an interrupted release is finished");
  assert.equal(decide([item({ integrity: "checked", latest: "0.2.0" })]).state, "published");
  assert.equal(decide([item(undefined)]).state, "bootstrap");
});

test("one blocked package blocks the whole release", () => {
  const ready = item({ integrity: undefined, latest: "0.1.0" });
  assert.equal(decide([ready, item(undefined, "b")]).state, "bootstrap");
  assert.equal(decide([ready, item({ integrity: "other", latest: "0.2.0" }, "b")]).state, "changed");
  assert.equal(decide([item(undefined), item({ integrity: "other", latest: "0.2.0" }, "b")]).state, "changed");
});
