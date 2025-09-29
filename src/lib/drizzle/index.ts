import 'dotenv/config'
import { drizzle as client, MySql2Database } from 'drizzle-orm/mysql2'
import * as schema from './schema'

declare global {
  var drizzle: MySql2Database<typeof schema> | undefined
}

const drizzle = new Proxy({} as MySql2Database<typeof schema>, {
  get(_, prop) {
    if (!global.drizzle && process.env.NODE_ENV !== 'production') {
      global.drizzle = client(process.env.DATABASE_URL!, { mode: 'default', schema })
    }
    return global.drizzle![prop as keyof typeof global.drizzle]
  },
})

export default drizzle
export * from './schema'
export * from 'drizzle-orm'
