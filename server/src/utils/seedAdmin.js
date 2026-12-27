import 'dotenv/config'
import mongoose from 'mongoose'
import { connectDB } from '../config/db.js'
import User from '../models/User.js'

/**
 * Idempotent CLI script to create or promote an Admin user from environment variables.
 * Usage: ADMIN_EMAIL=... ADMIN_PASSWORD=... node src/utils/seedAdmin.js
 */
async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  const password = process.env.ADMIN_PASSWORD
  const fullName = process.env.ADMIN_NAME?.trim() || 'Platform Administrator'

  if (!email || !password || password.length < 8) {
    throw new Error(
      'Set ADMIN_EMAIL and ADMIN_PASSWORD (min 8 characters) in environment variables before running seedAdmin.',
    )
  }

  await connectDB()

  const existing = await User.findOne({ email }).select('+password')
  if (existing) {
    existing.role = 'Admin'
    existing.isActive = true
    await existing.save()
    console.log(`Updated existing account (${email}) to Admin role.`)
  } else {
    await User.create({
      fullName,
      email,
      password,
      role: 'Admin',
    })
    console.log(`Created Admin account (${email}).`)
  }

  await mongoose.disconnect()
}

seedAdmin().catch(async (err) => {
  console.error('Admin seed failed:', err.message)
  await mongoose.disconnect().catch(() => {})
  process.exit(1)
})
