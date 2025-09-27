export type Res<T> = {
  success: true
  data: T
} | {
  success: false
  error: string
}

export type Page<T> = {
  total: number
  page: number
  size: number
  items: T[]
}

export type ResData<T extends (...args: never) => unknown> = Awaited<ReturnType<T>> extends Res<infer D> ? D : never
