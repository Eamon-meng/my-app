import 'server-only'
import { drizzle as client, type MySql2Database } from 'drizzle-orm/mysql2'
import * as schema from './schema'

const globalForDrizzle = globalThis as { drizzle?: MySql2Database<typeof schema> }

const proxy = new Proxy({} as MySql2Database<typeof schema>, {
  get(_, prop) {
    if (!globalForDrizzle.drizzle) {
      globalForDrizzle.drizzle = client(process.env.DATABASE_URL!, { mode: 'default', schema })
    }

    const drizzle = globalForDrizzle.drizzle
    return drizzle[prop as keyof typeof drizzle]
  },
})

export default proxy
export * from './schema'
export * from 'drizzle-orm'
