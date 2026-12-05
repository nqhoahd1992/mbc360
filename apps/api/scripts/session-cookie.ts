// DEV TOOL: prints a session token (the value of the `mbc360_session` cookie) for an existing, active user, signed with SESSION_SECRET —
// for the UI-check / UI-journey scripts (scripts/ui-check, scripts/ui-journey), which need to be signed in without Microsoft or AppHub.
// There is no dev-login endpoint any more (2026-12-05); this does what seed-gate-project already does for its own requests.
//
//   cd apps/api && npx tsx scripts/session-cookie.ts app.admin@maxbiocare.com        (or: npm run -s db:session-cookie -w @mbc360/api -- <email>)
//
// Refuses a database that is not on localhost: a session minted against production would be a login backdoor.
import 'dotenv/config';
import { sign } from 'jsonwebtoken';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';

const email = process.argv[2];
const connectionString = process.env.DATABASE_URL;
if (!email) throw new Error('usage: session-cookie.ts <email>');
if (!connectionString || !/@(localhost|127\.0\.0\.1)[:/]/.test(connectionString)) throw new Error('DATABASE_URL must point at localhost.');
const secret = process.env.SESSION_SECRET ?? 'dev-only-insecure-session-secret';

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
prisma.user
  .findFirst({ where: { email: { equals: email, mode: 'insensitive' }, active: true }, select: { id: true } })
  .then(async (user) => {
    if (!user) throw new Error(`No active user ${email}`);
    process.stdout.write(sign({ sub: user.id }, secret, { expiresIn: 3600 }));
  })
  .catch((err) => {
    console.error((err as Error).message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
