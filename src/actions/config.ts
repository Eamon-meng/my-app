'use server'
import prisma from '@/lib/prisma'
import { log } from 'console'

export async function findConfigs(params: {
  macaddr: string
}) {
  try {
    return await prisma.gateway.findMany({
      where: {
        macaddr: params.macaddr,
      },
    })
  }
  catch (e) {
    throw new Error('查询配置失败: ' + (e as Error).message)
  }
}
