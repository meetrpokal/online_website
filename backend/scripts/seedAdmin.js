import dotenv from 'dotenv';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { isValidEmail, isValidMobile, normalizeEmail, normalizeMobile } from '../utils/validators.js';

dotenv.config();

const run = async () => {
  const fullName = process.env.ADMIN_NAME?.trim() || 'Store Admin';
  const email = normalizeEmail(process.env.ADMIN_EMAIL || '');
  const mobile = normalizeMobile(process.env.ADMIN_MOBILE || '');
  const password = process.env.ADMIN_PASSWORD || '';

  if (!email || !isValidEmail(email) || !mobile || !isValidMobile(mobile) || password.length < 8) {
    console.error(
      'Missing or invalid admin seed env vars. Set ADMIN_EMAIL, ADMIN_MOBILE (10-digit Indian), and ADMIN_PASSWORD (8+ chars) in backend/.env before running npm run seed:admin.'
    );
    process.exit(1);
  }

  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI is required in backend/.env.');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGODB_URI);
  const hashedPassword = await bcrypt.hash(password, 10);

  const existing = await User.findOne({ email });
  if (existing) {
    existing.fullName = fullName;
    existing.mobile = mobile;
    existing.role = 'admin';
    existing.isActive = true;
    await existing.save();
    console.log(`ADMIN_SEED_UPDATED: ${email} (password preserved)`);
  } else {
    await User.create({
      fullName,
      email,
      mobile,
      password: hashedPassword,
      role: 'admin',
      isActive: true,
    });
    console.log(`ADMIN_SEED_CREATED: ${email}`);
  }

  await mongoose.disconnect();
};

run().catch(async (err) => {
  console.error('ADMIN_SEED_ERROR:', err.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
