import 'dotenv/config';
import { randomBytes, scrypt as _scrypt } from 'node:crypto';
import { promisify } from 'node:util';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client';

const scrypt = promisify(_scrypt);

/**
 * Must match AuthService.hashPassword in src/auth/auth.service.ts:
 * scrypt(password, salt, 64) -> "salt:hash" (hex). Keep these in sync so
 * seeded users can log in.
 */
async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString('hex');
  const derived = (await scrypt(password, salt, 64)) as Buffer;
  return `${salt}:${derived.toString('hex')}`;
}

// passwords follow the register policy: min 8 chars, upper + lower + digit + special
const SEED_USERS: { email: string; password: string }[] = [
  { email: 'admin@example.com', password: 'Admin@1234' },
  { email: 'demo@example.com', password: 'Demo@1234' },
  { email: 'user@example.com', password: 'User@1234' },
];

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is not set (check your .env)');
  }

  const adapter = new PrismaPg({ connectionString });
  const prisma = new PrismaClient({ adapter });

  try {
    for (const u of SEED_USERS) {
      // upsert -> idempotent: re-running keeps the seeded password in sync
      const password = await hashPassword(u.password);
      await prisma.user.upsert({
        where: { email: u.email },
        update: { password },
        create: { email: u.email, password },
      });
      console.log(`✅ seeded ${u.email}`);
    }
    console.log(`\nDone. ${SEED_USERS.length} users ensured.`);
    console.log('Login with any seeded email, e.g. admin@example.com / Admin@1234');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
