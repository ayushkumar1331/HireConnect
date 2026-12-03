/**
 * Returns API health status for connectivity verification.
 */
export function getHealthStatus(req, res) {
  res.status(200).json({
    success: true,
    message: 'HireConnect API is running',
  })
}
