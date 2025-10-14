'use client'

import { useEffect, useState } from 'react'
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table'
import { getCityNodeCount, type CityNode } from '@/actions/stats'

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
    <div className="flex flex-col w-full bg-white p-6 overflow-hidden">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold">城市节点数量分布</h2>
        <span className="text-sm text-gray-500">
          共 {data.length} 个城市
        </span>
      </div>

      <div className="flex overflow-hidden ">
        <div className="flex w-full">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead className="px-4 py-2 text-left font-medium text-gray-600">城市</TableHead>
                <TableHead className="px-4 py-2 text-left font-medium text-gray-600">节点数量</TableHead>
                <TableHead className="px-4 py-2 text-left font-medium text-gray-600">Hash</TableHead>
                <TableHead className="px-4 py-2 text-left font-medium text-gray-600">标签</TableHead>
                <TableHead className="px-4 py-2 text-left font-medium text-gray-600">轮换顺位</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((item, index) => (
                <TableRow
                  key={index}
                  className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}
                >
                  <TableCell className="px-4 py-2">{item.city}</TableCell>
                  <TableCell className="px-4 py-2">{item.count}</TableCell>
                  <TableCell className="px-4 py-2">{item.hash}</TableCell>
                  <TableCell className="px-4 py-2">
                    <span className="bg-gray-100 px-2 py-1 rounded text-gray-700">
                      {item.label || '无标签'}
                    </span>
                  </TableCell>
                  <TableCell className="px-4 py-2">{item.offset}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  )
}
