import 'dotenv/config'
import { drizzle as client } from 'drizzle-orm/mysql2'
import * as schema from './schema'

declare global {
  var drizzle: ReturnType<typeof client<typeof schema>> | undefined
}

const { DATABASE_URL } = process.env
if (!DATABASE_URL) {
  throw new Error('DATABASE_URL is not set')
}

const drizzle = global.drizzle || client(DATABASE_URL, { mode: 'default', schema })
if (process.env.NODE_ENV !== 'production') {
  global.drizzle = drizzle
}

export default drizzle
export * from './schema'
export * from 'drizzle-orm'
