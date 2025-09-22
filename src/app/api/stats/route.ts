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
        const macAddress = searchParams.get('mac') || '000C29DF1647'

        // 使用参数化查询防止SQL注入
        const result = await prisma.$queryRaw`
      SELECT edge, city, user, public, inner_ip, ischange, isonline
      FROM gateway
      LEFT JOIN cityhash ON cityhash.hash = gateway.cityhash
      LEFT JOIN edge ON edge.macaddr = gateway.edge
      WHERE gateway.macaddr = ${macAddress};
    `
        return NextResponse.json(safeSerialize(result))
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
            SELECT c.city, c.hash, c.label, COUNT(e.id) as count, c.offset
            FROM cityhash c
            LEFT JOIN edge e ON c.id = e.city_id
            GROUP BY c.hash, c.city, c.label, c.offset
            ORDER BY count DESC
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
        const threshold = searchParams.get('threshold') || '0'
        const limit = searchParams.get('limit') || '100'

        // 使用参数化查询防止SQL注入
        const result = await prisma.$queryRaw`
            SELECT edge.id, edge.macaddr, city, public, isp, single, sole, arch, online
            FROM edge
            LEFT JOIN cityhash ON cityhash.id = edge.city_id
            WHERE edge.id > ${threshold} AND active = true
            LIMIT ${limit}
        `
        return NextResponse.json(safeSerialize(result))
    } catch (error) {
        console.error('Edge nodes query error:', error)
        return NextResponse.json({ error: '查询边缘节点失败' }, { status: 500 })
    }
}