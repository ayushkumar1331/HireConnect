import mongoose from 'mongoose'

const READY_STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
}

/**
 * Returns API health status and live database connectivity state.
 */
export function getHealthStatus(req, res) {
  const database = READY_STATE_LABELS[mongoose.connection.readyState] || 'disconnected'

  res.status(200).json({
    success: true,
    message: 'HireConnect API is running',
    database,
  })
}
