import mongoose from 'mongoose'

let listenersAttached = false

function attachConnectionListeners() {
  if (listenersAttached) return
  listenersAttached = true

  mongoose.connection.on('connected', () => {
    console.log(`[DB] MongoDB connected (${mongoose.connection.host})`)
  })

  mongoose.connection.on('reconnected', () => {
    console.log('[DB] MongoDB reconnected.')
  })

  mongoose.connection.on('disconnected', () => {
    console.warn('[DB] MongoDB disconnected. Mongoose will attempt to reconnect automatically.')
  })

  mongoose.connection.on('error', (error) => {
    console.error(`[DB] MongoDB connection error: ${error.message}`)
  })
}

/**
 * Connects to MongoDB using MONGODB_URI from environment variables.
 * Throws if the URI is missing or the connection attempt fails; `index.js`
 * handles retries in the background so `/api/v1/health` remains reachable.
 */
export async function connectDB() {
  const mongoUri = process.env.MONGODB_URI?.trim()

  if (!mongoUri) {
    const configError = new Error(
      'MONGODB_URI is not set. Add your MongoDB Atlas connection string to server/.env before starting the server.',
    )
    configError.isConfigError = true
    throw configError
  }

  attachConnectionListeners()

  try {
    const connection = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000,
      socketTimeoutMS: 45000,
      maxPoolSize: 10,
    })
    return connection
  } catch (error) {
    if (
      error.name === 'MongooseServerSelectionError' ||
      /whitelist|ECONNREFUSED|querySrv/i.test(error.message)
    ) {
      const enhanced = new Error(
        `Cannot reach MongoDB Atlas (${error.message}). Verify your current IP address is whitelisted in MongoDB Atlas -> Network Access and that internet/DNS access is available.`,
      )
      enhanced.cause = error
      throw enhanced
    }
    throw error
  }
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close()
  }
}
