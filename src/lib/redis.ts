import 'server-only'
import { createClient } from 'redis'

declare global {
  var redis: ReturnType<typeof createClient> | undefined
}

const client = global.redis || createClient({ url: process.env.REDIS_URL })
if (process.env.NODE_ENV !== 'production') {
  global.redis = client
}

const redis = await client.connect()
export default redis
