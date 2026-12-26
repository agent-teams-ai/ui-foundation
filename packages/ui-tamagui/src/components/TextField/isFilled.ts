/** An empty text counts as no text. */
export function isFilled(text: string | undefined): text is string {
  return typeof text === "string" && text !== "";
}
