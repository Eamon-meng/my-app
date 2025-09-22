import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

// 处理 BigInt 序列化
function safeSerialize(data: unknown) {
    return JSON.parse(JSON.stringify(data, (key, value) =>
        typeof value === 'bigint' ? value.toString() : value
    ))
}

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url)
        const reportType = searchParams.get('type')

        switch (reportType) {
            case 'gateway_info':
                return await getGatewayInfo()
            case 'gateway_config':
                return await getGatewayConfig(request)
            case 'city_config_count':
                return await getCityConfigCount()
            case 'city_node_count':
                return await getCityNodeCount()
            case 'allocation_status':
                return await getAllocationStatus(request)
            case 'edge_nodes':
                return await getEdgeNodes(request)
            default:
                return NextResponse.json({ error: 'Invalid report type' }, { status: 400 })
        }
    } catch (error) {
        console.error('API Error:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}

// 获取网关基本信息
async function getGatewayInfo() {
    try {
        const result = await prisma.$queryRaw`
            SELECT macaddr, inner_ip, setid, enable
            FROM token
            ORDER BY macaddr
        `
        return NextResponse.json(safeSerialize(result))
    } catch (error) {
        console.error('Gateway info query error:', error)
        return NextResponse.json({ error: '查询网关信息失败' }, { status: 500 })
    }
}

// 网关配置 
async function getGatewayConfig(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url)
        const macAddress = searchParams.get('mac') || ''
        const offset = parseInt(searchParams.get('offset') || '0')
        const limit = parseInt(searchParams.get('limit') || '100')

        // 定义类型接口
        interface GatewayRecord {
            edge: string | null;
            city: string | null;
            user: string | null;
            public: string | null;
            inner_ip: string | null;
            ischange: boolean | number | null;
            isonline: boolean | number | null;
        }

        // 获取总数
        let totalCountQuery = ''
        let totalCountParams: (string | number)[] = []

        if (macAddress) {
            totalCountQuery = `
                SELECT COUNT(*) as total
                FROM gateway
                LEFT JOIN cityhash ON cityhash.hash = gateway.cityhash
                LEFT JOIN edge ON edge.macaddr = gateway.edge
                WHERE gateway.macaddr = ?
            `
            totalCountParams = [macAddress]
        } else {
            totalCountQuery = `
                SELECT COUNT(*) as total
                FROM gateway
            `
        }

        const totalCountResult = await prisma.$queryRawUnsafe<[{ total: bigint }]>(
            totalCountQuery,
            ...totalCountParams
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

        if (macAddress) {
            query += ' WHERE gateway.macaddr = ?'
            params = [macAddress]
        } else {
            query += ' LIMIT ? OFFSET ?'
            params.push(limit, offset)
        }

        // 指定返回类型
        const result = await prisma.$queryRawUnsafe<GatewayRecord[]>(query, ...params)

        return NextResponse.json({
            data: safeSerialize(result),
            totalCount: totalCount,
            currentPage: Math.floor(offset / limit) + 1,
            totalPages: Math.ceil(totalCount / limit)
        })
    } catch (error) {
        console.error('Gateway config query error:', error)
        return NextResponse.json({ error: '查询网关配置失败' }, { status: 500 })
    }
}

// 城市节点配置数量统计
async function getCityConfigCount() {
    try {
        const result = await prisma.$queryRaw`
            SELECT c.city, COUNT(e.id) as node_count
            FROM cityhash c
            LEFT JOIN edge e ON c.id = e.city_id
            GROUP BY c.city
        `
        return NextResponse.json(safeSerialize(result))
    } catch (error) {
        console.error('City config count query error:', error)
        return NextResponse.json({ error: '查询城市配置失败' }, { status: 500 })
    }
}

// 城市节点数量分布
async function getCityNodeCount() {
    try {
        const result = await prisma.$queryRaw`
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
        return NextResponse.json(safeSerialize(result))
    } catch (error) {
        console.error('City node count query error:', error)
        return NextResponse.json({ error: '查询城市节点失败' }, { status: 500 })
    }
}

// 城市分配状态
async function getAllocationStatus(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url)
        const hours = searchParams.get('hours') || '24'
        const hoursNum = parseInt(hours) || 24

        // 使用参数化查询防止SQL注入
        const result = await prisma.$queryRaw`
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
        return NextResponse.json(safeSerialize(result))

    } catch (error) {
        console.error('Allocation status query error:', error)
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        return NextResponse.json(
            { error: '查询分配状态失败: ' + errorMessage },
            { status: 500 }
        )
    }
}

// 获取节点信息
async function getEdgeNodes(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url)
        const offset = parseInt(searchParams.get('offset') || '0')
        const limit = parseInt(searchParams.get('limit') || '100')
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
        return NextResponse.json({
            data: safeSerialize(result),
            totalCount: totalCount,
            currentPage: Math.floor(offset / limit) + 1,
            totalPages: Math.ceil(totalCount / limit)
        })

    } catch (error) {
        console.error('Edge nodes query error:', error)
        return NextResponse.json({ error: '查询边缘节点失败' }, { status: 500 })
    }
}