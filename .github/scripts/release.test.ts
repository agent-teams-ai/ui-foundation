import assert from "node:assert/strict";
import test from "node:test";
import { decide, type RegistryState } from "./release.ts";

type Registry = NonNullable<RegistryState["registry"]>;
const item = (registry?: Partial<Registry>, version = "0.2.0"): RegistryState => ({
  name: "a",
  version,
  integrity: "checked",
  registry: registry && { integrity: undefined, deprecated: false, latest: "0.1.0", ...registry },
});
const automatic = (...packages: RegistryState[]) => decide(packages, false).action;
const manual = (...packages: RegistryState[]) => decide(packages, true).action;

test("an automatic run publishes only a version that is absent from npm", () => {
  assert.equal(automatic(item({})), "publish");
  assert.equal(automatic(item({}, "0.10.0")), "publish");
  assert.equal(
    automatic(item({ latest: "0.9.0" }, "0.10.0")),
    "publish",
    "versions are compared as numbers",
  );
  assert.equal(automatic(item({ integrity: "checked", latest: "0.2.0" })), "none");
});

test("an automatic run does not undo a rollback of latest", () => {
  assert.equal(automatic(item({ integrity: "checked", latest: "0.1.0" })), "none");
  assert.equal(automatic(item({ integrity: "checked", latest: undefined })), "none");
  assert.equal(
    automatic(item({}), item({ integrity: "checked" })),
    "none",
    "a partly released set",
  );
  assert.equal(manual(item({ integrity: "checked", latest: "0.1.0" })), "publish");
  assert.equal(
    manual(item({ integrity: "checked", latest: "0.2.0" })),
    "publish",
    "confirms the first publication",
  );
});

test("older, deprecated and changed versions are refused in every run", () => {
  for (const run of [automatic, manual]) {
    assert.equal(run(item({ latest: "0.3.0" })), "blocked");
    assert.equal(run(item({ latest: "0.10.0" }, "0.9.0")), "blocked");
    assert.equal(run(item({ integrity: "checked", latest: "0.3.0" })), "blocked");
    assert.equal(run(item({ integrity: "checked", deprecated: true })), "blocked");
    assert.equal(run(item({ integrity: "other", latest: "0.2.0" })), "blocked");
    assert.equal(
      run(item({}), item({ latest: "0.3.0" })),
      "blocked",
      "one package blocks the whole release",
    );
  }
});

test("the first version is left to the owner", () => {
  assert.equal(automatic(item()), "none");
  assert.equal(manual(item(), item()), "none", "prepares the archives for the owner");
  assert.equal(automatic(item({ integrity: "checked", latest: "0.2.0" }), item()), "none");
  assert.equal(
    manual(item({ integrity: "checked", latest: "0.2.0" }), item()),
    "blocked",
    "a part of the release is missing",
  );
});
