import {
  BadRequestException,
    Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as oidc from 'openid-client';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { AuthConfig, loadAuthConfig } from './auth-config';
import type { SessionUser } from './session-user';

// Why an account was not let in; travels to the sign-in screen as
// `?auth_error=<value>` (from AppHub sign-in, hub/hub.controller.ts).
export type LoginRefusal = 'no_role' | 'inactive';

// Why the Microsoft fallback did not let somebody in: a LoginRefusal, another company's tenant, or an email MBc360 does not know.
export type OidcRefusal = LoginRefusal | 'tenant' | 'no_account';

interface OidcTransient {
  cv: string; // PKCE code verifier
  st: string; // state
}

// "Sign in with Microsoft 365" goes through AppHub since 2026-11-17
// (auth.controller.ts login): MBc360 has no Microsoft sign-in of its own, so
// nothing here talks to Microsoft and no account is created on the way in —
// an administrator adds the person in Users & Roles (or PINNED_ADMINS) first.
@Injectable()
export class AuthService {
  readonly config: AuthConfig = loadAuthConfig();
  private readonly logger = new Logger(AuthService.name);
  private oidcConfig?: Promise<oidc.Configuration>;

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly audit: AuditService,
  ) {
    if (this.config.hubUrl && this.config.hubApp) {
      this.logger.log(`Sign in with Microsoft 365 goes through AppHub (${this.config.hubUrl}/launch/${this.config.hubApp})`);
    }
    if (this.config.oidcEnabled) {
      this.logger.log(`Microsoft 365 sign-in by this server enabled (fallback, GET /api/auth/microsoft; redirect ${this.config.redirectUri})`);
    }
  }

  private getOidcConfig(): Promise<oidc.Configuration> {
    if (!this.config.oidcEnabled) throw new NotFoundException();
    this.oidcConfig ??= oidc.discovery(
      new URL(`https://login.microsoftonline.com/${this.config.tenantId}/v2.0`),
      this.config.clientId!,
      this.config.clientSecret!,
    );
    // A failed discovery must not be remembered, or one network blip would break every sign-in after it.
    this.oidcConfig.catch(() => {
      this.oidcConfig = undefined;
    });
    return this.oidcConfig;
  }

  // Step 1 of the Microsoft fallback: the Entra URL, and the signed transient (PKCE verifier + state) the callback needs.
  async startOidcLogin(selectAccount = false): Promise<{ authorizationUrl: string; transientJwt: string }> {
    const configuration = await this.getOidcConfig();
    const codeVerifier = oidc.randomPKCECodeVerifier();
    const state = oidc.randomState();
    const authorizationUrl = oidc.buildAuthorizationUrl(configuration, {
      redirect_uri: this.config.redirectUri,
      scope: 'openid profile email',
      code_challenge: await oidc.calculatePKCECodeChallenge(codeVerifier),
      code_challenge_method: 'S256',
      state,
      // Only for "sign in with a different account": Microsoft shows its picker instead of reusing the refused one.
      ...(selectAccount ? { prompt: 'select_account' } : {}),
    }).href;
    const transientJwt = await this.jwt.signAsync({ cv: codeVerifier, st: state } satisfies OidcTransient, { expiresIn: '10m' });
    return { authorizationUrl, transientJwt };
  }

  // Step 2: trade the code, then let the person in only if MBc360 already knows them (same rule as AppHub sign-in:
  // an active account holding a role). Only the email is taken from the token; no account is created.
  async finishOidcLogin(currentUrl: URL, transientJwt: string | undefined): Promise<{ session: string } | { refused: OidcRefusal; email?: string }> {
    if (!transientJwt) throw new BadRequestException('Missing login transient — restart sign-in');
    let transient: OidcTransient;
    try {
      transient = await this.jwt.verifyAsync<OidcTransient>(transientJwt);
    } catch {
      throw new BadRequestException('Login attempt expired — restart sign-in');
    }
    const configuration = await this.getOidcConfig();
    const tokens = await oidc.authorizationCodeGrant(configuration, currentUrl, { pkceCodeVerifier: transient.cv, expectedState: transient.st });
    const claims = tokens.claims();
    const email = String(claims?.['email'] ?? claims?.['preferred_username'] ?? '').trim().toLowerCase();
    if (!email) throw new BadRequestException('The Microsoft token carried no email address');

    // The tenant-specific issuer already refuses other tenants; checking `tid` as well says so plainly.
    const tid = claims?.['tid'] as string | undefined;
    if (this.config.tenantId && tid && tid !== this.config.tenantId) return { refused: 'tenant', email };

    const user = await this.prisma.user.findFirst({ where: { email: { equals: email, mode: 'insensitive' } }, select: { id: true, email: true } });
    if (!user) return { refused: 'no_account', email };
    const refused = await this.loginRefusal(user.id);
    if (refused) return { refused, email: user.email };

    await this.audit.record({ actorId: user.id, entityType: 'user', entityId: user.id, action: 'auth.login', after: { method: 'microsoft', email: user.email } });
    return { session: await this.issueSession(user.id) };
  }

  /** Why this account may not enter (no role / deactivated), or undefined. Also used by AppHub sign-in (hub/hub.controller.ts). */
  async loginRefusal(userId: string): Promise<LoginRefusal | undefined> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { active: true, _count: { select: { roles: true } } },
    });
    if (!user || !user.active) return 'inactive';
    if (user._count.roles === 0) return 'no_role';
    return undefined;
  }

  /**
   * Session for a sign-in from AppHub (hub/hub.controller.ts) — also where "Sign in with Microsoft 365" ends up. `hiat`
   * keeps AppHub's clock time of the sign-in: AppHub's revoke `at` is AppHub time too (session-auth.guard.ts).
   */
  async hubSession(userId: string, email: string, hubIssuedAt: Date): Promise<string> {
    await this.audit.record({ actorId: userId, entityType: 'user', entityId: userId, action: 'auth.login', after: { method: 'apphub', email } });
    return this.jwt.signAsync({ sub: userId, hiat: Math.floor(hubIssuedAt.getTime() / 1000) }, { expiresIn: this.config.sessionTtlSeconds });
  }

  private issueSession(userId: string): Promise<string> {
    return this.jwt.signAsync({ sub: userId }, { expiresIn: this.config.sessionTtlSeconds });
  }

  // Where the browser goes after the controller cleared the local session.
  // Connected to AppHub: sign out through it — AppHub revokes this person's session in every app, ends its own
  // session and (with AppHub's ENTRA_SIGN_OUT on) the Microsoft one; signing in there again comes back to MBc360
  // (AppHub docs/07-apps-menu.md section 2c, docs/01 section 4). Otherwise (dev): just the app's own base URL.
  // Without AppHub but with the Microsoft fallback: Microsoft's own sign-out, so signing in again does not silently
  // sign the same person straight back in.
  async logout(): Promise<string> {
    if (this.config.hubUrl && this.config.hubApp) {
      return `${this.config.hubUrl}/logout?${new URLSearchParams({ app: this.config.hubApp })}`;
    }
    if (this.config.oidcEnabled) {
      try {
        const configuration = await this.getOidcConfig();
        if (configuration.serverMetadata().end_session_endpoint) {
          return oidc.buildEndSessionUrl(configuration, { post_logout_redirect_uri: this.config.appBaseUrl }).href;
        }
      } catch (err) {
        this.logger.warn(`Could not build the Microsoft sign-out URL (${(err as Error).message}) — signing out of MBc360 only`);
      }
    }
    return this.config.appBaseUrl;
  }

  // Shape returned by GET /api/auth/me — what the frontend needs to replace
  // the "View as" simulation: identity + department + role keys.
  toMeResponse(user: SessionUser) {
    return {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      department: user.department?.name ?? null,
      roles: user.roles.map((r) => ({ key: r.role.key, name: r.role.name })),
    };
  }
}
