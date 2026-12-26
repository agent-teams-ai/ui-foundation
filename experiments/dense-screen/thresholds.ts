// Fixed before the first measurement. The reasons are in README.md.
export const SLOWDOWN = 2; // CPU throttling under which the limits apply

/** 95th percentile in milliseconds from the input event to the painted frame. */
export const latencyLimits = {
  "type in the filter": 50,
  "type in the editor": 50,
  "drag the splitter": 50,
  "switch the theme": 100,
  "collapse or expand a tree node": 100,
  "open the screen": 200,
} as const;

/** While the table scrolls at 3000 px/s. */
export const scrollLimits = { "p95 frame, ms": 33.4, "frames over 50 ms, %": 1 } as const;

/** Main thread time spent on updates alone, 50 rows ten times per second. */
export const updateLimit = 25; // %
