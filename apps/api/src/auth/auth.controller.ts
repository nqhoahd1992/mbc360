import { sameSignerAllowed } from '../projects/dev-flags';
import {
  Controller,
  Get,
  NotFoundException,
  Post,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { OIDC_TRANSIENT_COOKIE, SESSION_COOKIE, sessionCookieOptions } from './auth-config';
import { CurrentUser } from './current-user.decorator';
import { AllowWithoutRole, Public } from './public.decorator';
import type { SessionUser } from './session-user';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  private cookieOptions(maxAgeMs: number) {
    return sessionCookieOptions(maxAgeMs);
  }

  // What the sign-in screen shows: the "Sign in with Microsoft 365" button only
  // while AppHub is configured (HUB_URL + HUB_APP), since that is where it goes.
  @Public()
  @Get('options')
  options() {
    const { hubUrl, hubApp } = this.auth.config;
    // `appsMenu`: the AppHub "Apps" button is only drawn (and GET /api/hub/menu only asked) when AppHub is fully set up — the same test
    // as that endpoint, so a deployment signing in with Microsoft directly never calls AppHub and the browser logs no 404.
    const appsMenu = !!(hubUrl && hubApp && (process.env.HUB_SECRET_NEXT || process.env.HUB_SECRET));
    return { microsoft: !!(hubUrl && hubApp), appsMenu, direct: this.auth.config.oidcEnabled, allowSameSigner: sameSignerAllowed() };
  }

  // Browser navigation target ("Sign in with Microsoft 365" button href).
  // "Sign in with Microsoft" goes through AppHub (2026-11-17, AppHub repo
  // docs/10-ai-microsoft-via-hub.md): {HUB_URL}/launch/{HUB_APP} — already
  // signed in to AppHub → straight into MBc360; otherwise Microsoft first, then
  // MBc360, through the signed hub handshake (hub/hub.controller.ts). An email
  // MBc360 does not know lands on /?hub_error=no_account and nothing is
  // created. 404 while AppHub is not configured — there is no Microsoft
  // sign-in of MBc360's own to fall back to.
  // The sign-in screen comes here on its own (2026-11-17, AppHub repo
  // docs/11-ai-remove-password-login.md) with `?next=<the page being opened>`:
  // passed on as {HUB_URL}/launch/{HUB_APP}?next=, AppHub hands it back through
  // the handshake and the person lands on that page. Only an in-app path is
  // passed on ("/" first, not "//" or "/\"); anything else, and "/", is dropped.
  @Public()
  @Get('login')
  login(@Res() res: Response, @Query('next') next?: string): void {
    const { hubUrl, hubApp } = this.auth.config;
    if (!hubUrl || !hubApp) throw new NotFoundException();
    const safeNext = typeof next === 'string' && /^\/(?![/\\])/.test(next) && next !== '/' ? next : null;
    res.redirect(`${hubUrl}/launch/${encodeURIComponent(hubApp)}${safeNext ? `?${new URLSearchParams({ next: safeNext })}` : ''}`);
  }

  // The fallback way in (2026-12-05, like Procurement's own Microsoft sign-in): Microsoft 365 signed in by THIS server,
  // for local development without AppHub and for when AppHub is down. Browser navigation target; 404 unless
  // AUTH_TENANT_ID / AUTH_CLIENT_ID / AUTH_CLIENT_SECRET are set. Looks the person up and never creates an account.
  @Public()
  @Get('microsoft')
  async microsoft(@Query('prompt') prompt: string | undefined, @Res() res: Response): Promise<void> {
    const { authorizationUrl, transientJwt } = await this.auth.startOidcLogin(prompt === 'select_account');
    res.cookie(OIDC_TRANSIENT_COOKIE, transientJwt, this.cookieOptions(10 * 60 * 1000));
    res.redirect(authorizationUrl);
  }

  // Microsoft sends the browser back here. Anything that goes wrong becomes a redirect to the sign-in screen with the
  // reason in the address — a token error is never rendered to the browser.
  @Public()
  @Get('callback')
  async callback(@Req() req: Request, @Res() res: Response): Promise<void> {
    const base = this.auth.config.appBaseUrl;
    const transient = (req.cookies as Record<string, string> | undefined)?.[OIDC_TRANSIENT_COOKIE];
    res.clearCookie(OIDC_TRANSIENT_COOKIE, { path: '/' });
    try {
      if (!this.auth.config.oidcEnabled) throw new NotFoundException();
      const result = await this.auth.finishOidcLogin(new URL(req.originalUrl, this.auth.config.redirectUri), transient);
      if ('refused' in result) {
        res.redirect(`${base}/?auth_error=${result.refused}${result.email ? `&as=${encodeURIComponent(result.email)}` : ''}`);
        return;
      }
      res.cookie(SESSION_COOKIE, result.session, this.cookieOptions(this.auth.config.sessionTtlSeconds * 1000));
      res.redirect(base);
    } catch (err) {
      console.error('Microsoft sign-in failed:', err);
      res.redirect(`${base}/?auth_error=error`);
    }
  }

  // Clears the local session and returns where the browser goes next:
  // connected to AppHub, {HUB_URL}/logout?app= (AppHub signs the person out of
  // every app, of itself and of Microsoft); otherwise the app's own base URL.
  @AllowWithoutRole()
  @Post('logout')
  async logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie(SESSION_COOKIE, { path: '/' });
    const redirectUrl = await this.auth.logout();
    return { ok: true, redirectUrl };
  }

  // NOT @AllowWithoutRole: a no-role session answering /me would let the app
  // shell think it is signed in. The guard's 403 carries the reason instead.
  @Get('me')
  me(@CurrentUser() user: SessionUser) {
    return this.auth.toMeResponse(user);
  }
}
