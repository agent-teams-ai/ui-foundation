// The data of the screen. The same seed gives the same rows and updates to both variants.
export const states = ["running", "queued", "blocked", "failed", "done"] as const;
export type State = (typeof states)[number];

export interface Item {
  readonly id: number;
  readonly title: string;
  readonly owner: string;
  readonly state: State;
  readonly tags: readonly [string, string];
  readonly progress: number;
  readonly updated: number;
}

export const ROWS = 5000;
export const GROUPS = 60;
export const GROUP_SIZE = 20;

const verbs = ["Review", "Implement", "Refactor", "Document", "Release", "Investigate", "Migrate", "Verify"];
const nouns = ["session storage", "review queue", "agent runtime", "sign-in form", "message router", "release notes"];
const owners = ["Ada", "Grace", "Linus", "Margaret", "Dennis", "Barbara", "Ken"];
const tags = ["web", "desktop", "mobile", "infra", "docs", "tests"];

export function random(seed: number): () => number {
  let state = seed;
  return () => (state = (state * 48271) % 2147483647) / 2147483647;
}

export function createItems(): Item[] {
  const next = random(7);
  const pick = <T,>(list: readonly T[]) => list[Math.floor(next() * list.length)]!;
  return Array.from({ length: ROWS }, (_, id) => ({
    id,
    title: `${pick(verbs)} the ${pick(nouns)} of project ${Math.floor(next() * 400)}`,
    owner: pick(owners),
    state: pick(states),
    tags: [pick(tags), pick(tags)],
    progress: Math.floor(next() * 100),
    updated: 0,
  }));
}

/** One update message: 40 rows anywhere and 10 of the visible ones. */
export function updateItems(items: readonly Item[], visible: readonly number[], tick: number): Item[] {
  const next = random(tick + 1);
  const copy = [...items];
  for (let index = 0; index < 50; index++) {
    const id = index < 10 && visible.length > 0 ? visible[Math.floor(next() * visible.length)]! : Math.floor(next() * ROWS);
    const item = copy[id]!;
    copy[id] = { ...item, progress: (item.progress + 1) % 101, updated: tick };
  }
  return copy;
}

export function filterItems(items: readonly Item[], query: string, hidden: ReadonlySet<State>): Item[] {
  const text = query.trim().toLowerCase();
  return items.filter(
    (item) => !hidden.has(item.state) && (text === "" || item.title.toLowerCase().includes(text) || item.owner.toLowerCase().includes(text)),
  );
}

export const source = Array.from(
  { length: 2000 },
  (_, line) => `export const value${line} = compute(${line}, { retry: ${line % 5}, label: "step ${line}" }); // note ${line}`,
).join("\n");
