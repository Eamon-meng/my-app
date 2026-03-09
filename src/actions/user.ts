'use server'
import drizzle, { desc, eq, users } from '@/lib/drizzle'
import { first } from '@/lib/utils'
import { hash } from 'bcryptjs'

type User = {
  id: number
  account: string
  name: string | null
  createdAt: Date
  updatedAt: Date
}

// 获取所有用户
export async function findUsers(): Promise<{
  success: boolean
  data: User[]
  error: string
}> {
  try {
    const result = await drizzle
      .select({
        id: users.id,
        account: users.account,
        name: users.name,
        createdAt: users.createdat,
        updatedAt: users.updatedat,
      })
      .from(users)
      .orderBy(desc(users.createdat))

    return {
      success: true,
      data: result,
      error: '',
    }
  }
  catch (error) {
    console.error('获取用户列表错误:', error)
    return {
      success: false,
      data: [],
      error: '服务器错误，请稍后重试',
    }
  }
}

// 创建用户
export async function createUser(params: {
  account: string
  password: string
  name: string | ''
}) {
  try {
    // 检查用户是否已存在
    const user = await drizzle.query.users.findFirst({
      where: eq(users.account, params.account),
    })
    if (user) {
      return {
        success: false,
        error: '用户账号已存在',
      }
    }

    // 加密密码
    const hashedPassword = await hash(params.password, 10)

    // 创建用户
    const now = new Date()
    const id = first(
      await drizzle
        .insert(users)
        .values({
          account: params.account,
          password: hashedPassword,
          name: params.name || params.account,
          createdat: now,
          updatedat: now,
        }).$returningId(),
      r => r.id,
    )
    if (!id) {
      return {
        success: false,
        error: '创建用户失败',
      }
    }

    // 不返回密码字段
    return {
      success: true,
      user: {
        id,
        account: params.account,
        name: params.name || params.account,
      },
    }
  }
  catch (error) {
    console.error('创建用户错误:', error)
    return {
      success: false,
      error: '服务器错误，请稍后重试',
    }
  }
}

// 删除用户
export async function removeUser(id: number) {
  try {
    await drizzle
      .delete(users)
      .where(eq(users.id, id))

    return {
      success: true,
      message: '用户删除成功',
    }
  }
  catch (error) {
    console.error('删除用户错误:', error)
    return {
      success: false,
      error: '服务器错误，请稍后重试',
      status: 500,
    }
  }
}
