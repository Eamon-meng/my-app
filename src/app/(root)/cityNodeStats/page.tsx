'use client'

import { useEffect, useState } from 'react'
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table'
import { getCityNodeCount, type CityNode } from '@/actions/stats'
import { Page } from '@/components/page'

export default function CityNodeStats() {
  const [data, setData] = useState<CityNode[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const result = await getCityNodeCount()
      if (!result.success) {
        throw new Error(result.error || '查询城市节点失败')
      }
      setData(result.data)
    }
    catch (error) {
      console.error('获取城市节点数据失败:', error)
    }
    finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="bg-white p-6 w-full overflow-hidden">
        <h2 className="text-lg font-semibold mb-4">城市节点数量分布</h2>
        <div className="text-gray-600">加载中...</div>
      </div>
    )
  }

  return (
    <Page>
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold">城市节点数量分布</h2>
        <span className="text-sm text-gray-500">
          共 {data.length} 个城市
        </span>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>城市</TableHead>
            <TableHead>节点数量</TableHead>
            <TableHead>Hash</TableHead>
            <TableHead>标签</TableHead>
            <TableHead>轮换顺位</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((item, index) => (
            <TableRow key={index}>
              <TableCell>{item.city}</TableCell>
              <TableCell>{item.count}</TableCell>
              <TableCell>{item.hash}</TableCell>
              <TableCell>{item.label}</TableCell>
              <TableCell>{item.offset}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Page>
  )
}
