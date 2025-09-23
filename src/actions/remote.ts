'use server'
import redis from '@/lib/redis'

const base = process.env.JD_BASE
const username = process.env.JD_USERNAME
const password = process.env.JD_PASSWORD

type JdResp<T> = {
  code: number
  meta: string
  data: T
}

async function post<O>(path: string, data: unknown) {
  try {
    if (!base) throw new Error('JD_BASE 环境变量未设置')
    if (!username) throw new Error('JD_USERNAME 环境变量未设置')
    if (!password) throw new Error('JD_PASSWORD 环境变量未设置')

    // 获取令牌
    let token = await redis.get('token')
    if (!token) {
      const resp = await fetch(`${base}/client/auth`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username,
          password,
        }),
      })

      const json = await resp.json()
      if (json.code !== 0) {
        throw new Error('响应失败: ' + json.meta)
      }

      token = json.data
      if (!token) {
        throw new Error('响应中缺少 token')
      }

      await redis.set('token', token, {
        expiration: { type: 'EX', value: 6 * 24 * 3600 },
      })
    }

    // 发起请求
    const resp = await fetch(base + path, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Token': token,
      },
      body: JSON.stringify(data),
    })
    if (resp.status === 401) {
      await redis.del('token')
      throw new Error('令牌无效，已删除缓存，请重试')
    }

    return await resp.json() as JdResp<O>
  }
  catch (e) {
    throw new Error('请求失败: ' + (e as Error).message)
  }
}

export async function gatewayConfigGet(params: {
  macaddr: string
}) {
  try {
    const resp = await post<string>('/gateway/config/get', params)
    if (resp.code !== 0) {
      throw new Error('响应失败: ' + resp.meta)
    }
    if (!resp.data) {
      throw new Error('响应中缺少 data')
    }

    return JSON.parse(atob(resp.data)) as {
      id: number
      rules: {
        table: number
        enable: boolean
        edge: string[]
        network: string[]
        cityhash: string
      }[]
    }
  }
  catch (e) {
    throw new Error('获取远程配置失败: ' + (e as Error).message)
  }
}
