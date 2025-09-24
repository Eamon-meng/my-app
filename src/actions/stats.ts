'use server'
import prisma from '@/lib/prisma'

export type AllocationStatus = {
  city: string
  count: bigint
  assigned: bigint
}

// 城市分配状态
export async function getAllocationStatus(hours: number) {
  try {
    const hoursNum = hours || 24
    // 使用参数化查询防止SQL注入
    const result: AllocationStatus[] = await prisma.$queryRaw`
            SELECT 
                city, 
                c1.count AS count, 
                c2.assigned AS assigned
            FROM
                cityhash
                LEFT JOIN (
                SELECT 
                    city_id, 
                    COUNT(*) AS count
                FROM
                    edge
                WHERE
                    active = 1
                GROUP BY
                    city_id
                ) c1 ON c1.city_id = cityhash.id
                LEFT JOIN (
                SELECT 
                    city AS city_id, 
                    COUNT(*) AS assigned
                FROM
                    \`change\`
                WHERE
                    time > NOW() - INTERVAL ${hoursNum} HOUR
                GROUP BY
                    city
                ) c2 ON c2.city_id = cityhash.id
            WHERE
                cityhash.macaddr IS NOT NULL;
            `
    return {
      success: true,
      data: result,
    }
  }
  catch (error) {
    console.error('Allocation status query error:', error)
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    return {
      success: false,
      data: [],
      error: '查询分配状态失败: ' + errorMessage,
    }
  }
}

export type GatewayInfo = {
  macaddr: string
  inner_ip: string
  setid: string
  enable: number
}

// 获取网关基本信息
export async function getGatewayInfo() {
  try {
    const result: GatewayInfo[] = await prisma.$queryRaw`
            SELECT macaddr, inner_ip, setid, enable
            FROM token
            ORDER BY macaddr
        `
    return {
      success: true,
      data: result,
    }
  }
  catch (error) {
    console.error('Gateway info query error:', error)
    return {
      success: false,
      data: [],
      error: '查询网关信息失败',
    }
  }
}

export type GatewayConfig = {
  city: string
  edge: string
  user: string
  public: string
  inner_ip: string
  ischange: number
  isonline: number
}

// 网关配置
export async function getGatewayConfig(off: number, itemsPerPage: number, mac?: string) {
  try {
    const offset = off || 0
    const limit = itemsPerPage || 100

    // 获取总数
    let totalCountQuery = ''
    let totalCountParams: (string | number)[] = []

    if (mac) {
      totalCountQuery = `
                SELECT COUNT(*) as total
                FROM gateway
                LEFT JOIN cityhash ON cityhash.hash = gateway.cityhash
                LEFT JOIN edge ON edge.macaddr = gateway.edge
                WHERE gateway.macaddr = ?
            `
      totalCountParams = [mac]
    }
    else {
      totalCountQuery = `
                SELECT COUNT(*) as total
                FROM gateway
            `
    }

    const totalCountResult = await prisma.$queryRawUnsafe<[{ total: bigint }]>(
      totalCountQuery,
      ...totalCountParams,
    )
    const totalCount = Number(totalCountResult[0]?.total || 0)

    // 获取分页数据
    let query = `
            select edge, city, user, public, inner_ip, ischange, isonline
            from
                gateway
                left join cityhash
                    on cityhash.hash = gateway.cityhash
                left join edge
                    on edge.macaddr = gateway.edge
        `
    let params: (string | number)[] = []

    if (mac) {
      query += ' WHERE gateway.macaddr = ?'
      params = [mac]
    }
    else {
      query += ' LIMIT ? OFFSET ?'
      params.push(limit, offset)
    }

    // 指定返回类型
    const result: GatewayConfig[] = await prisma.$queryRawUnsafe<GatewayConfig[]>(query, ...params)

    return {
      data: result,
      totalCount: totalCount,
      currentPage: Math.floor(offset / limit) + 1,
      totalPages: Math.ceil(totalCount / limit),
    }
  }
  catch (error) {
    console.error('Gateway config query error:', error)
    return {
      success: false,
      data: [],
      error: '查询网关配置失败',
    }
  }
}
export type CityNode = {
  city: string
  count: number
  hash: string
  label: string
  offset: string
}

// 城市节点数量分布
export async function getCityNodeCount() {
  try {
    const result: CityNode[] = await prisma.$queryRaw`
                select c.city, c.hash, c.label, e.count, c.\`offset\`
                from
                    cityhash c
                    left join (
                        select  city_id, count(*) as count
                        from
                            edge
                        where
                            edge.active is true
                        group by 
                            city_id
                    ) e
                    on c.id = e.city_id
                group by
                    c.hash
                order by
                    count desc
        `
    return {
      success: true,
      data: result,
    }
  }
  catch (error) {
    console.error('City node count query error:', error)
    return {
      success: false,
      data: [],
      error: '查询城市节点失败',
    }
  }
}

// 获取节点信息
export async function getEdgeNodes(off: number, itemsPerPage: number) {
  try {
    const offset = off || 0
    const limit = itemsPerPage || 100
    // 获取总数 - 使用类型断言
    const totalCountResult = await prisma.$queryRaw<[{ total: bigint }]>`
            SELECT COUNT(*) as total
            FROM edge
            WHERE active = true
    `
    const totalCount = Number(totalCountResult[0]?.total || 0)

    // 获取分页数据
    const result = await prisma.$queryRaw`
            SELECT edge.id, edge.macaddr, city, public, isp, single, sole, arch, online
            FROM edge
            LEFT JOIN cityhash ON cityhash.id = edge.city_id
            WHERE edge.active = true
            ORDER BY edge.id
            LIMIT ${limit} OFFSET ${offset}
    `
    return {
      data: result,
      totalCount: totalCount,
      currentPage: Math.floor(offset / limit) + 1,
      totalPages: Math.ceil(totalCount / limit),
    }
  }
  catch (error) {
    console.error('Edge nodes query error:', error)
    return {
      success: false,
      data: [],
      error: '查询边缘节点失败',
    }
  }
}
