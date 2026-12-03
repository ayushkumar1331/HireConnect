import cors from 'cors'
import express from 'express'
import { errorHandler, notFoundHandler } from './middlewares/errorMiddleware.js'
import healthRoutes from './routes/healthRoutes.js'

const app = express()

const allowedOrigin = process.env.CLIENT_URL || 'http://localhost:5173'

app.use(
  cors({
    origin: allowedOrigin,
    credentials: true,
  }),
)

app.use(express.json())

app.use('/api/v1', healthRoutes)

app.use(notFoundHandler)
app.use(errorHandler)

export default app
