'use server'
import prisma from '@/lib/prisma'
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
    const users = await prisma.user.findMany({
      select: {
        id: true,
        account: true,
        name: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    return {
      success: true,
      data: users,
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
    const existingUser = await prisma.user.findUnique({
      where: { account: params.account },
    })

    if (existingUser) {
      return {
        success: false,
        error: '用户账号已存在',
      }
    }

    // 加密密码
    const hashedPassword = await hash(params.password, 10)

    // 创建用户
    const user = await prisma.user.create({
      data: {
        account: params.account,
        password: hashedPassword,
        name: params.name || params.account,
      },
    })

    // 不返回密码字段
    const { password: _, ...userWithoutPassword } = user

    return {
      success: true,
      user: userWithoutPassword,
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
    if (!id) {
      return {
        success: false,
        error: '用户ID不能为空',
      }
    }

    // const userId = parseInt(id)
    if (isNaN(id)) {
      return {
        success: false,
        error: '无效的用户ID',
      }
    }

    // 检查用户是否存在
    const existingUser = await prisma.user.findUnique({
      where: { id: id },
    })

    if (!existingUser) {
      return {
        status: 404,
        success: false,
        error: '用户不存在',
      }
    }

    // 删除用户
    await prisma.user.delete({
      where: { id: id },
    })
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
