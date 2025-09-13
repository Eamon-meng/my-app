import { PrismaClient } from '@prisma/client'

export default async function Home() {
  const prisma = new PrismaClient()
  const data = await prisma.change.findMany({ take: 10 })

  return (
    <div>
      <h1>数据库连接成功！</h1>
      <pre>{JSON.stringify(data, null, 2)}</pre>
    </div>
  )
}