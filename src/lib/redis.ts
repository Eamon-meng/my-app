import 'server-only'
import { createClient, type RedisClientType } from 'redis'

const globalForRedis = globalThis as { redis?: RedisClientType }

const { REDIS_HOST, REDIS_PORT } = process.env
if (!globalForRedis.redis) {
  globalForRedis.redis = createClient({ url: `redis://${REDIS_HOST}:${REDIS_PORT}` })
}

const redis = globalForRedis.redis
if (process.env.NODE_ENV === 'production') {
  await redis.connect()
}

export default redis
