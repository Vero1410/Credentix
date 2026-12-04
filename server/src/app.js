import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import healthRoutes from './routes/health.routes.js'
import authRoutes from './routes/auth.routes.js'
import certificateRoutes from './routes/certificate.routes.js'
import verificationRoutes from './routes/verification.routes.js'
import documentRoutes from './routes/document.routes.js'

const app = express()

app.use(helmet())
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  }),
)
app.use(express.json({ limit: '10kb' }))

app.use('/api/health', healthRoutes)
app.use('/api/auth', authRoutes)
app.use('/api/certificates', certificateRoutes)
app.use('/api/verify', verificationRoutes)
app.use('/api/documents', documentRoutes)

app.use('/api', (_request, response) => {
  response.status(404).json({ error: 'API route not found' })
})

app.use((error, _request, response, _next) => {
  const status = error.status || 500
  if (status >= 500) {
    console.error(error)
  }
  response.status(status).json({
    error: status >= 500 ? 'Internal server error' : error.message,
  })
})

export default app
