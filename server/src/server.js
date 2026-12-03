import 'dotenv/config'
import app from './app.js'

const port = process.env.PORT === undefined ? 3000 : Number(process.env.PORT)

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535')
}

const server = app.listen(port, () => {
  console.log(`Credentix API listening on port ${port}`)
})

function shutdown() {
  server.close((error) => {
    if (error) {
      console.error('Error while shutting down the API server:', error)
      process.exitCode = 1
    }
  })
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
