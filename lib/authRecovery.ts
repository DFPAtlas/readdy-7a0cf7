export const RECOVERY_LINK_ERROR =
  "This password reset link is invalid or has expired. Please request a new one.";

export const RECOVERY_EXCHANGE_ERROR =
  "We could not confirm that this link came from a password reset request. Please request a new reset link.";

export const RECOVERY_SESSION_ERROR =
  "Your password reset authorization is no longer valid. Please request a new reset link.";

export const PASSWORD_RECOVERY_REDIRECT_TYPE = "PASSWORD_RECOVERY";

export const RECOVERY_GRANT_TTL_MS = 10 * 60 * 1000;

const MAX_LINK_SECRET_LENGTH = 2048;
const LINK_SECRET_PATTERN = /^[A-Za-z0-9._~+/=-]+$/;

export type RecoveryLink =
  | { kind: "pkce"; code: string }
  | { kind: "implicit"; accessToken: string; refreshToken: string }
  | { kind: "none" }
  | { kind: "error" };

export type RecoveryGrant = {
  userId: string;
  accessToken: string;
  createdAt: number;
};

type SessionLike =
  | {
      access_token?: string | null;
      user?: { id?: string | null } | null;
    }
  | null
  | undefined;

function readParams(value: string, prefix: string): URLSearchParams {
  const raw = value ?? "";
  return new URLSearchParams(raw.startsWith(prefix) ? raw.slice(1) : raw);
}

function readSecret(params: URLSearchParams, key: string): string | null {
  const raw = params.get(key);
  if (raw === null) return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_LINK_SECRET_LENGTH) return null;
  if (!LINK_SECRET_PATTERN.test(trimmed)) return null;
  return trimmed;
}

export function parseRecoveryLink(search: string, hash: string): RecoveryLink {
  const query = readParams(search, "?");
  const fragment = readParams(hash, "#");

  const hasError =
    query.has("error") ||
    query.has("error_code") ||
    query.has("error_description") ||
    fragment.has("error") ||
    fragment.has("error_code") ||
    fragment.has("error_description");

  if (hasError) return { kind: "error" };

  const hasFragmentTokens =
    fragment.has("access_token") || fragment.has("refresh_token");

  if (hasFragmentTokens) {
    if (fragment.get("type") !== "recovery") return { kind: "error" };
    const accessToken = readSecret(fragment, "access_token");
    const refreshToken = readSecret(fragment, "refresh_token");
    if (!accessToken || !refreshToken) return { kind: "error" };
    return { kind: "implicit", accessToken, refreshToken };
  }

  if (fragment.has("type")) return { kind: "error" };

  if (query.has("code")) {
    const code = readSecret(query, "code");
    if (!code) return { kind: "error" };
    return { kind: "pkce", code };
  }

  if (query.has("type")) return { kind: "error" };

  return { kind: "none" };
}

export function isProvenRecoveryExchange(
  redirectType: string | null | undefined
): boolean {
  return redirectType === PASSWORD_RECOVERY_REDIRECT_TYPE;
}

export function grantMatchesSession(
  grant: RecoveryGrant | null,
  session: SessionLike,
  now: number = Date.now()
): boolean {
  if (!grant) return false;
  if (!session || !session.access_token) return false;
  if (now - grant.createdAt > RECOVERY_GRANT_TTL_MS) return false;
  const userId = session.user?.id;
  if (!userId || userId !== grant.userId) return false;
  return session.access_token === grant.accessToken;
}

export function fragmentCorrelatesWithSession(
  link: Extract<RecoveryLink, { kind: "implicit" }>,
  accessToken: string | null | undefined,
  userId: string | null | undefined
): boolean {
  if (!accessToken || !userId) return false;
  return accessToken === link.accessToken;
}

export function safeRecoveryPath(pathname: string): string {
  if (!pathname || !pathname.startsWith("/")) return "/auth/reset-password";
  const clean = pathname.split("?")[0].split("#")[0];
  return clean || "/auth/reset-password";
}