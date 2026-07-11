import { connectDB, disconnectDB, User } from '@menticx/db';
import { UserRole } from '@menticx/shared';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import path from 'path';

// Load env variables
dotenv.config({ path: path.join(__dirname, '../../.env'), override: true });
dotenv.config({ path: path.join(__dirname, '../../../../.env'), override: true });

async function seed() {
  try {
    const mongoUri = process.env.MONGODB_URI;
    if (!mongoUri) {
      console.error('❌ MONGODB_URI not found in env');
      process.exit(1);
    }

    console.log('Connecting to MongoDB...');
    await connectDB(mongoUri);

    const email = 'admin@academyos.com';
    const name = 'Master Platform Admin';
    const password = 'admin_secret_password_123';

    // Check if admin already exists
    const existing = await User.findOne({ email, role: UserRole.PLATFORM_ADMIN });
    if (existing) {
      console.log('⚠️ Master Admin already exists:', email);
      await disconnectDB();
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // Platform Admins don't belong to a specific tenant, so we can use a system tenant id or keep it blank.
    // In our multi-tenant setup, let's use a placeholder system ID for tenant isolation requirements.
    const systemTenantId = '000000000000000000000000';

    await User.create({
      tenant_id: systemTenantId,
      name,
      email,
      passwordHash: hashedPassword,
      role: UserRole.PLATFORM_ADMIN,
      isEmailVerified: true,
      isActive: true,
    });

    console.log('--------------------------------------------------');
    console.log('✅ MASTER ADMIN SEEDED SUCCESSFULLY!');
    console.log(`📧 Email:    ${email}`);
    console.log(`🔑 Password: ${password}`);
    console.log('--------------------------------------------------');

    await disconnectDB();
  } catch (err) {
    console.error('❌ Seeding failed:', err);
    process.exit(1);
  }
}

seed();
