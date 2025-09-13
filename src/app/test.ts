import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    try {
        // 测试查询
        const changes = await prisma.change.findMany({
            take: 5
        })
        console.log('✅ 数据库连接成功！')
        console.log('获取到的数据:', changes)
    } catch (error) {
        console.error('❌ 连接失败:', error)
    } finally {
        await prisma.$disconnect()
    }
}

main()