import 'dotenv/config';
import { ensureInitialProductsSeeded, createEmployeeUser, getAuthStatus } from './queries.ts';
import { createPool } from './index.ts';

async function runSeed() {
  console.log('Initializing AMANAH PostgreSQL database...');
  await ensureInitialProductsSeeded();

  const status = await getAuthStatus();
  const seedAdminUser = process.env.ADMIN_USERNAME?.trim();
  const seedAdminPass = process.env.ADMIN_PASSWORD?.trim();

  if (status.needsInitialSetup && seedAdminUser && seedAdminPass) {
    await createEmployeeUser({
      username: seedAdminUser,
      password: seedAdminPass,
      role: 'admin',
    });
    console.log(`Seeded admin user: ${seedAdminUser}`);
  }

  console.log('Seed completed successfully.');
}

runSeed()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await createPool().end();
  });
