import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { prisma } from '@/lib/prisma'

export async function POST() {
    try {
        const cookieStore = await cookies()
        const sessionToken = cookieStore.get('session')?.value

        // 删除数据库中的session（如果存在）
        if (sessionToken) {
            await prisma.session.deleteMany({
                where: { id: sessionToken }
            }).catch(() => {
                // 忽略删除错误，确保cookie被清除
            })
        }

        // 清除cookie
        const response = NextResponse.json({ success: true })
        response.cookies.set('session', '', {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 0, // 立即过期
            path: '/',
        })

        return response

    } catch (error) {
        console.error('退出错误:', error)
        return NextResponse.json(
            { success: false, error: '退出失败' },
            { status: 500 }
        )
    }
}