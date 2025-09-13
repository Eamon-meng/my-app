// src/app/api/test/route.ts
import { db } from '@/lib/db'
import { NextResponse } from 'next/server'

// src/app/api/test/route.ts
export async function GET() {
    try {
        // 测试数据库连接
        await db.$queryRaw`SELECT 1`

        // 暂时注释掉用户查询，因为表可能还不存在
        // const users = await db.user.findMany()

        return NextResponse.json({
            success: true,
            message: '数据库连接成功',
            // userCount: users.length,
            // users: users
        })
    } catch (error) {
        console.error('数据库测试错误:', error)
        return NextResponse.json({
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error',
            message: '数据库连接失败'
        }, { status: 500 })
    }
}