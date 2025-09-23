import 'server-only'
import { createClient } from 'redis'

const client = createClient({
  url: process.env.REDIS_URL,
})

const redis = await client.connect()
export default redis
