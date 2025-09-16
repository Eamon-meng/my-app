import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma' // 使用统一的prisma实例
import { compare } from 'bcryptjs'
import { z } from 'zod'

const loginSchema = z.object({
    account: z.string().min(3, '账号至少需要3个字符'),
    password: z.string().min(6, '密码至少需要6个字符'),
})

export async function POST(request: Request) {
    try {
        const body = await request.json()
        const { account, password } = loginSchema.parse(body)


        const user = await prisma.user.findFirst({
            where: {
                OR: [
                    { account: account.trim() },
                    { password: account.trim() }
                ]
            },
        })


        if (!user) {
            return NextResponse.json(
                { success: false, error: '用户不存在' },
                { status: 401 }
            )
        }

        // 验证密码
        const passwordMatch = await compare(password, user.password || '')

        if (!passwordMatch) {
            return NextResponse.json({
                success: false,
                error: '密码错误'
            }, { status: 401 })
        }

        // 创建会话
        const sessionToken = crypto.randomUUID()
        await prisma.session.create({
            data: {
                id: sessionToken,
                userId: user.id,
                expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
            }
        })

        // 设置cookie
        const response = NextResponse.json({
            success: true,
            user: {
                id: user.id,
                account: user.account,
                name: user.name
            }
        })

        response.cookies.set('session', sessionToken, {
            httpOnly: true,
            // secure: process.env.NODE_ENV === 'production',
            maxAge: 60 * 60 * 24 * 7
        })

        return response

    } catch (error) {
        console.error('登录错误:', error)
        return NextResponse.json(
            { success: false, error: '服务器错误，请稍后重试' },
            { status: 500 }
        )
    }
}