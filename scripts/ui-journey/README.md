# UI journey driver

Drives the real app in a browser, as a user would — the only thing that is not the interface is the session cookie (apps/api/scripts/session-cookie.ts) that opens the session.
Used to walk one project from Gate 1 to Gate 12 through the screens (project `MBC-2026-101` on the dev database; Gates 1 and 2 are done).

Setup (same as `scripts/ui-check/shot.cjs`): `npm i --no-save playwright-core`, a throwaway API (`PORT=3001 node apps/api/dist/main.js` after `npm run build`)
and a throwaway Vite on 5198 whose proxy points at 3001 (copy `apps/web/vite.config.ts`, change `port` and the proxy target; delete it afterwards).
Never touch the developer's own servers on 3000 / 5173.

- `cast.cjs` — who plays which role (all existing accounts).
- `totp.cjs`, `enrol.cjs` — each signer draws a signature and sets up the authenticator in My Account (the key shown on screen is read and a code computed, as a phone would).
  `secrets.json` (written to `%TEMP%/uitest/`) is NOT kept in the repo.
- `lib.cjs` — helpers: `open(email)`, `go`, `shot`, `saveBar` (presses every enabled Save bar on a page), `fillDrawer` / `fillTabs` (every labelled control in a drawer),
  `nominate`, `signAs` (gate / phase sign-off), `signRegister` (register closing signature).
- Copy the scripts to a folder next to `lib.cjs`; they `require('./lib.cjs')`.
