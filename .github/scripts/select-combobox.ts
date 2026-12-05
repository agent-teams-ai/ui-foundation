import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export interface Selection { readonly selected: boolean; readonly reason: string }

/** Only this private experiment is classified; unfamiliar inputs conservatively select it. */
export function classify(paths: readonly string[], complete: boolean): Selection {
  if (!complete) return { selected: true, reason: "incomplete diff or unavailable history" };
  if (paths.length === 0) return { selected: true, reason: "empty diff has no omission witness" };
  const inputs = new Set([
    ".node-version", "package.json", "pnpm-lock.yaml", "AGENTS.md", "BOOTSTRAP.md",
    "docs/architecture/vision.md", "docs/research/ui-foundation-plan.md",
    ".github/workflows/combobox-experiment.yml",
  ]);
  const unrelated = new Set(["README.md", "docs.config.yaml", ".github/workflows/docs.yml"]);
  for (const path of paths) {
    if (inputs.has(path) || path.startsWith("experiments/") || path.startsWith(".github/scripts/")) {
      return { selected: true, reason: `affected experiment, shared input or selection authority: ${path}` };
    }
    if (!unrelated.has(path) && !path.startsWith("docs/") && !path.startsWith(".docs-protocol/") && !path.startsWith(".agents/skills/docs-authoring/")) {
      return { selected: true, reason: `unmapped input: ${path}` };
    }
  }
  return { selected: false, reason: "complete diff contains only mapped documentation inputs outside the experiment's acceptance and implementation" };
}

export function requireResult(classification: string | undefined, selected: string | undefined, result: string | undefined): void {
  assert.equal(classification, "success", "Classification must succeed");
  assert.ok(selected === "true" || selected === "false", "Selection must be explicit");
  assert.equal(result, selected === "true" ? "success" : "skipped", "Selected jobs must pass; only an explicitly unaffected job may be skipped");
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  assert.equal(process.argv[2], "select", "Only the select command is supported");
  const { BASE, HEAD, TESTED, EVENT_NAME, GITHUB_OUTPUT } = process.env;
  const revisions = [BASE, HEAD, TESTED];
  let mergeBase: string | null = null;
  let paths: string[] = [];
  let complete = false;
  if ((EVENT_NAME === "pull_request" || EVENT_NAME === "push") && revisions.every((sha) => sha !== undefined && /^[0-9a-f]{40}$/.test(sha))) {
    try {
      assert.ok(BASE !== undefined && HEAD !== undefined);
      mergeBase = execFileSync("git", ["merge-base", BASE, HEAD], { encoding: "utf8" }).trim();
      // Disabling rename detection makes both deleted and added paths visible.
      const diff = execFileSync("git", ["diff", "--no-renames", "--name-only", "-z", mergeBase, HEAD], { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
      paths = diff.split("\0").filter((path) => path !== "");
      complete = true;
    } catch {
      complete = false;
    }
  }
  const decision = classify(paths, complete);
  const evidence = { event: EVENT_NAME, base: BASE, head: HEAD, tested: TESTED, mergeBase, paths, ...decision };
  process.stdout.write(`${JSON.stringify(evidence, null, 2)}\n`);
  assert.ok(GITHUB_OUTPUT, "The workflow output file is required");
  appendFileSync(GITHUB_OUTPUT, `selected=${String(decision.selected)}\n`);
}
