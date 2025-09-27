import { mysqlTable, int, timestamp, varchar, datetime, text, tinyint } from 'drizzle-orm/mysql-core'

export const change = mysqlTable('change', {
  id: int().autoincrement().notNull().primaryKey(),
  time: timestamp({ mode: 'date' }),
  city: int(),
  macaddr: varchar({ length: 20 }).notNull(),
  edgeNew: varchar('edge_new', { length: 20 }).notNull(),
  edgeOld: varchar('edge_old', { length: 20 }),
  info: varchar({ length: 500 }).notNull(),
  network: varchar({ length: 20 }).notNull(),
  createtime: datetime({ mode: 'date' }).default(new Date()).notNull(),
})

export const cityhash = mysqlTable('cityhash', {
  id: int().autoincrement().notNull().primaryKey(),
  index: int(),
  macaddr: varchar({ length: 20 }),
  city: varchar({ length: 20 }).notNull(),
  num: int().notNull(),
  hash: varchar({ length: 100 }).notNull(),
  label: varchar({ length: 20 }),
  count: int().default(0).notNull(),
  offset: int().default(0).notNull(),
  createtime: datetime({ mode: 'date' }).default(new Date()).notNull(),
  updatetime: datetime({ mode: 'date' }).default(new Date()).notNull(),
})

export const edge = mysqlTable('edge', {
  id: int().autoincrement().notNull().primaryKey(),
  macaddr: varchar({ length: 17 }).notNull(),
  public: varchar({ length: 255 }).notNull(),
  isp: varchar({ length: 255 }).notNull(),
  single: tinyint().notNull(),
  sole: tinyint().notNull(),
  arch: tinyint().notNull(),
  online: int().default(0).notNull(),
  cityId: int('city_id').notNull(),
  active: tinyint().notNull(),
})

export const gateway = mysqlTable('gateway', {
  id: int().autoincrement().notNull().primaryKey(),
  macaddr: varchar({ length: 20 }).notNull(),
  table: int().notNull(),
  edge: varchar({ length: 20 }).notNull(),
  network: varchar({ length: 20 }).notNull(),
  cityhash: varchar({ length: 100 }).notNull(),
  label: varchar({ length: 20 }),
  user: varchar({ length: 20 }).notNull(),
  innerIp: varchar('inner_ip', { length: 20 }).notNull(),
  ischange: tinyint().default(0).notNull(),
  isonline: tinyint().default(0).notNull(),
  onlinenum: int().default(0).notNull(),
  createtime: datetime({ mode: 'date' }).default(new Date()).notNull(),
  updatetime: datetime({ mode: 'date' }).default(new Date()).notNull(),
})

export const sessions = mysqlTable('sessions', {
  id: varchar({ length: 191 }).notNull().primaryKey(),
  expires: datetime({ mode: 'date' }).notNull(),
  userid: int().notNull().references(() => users.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
  createdat: datetime({ mode: 'date' }).default(new Date()).notNull(),
})

export const submit = mysqlTable('submit', {
  id: int().autoincrement().notNull().primaryKey(),
  time: datetime({ mode: 'date' }).notNull(),
  gateway: varchar({ length: 20 }).notNull(),
  config: text(),
})

export const token = mysqlTable('token', {
  id: int().autoincrement().notNull().primaryKey(),
  setid: int().default(1).notNull(),
  changeCount: int('change_count').notNull(),
  limitCount: int('limit_count').default(32000).notNull(),
  token: varchar({ length: 1000 }).notNull(),
  macaddr: varchar({ length: 100 }).notNull(),
  tokenTime: datetime('token_time', { mode: 'date' }).notNull(),
  innerIp: varchar('inner_ip', { length: 20 }).notNull(),
  l2Ip: varchar({ length: 20 }),
  enable: tinyint().default(1).notNull(),
  createtime: datetime({ mode: 'date' }).default(new Date()).notNull(),
  updatetime: datetime({ mode: 'date' }).default(new Date()).notNull(),
})

export const users = mysqlTable('users', {
  id: int().autoincrement().notNull().primaryKey(),
  name: varchar({ length: 191 }),
  password: varchar({ length: 191 }).notNull(),
  account: varchar({ length: 191 }).notNull(),
  createdat: datetime({ mode: 'date' }).default(new Date()).notNull(),
  updatedat: datetime({ mode: 'date' }).default(new Date()).notNull(),
})
