import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { hash } from 'bcryptjs'

// 获取所有用户
export async function GET() {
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

    return NextResponse.json({
      success: true,
      users,
    })
  }
  catch (error) {
    console.error('获取用户列表错误:', error)
    return NextResponse.json(
      { success: false, error: '服务器错误，请稍后重试' },
      { status: 500 },
    )
  }
}

// 创建用户
export async function POST(request: Request) {
  try {
    const { account, password, name } = await request.json()

    // 检查用户是否已存在
    const existingUser = await prisma.user.findUnique({
      where: { account },
    })

    if (existingUser) {
      return NextResponse.json(
        { success: false, error: '用户账号已存在' },
        { status: 400 },
      )
    }

    // 加密密码
    const hashedPassword = await hash(password, 10)

    // 创建用户
    const user = await prisma.user.create({
      data: {
        account,
        password: hashedPassword,
        name: name || account,
      },
    })

    // 不返回密码字段
    const { password: _, ...userWithoutPassword } = user

    return NextResponse.json({
      success: true,
      user: userWithoutPassword,
    })
  }
  catch (error) {
    console.error('创建用户错误:', error)
    return NextResponse.json(
      { success: false, error: '服务器错误，请稍后重试' },
      { status: 500 },
    )
  }
}

// 删除用户
export async function DELETE(request: Request) {
  try {
    // 从URL中获取查询参数
    const url = new URL(request.url)
    const id = url.searchParams.get('id')

    if (!id) {
      return NextResponse.json(
        { success: false, error: '用户ID不能为空' },
        { status: 400 },
      )
    }

    const userId = parseInt(id)
    if (isNaN(userId)) {
      return NextResponse.json(
        { success: false, error: '无效的用户ID' },
        { status: 400 },
      )
    }

    // 检查用户是否存在
    const existingUser = await prisma.user.findUnique({
      where: { id: userId },
    })

    if (!existingUser) {
      return NextResponse.json(
        { success: false, error: '用户不存在' },
        { status: 404 },
      )
    }

    // 删除用户
    await prisma.user.delete({
      where: { id: userId },
    })

    return NextResponse.json({
      success: true,
      message: '用户删除成功',
    })
  }
  catch (error) {
    console.error('删除用户错误:', error)
    return NextResponse.json(
      { success: false, error: '服务器错误，请稍后重试' },
      { status: 500 },
    )
  }
}
