// Auth configuration from environment (see apps/api/.env.example).
//
// Ways in, independent of each other (all can be on at once in dev):
//  - Microsoft 365, through AppHub (2026-11-17): HUB_URL + HUB_APP set ->
//    "Sign in with Microsoft 365" (GET /api/auth/login) sends the browser to
//    {HUB_URL}/launch/{HUB_APP}. AppHub signs the person in with Microsoft (and
//    decides which Microsoft tenants may), then opens MBc360 through the signed
//    hub handshake (hub/hub.controller.ts). MBc360 has no Microsoft sign-in of
//    its own any more and creates no account on the way in: an administrator
//    adds the person in Users & Roles first.
//  - Microsoft 365 signed in by this server (fallback): AUTH_TENANT_ID + AUTH_CLIENT_ID + AUTH_CLIENT_SECRET set ->
//    GET /api/auth/microsoft (see oidcEnabled below).
// There is no dev login and no password: a person gets in through one of the two above, and has to exist in Users &
// Roles (or PINNED_ADMINS) already.
//
// No sign-in is ever granted a role automatically: the default
// administrator(s) come from PINNED_ADMINS (auth/pinned-admins.ts).
//
// AUTH_TENANT_ID / AUTH_CLIENT_ID / AUTH_CLIENT_SECRET are no longer read here;
// only the mailer still uses them (mailer/mailer-config.ts).

export interface AuthConfig {
  /**
   * Fallback: Microsoft 365 sign-in done by THIS server (authorization code + PKCE, `GET /api/auth/microsoft`), for when
   * AppHub is not used (local development) or is down. On when AUTH_TENANT_ID + AUTH_CLIENT_ID + AUTH_CLIENT_SECRET are
   * set. The redirect URI must match the Entra WEB registration exactly. Looks the person up, never creates an account.
   */
  oidcEnabled: boolean;
  tenantId?: string;
  clientId?: string;
  clientSecret?: string;
  redirectUri: string;
  appBaseUrl: string;
  sessionSecret: string;
  sessionTtlSeconds: number;
  /**
   * AppHub address + this app's slug there. Both set: "Sign in with Microsoft 365" goes to {hubUrl}/launch/{hubApp},
   * and Sign out goes to {hubUrl}/logout?app= (every app, AppHub and Microsoft sign out).
   */
  hubUrl?: string;
  hubApp?: string;
}

export function loadAuthConfig(): AuthConfig {
  const isProduction = process.env.NODE_ENV === 'production';

  const sessionSecret = process.env.SESSION_SECRET;
  if (!sessionSecret && isProduction) {
    throw new Error('SESSION_SECRET must be set in production');
  }

  const tenantId = process.env.AUTH_TENANT_ID?.trim() || undefined;
  const clientId = process.env.AUTH_CLIENT_ID?.trim() || undefined;
  const clientSecret = process.env.AUTH_CLIENT_SECRET?.trim() || undefined;
  const appBaseUrl = process.env.APP_BASE_URL ?? 'http://localhost:5173';

  return {
    oidcEnabled: Boolean(tenantId && clientId && clientSecret),
    tenantId,
    clientId,
    clientSecret,
    // In dev the callback goes through the Vite proxy, so the session cookie is set on the origin the SPA runs on.
    redirectUri: process.env.AUTH_REDIRECT_URI ?? `${appBaseUrl}/api/auth/callback`,
    appBaseUrl,
    sessionSecret: sessionSecret ?? 'dev-only-insecure-session-secret',
    sessionTtlSeconds: Number(process.env.SESSION_TTL_SECONDS ?? 8 * 60 * 60),
    hubUrl: process.env.HUB_URL?.trim().replace(/\/$/, '') || undefined,
    hubApp: process.env.HUB_APP?.trim() || undefined,
  };
}

/** Options of the session cookie — shared by the Microsoft sign-in (auth.controller.ts) and AppHub sign-in (hub.controller.ts). */
export function sessionCookieOptions(maxAgeMs: number) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: maxAgeMs,
  };
}

export const SESSION_COOKIE = 'mbc360_session';
// Short-lived cookie carrying the PKCE verifier + state between /auth/microsoft and /auth/callback (signed JWT, 10 minutes).
export const OIDC_TRANSIENT_COOKIE = 'mbc360_oidc';
