'use server'
import drizzle, { eq, sessions, users } from '@/lib/drizzle'
import { compare } from 'bcryptjs'
import { randomUUID } from 'crypto'
import { cookies } from 'next/headers'
import { z } from 'zod'

const loginProps = z.object({
  account: z.string().min(3, '账号至少需要3个字符').trim(),
  password: z.string().min(6, '密码至少需要6个字符').trim(),
})

export async function login(rawParams: z.infer<typeof loginProps>) {
  try {
    const params = loginProps.parse(rawParams)

    // 查找用户
    const user = await drizzle.query.users.findFirst({
      where: eq(users.account, params.account),
    })
    if (!user) {
      return {
        success: false,
        error: '用户不存在或密码错误',
      }
    }

    // 验证密码
    const passwordMatch = await compare(params.password, user.password || '')

    if (!passwordMatch) {
      return {
        success: false,
        error: '用户不存在或密码错误',
      }
    }

    // 创建会话
    const sessionToken = randomUUID()
    await drizzle.insert(sessions).values({
      id: sessionToken,
      userid: user.id,
      expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    })

    // 设置cookie
    const cookieStore = await cookies()
    cookieStore.set('session', sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60 * 24 * 7,
    })

    return {
      success: true,
      user: {
        id: user.id,
        account: user.account,
        name: user.name,
      },
    }
  }
  catch (error) {
    console.error('登录错误:', error)
    return {
      success: false,
      error: '服务器错误，请稍后重试',
    }
  }
}

export async function logout() {
  try {
    const cookieStore = await cookies()
    const sessionToken = cookieStore.get('session')?.value

    // 删除数据库中的session（如果存在）
    if (sessionToken) {
      await drizzle.delete(sessions).where(eq(sessions.id, sessionToken))
    }

    // 清除cookie
    cookieStore.set('session', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 0, // 立即过期
    })

    return {
      success: true,
    }
  }
  catch (error) {
    console.error('退出错误:', error)
    return {
      success: false,
      error: '退出失败',
    }
  }
}
