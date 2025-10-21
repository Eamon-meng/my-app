import 'server-only'
import { drizzle as client, type MySql2Database } from 'drizzle-orm/mysql2'
import * as schema from './schema'

const globalForDrizzle = globalThis as { drizzle?: MySql2Database<typeof schema> }

const { DATABASE_HOST, DATABASE_PORT, DATABASE_USERNAME, DATABASE_PASSWORD, DATABASE_NAME } = process.env
const proxy = new Proxy({} as MySql2Database<typeof schema>, {
  get(_, prop) {
    if (!globalForDrizzle.drizzle) {
      globalForDrizzle.drizzle = client(
        `mysql://${DATABASE_USERNAME}:${DATABASE_PASSWORD}@${DATABASE_HOST}:${DATABASE_PORT}/${DATABASE_NAME}`,
        { mode: 'default', schema })
    }

    const drizzle = globalForDrizzle.drizzle
    return drizzle[prop as keyof typeof drizzle]
  },
})

export default proxy
export * from './schema'
export * from 'drizzle-orm'
