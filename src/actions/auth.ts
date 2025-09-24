'use server'
import prisma, { User } from '@/lib/prisma' // 使用统一的prisma实例
import { compare } from 'bcryptjs'
import { cookies } from 'next/headers'
import { z } from 'zod'

const loginSchema = z.object({
  account: z.string().min(3, '账号至少需要3个字符'),
  password: z.string().min(6, '密码至少需要6个字符'),
})

export async function login(props: {
  account: string
  password: string
}) {
  try {
    const result = loginSchema.parse(props)

    const user: User | null = await prisma.user.findFirst({
      where: {
        OR: [
          { account: result.account.trim() },
          { password: result.password.trim() },
        ],
      },
    })
    if (!user) {
      return {
        success: false,
        error: '用户不存在或密码未设置',
      }
    }

    // 验证密码
    const passwordMatch = await compare(result.password, user.password || '')

    if (!passwordMatch) {
      return {
        success: false,
        error: '密码错误',
      }
    }

    // 创建会话
    const sessionToken = crypto.randomUUID()
    await prisma.session.create({
      data: {
        id: sessionToken,
        userId: user.id,
        expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    })

    // 设置cookie
    const response = {
      success: true,
      user: {
        id: user.id,
        account: user.account,
        name: user.name,
      },
    }

    const cookieStore = await cookies()
    cookieStore.set('session', sessionToken, {
      httpOnly: true,
      // secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60 * 24 * 7,
    })

    return response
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
      await prisma.session.deleteMany({
        where: { id: sessionToken },
      }).catch(() => {
        // 忽略删除错误，确保cookie被清除
      })
    }

    // 清除cookie
    const response = { success: true }
    cookieStore.set('session', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 0, // 立即过期
      path: '/',
    })

    return response
  }
  catch (error) {
    console.error('退出错误:', error)
    return {
      success: false,
      error: '退出失败',
    }
  }
}
