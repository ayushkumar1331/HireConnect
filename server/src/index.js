import 'dotenv/config'
import app from './app.js'
import { connectDB, disconnectDB } from './config/db.js'
import { getJwtConfig } from './utils/jwt.js'

const PORT = Number(process.env.PORT) || 5000
const RETRY_DELAY_MS = 10000

let httpServer = null
let retryTimer = null
let isShuttingDown = false

process.on('unhandledRejection', (reason) => {
  const message = reason instanceof Error ? reason.stack || reason.message : String(reason)
  console.error('[Process] Unhandled Promise Rejection:', message)
})

process.on('uncaughtException', (error) => {
  console.error('[Process] Uncaught Exception:', error.stack || error.message)
  if (error.code === 'EADDRINUSE') {
    process.exit(1)
  }
})

async function shutdown(signal) {
  if (isShuttingDown) return
  isShuttingDown = true

  if (retryTimer) {
    clearTimeout(retryTimer)
    retryTimer = null
  }

  console.log(`[Server] Received ${signal}. Shutting down gracefully...`)

  try {
    if (httpServer) {
      await new Promise((resolve) => {
        httpServer.close(() => resolve())
      })
      httpServer = null
    }
    await disconnectDB()
  } catch (error) {
    console.error('[Server] Error during shutdown:', error.message)
  } finally {
    process.exit(0)
  }
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))

function listenOnPort() {
  return new Promise((resolve, reject) => {
    const server = app.listen(PORT, () => {
      console.log(`HireConnect API listening on http://localhost:${PORT}`)
      resolve(server)
    })

    server.on('error', (error) => {
      if (error.code === 'EADDRINUSE') {
        console.error(
          `[Server] Port ${PORT} is already in use. Stop the other process using port ${PORT} or change PORT in server/.env.`,
        )
      } else {
        console.error(`[Server] HTTP server error: ${error.message}`)
      }
      reject(error)
    })
  })
}

async function connectWithRetry() {
  if (isShuttingDown) return

  try {
    await connectDB()
  } catch (error) {
    if (error.isConfigError) {
      console.error(`[Startup Error] ${error.message}`)
      return
    }

    console.error(`[DB Startup Error] ${error.message}`)
    console.warn(
      `[DB] API is listening on port ${PORT}, but database routes will return 503 until MongoDB connects. Retrying in ${RETRY_DELAY_MS / 1000}s...`,
    )

    if (!isShuttingDown && !retryTimer) {
      retryTimer = setTimeout(() => {
        retryTimer = null
        connectWithRetry()
      }, RETRY_DELAY_MS)
    }
  }
}

async function startServer() {
  if (isShuttingDown) return

  // Validate critical configuration upfront before attempting network I/O.
  try {
    getJwtConfig()
  } catch (configError) {
    console.error(`[Startup Error] ${configError.message}`)
    process.exit(1)
  }

  try {
    httpServer = await listenOnPort()
  } catch (error) {
    if (error.code === 'EADDRINUSE') {
      process.exit(1)
    }
    console.error(`[Startup Error] ${error.message}`)
    process.exit(1)
  }

  // Connect to MongoDB without blocking the HTTP server from answering /api/v1/health.
  await connectWithRetry()
}

startServer()
