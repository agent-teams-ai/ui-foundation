import { isLocalUrl } from "./routes.js";

const grantable = [
  "clipboard-read",
  "clipboard-sanitized-write",
  "fullscreen",
  "notifications",
  "persistent-storage",
] as const;

/** Browser permissions a product may grant to its own page. Everything else is always refused. */
export type AppPermission = (typeof grantable)[number];

/** Electron grants every request by default, so the returned rule must cover all of them. */
export function createPermissionRule(
  permissions: readonly AppPermission[] = [],
): (permission: string, requestingUrl: string) => boolean {
  const granted = new Set<string>(permissions);
  for (const permission of granted) {
    if (!(grantable as readonly string[]).includes(permission)) {
      throw new TypeError(
        `Permission ${JSON.stringify(permission)} cannot be granted, expected one of: ${grantable.join(", ")}`,
      );
    }
  }
  return (permission, requestingUrl) => granted.has(permission) && isLocalUrl(requestingUrl);
}
