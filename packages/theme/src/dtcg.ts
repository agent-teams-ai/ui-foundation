import { createTheme, type Theme } from "./theme.js";

type Fields = Readonly<Record<string, unknown>>;
/** Group properties that do not change a color. `$extends`, `$ref` and `$root` need a resolver. */
const groupProperties = new Set(["$type", "$description", "$extensions", "$deprecated"]);

function isFields(value: unknown): value is Fields {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Whether the value is a token or a group with a token at any depth. */
function containsToken(value: unknown): boolean {
  return (
    isFields(value) && (Object.hasOwn(value, "$value") || Object.values(value).some(containsToken))
  );
}

function ownType(value: Fields): unknown {
  return Object.hasOwn(value, "$type") ? value["$type"] : undefined;
}

function toHex(value: unknown, role: string): string {
  if (!isFields(value) || Object.hasOwn(value, "$ref")) {
    throw new TypeError(`Unresolved or unsupported color: ${role}`);
  }
  const { colorSpace, components, alpha } = value;
  if (colorSpace !== "srgb") {
    throw new TypeError(`Color is not sRGB: ${role}`);
  }
  if (alpha !== undefined && alpha !== 1) {
    throw new TypeError(`Color is not opaque: ${role}`);
  }
  if (
    !Array.isArray(components) ||
    components.length !== 3 ||
    // The copy turns holes, which `every` skips, into `undefined`.
    ![...(components as unknown[])].every((n) => typeof n === "number" && n >= 0 && n <= 1)
  ) {
    throw new TypeError(`Color needs three components from 0 to 1: ${role}`);
  }
  const channels = (components as number[]).map((n) =>
    Math.round(n * 255)
      .toString(16)
      .padStart(2, "0"),
  );
  return `#${channels.join("")}`;
}

/**
 * Converts a flat group of resolved DTCG color tokens, one per role, to a `Theme`.
 * Accepts opaque sRGB only and throws a `TypeError` on anything else, including aliases,
 * references, nested tokens and tokens that are not roles. Metadata added by a token tool is ignored.
 */
export function themeFromDtcg(tokens: unknown): Theme {
  if (!isFields(tokens)) {
    throw new TypeError("Tokens must be a group of color tokens");
  }
  // Without a prototype, a token named `__proto__` is an unknown role like any other.
  const colors = Object.create(null) as Record<string, string>;
  for (const [name, token] of Object.entries(tokens)) {
    if (groupProperties.has(name)) {
      continue;
    }
    if (name.startsWith("$")) {
      throw new TypeError(`Unresolved group property: ${name}`);
    }
    if (!isFields(token) || !Object.hasOwn(token, "$value")) {
      throw new TypeError(`Not a color token: ${name}`);
    }
    if (Object.hasOwn(token, "$ref")) {
      throw new TypeError(`Unresolved reference: ${name}`);
    }
    // Style Dictionary keeps the source token under `original`.
    if (
      Object.entries(token).some(
        ([key, value]) => !key.startsWith("$") && key !== "original" && containsToken(value),
      )
    ) {
      throw new TypeError(`Nested token: ${name}`);
    }
    if ((ownType(token) ?? ownType(tokens)) !== "color") {
      throw new TypeError(`Token type is not color: ${name}`);
    }
    colors[name] = toHex(token["$value"], name);
  }
  return createTheme(colors as Theme);
}
