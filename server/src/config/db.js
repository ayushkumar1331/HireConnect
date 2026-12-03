import mongoose from 'mongoose'

/**
 * Connects to MongoDB using MONGODB_URI from environment variables.
 * Throws if the URI is missing or the connection fails so the server
 * never starts before the database is ready.
 */
export async function connectDB() {
  const mongoUri = process.env.MONGODB_URI?.trim()

  if (!mongoUri) {
    throw new Error(
      'MONGODB_URI is not set. Add your MongoDB Atlas connection string to server/.env before starting the server.',
    )
  }

  const connection = await mongoose.connect(mongoUri)
  console.log(`MongoDB connected: ${connection.connection.host}`)
  return connection
}
