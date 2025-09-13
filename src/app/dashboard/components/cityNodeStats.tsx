'use client'

import { useEffect, useState } from 'react'

interface CityNode {
  city: string
  count: number
  hash: string
  label: string
  offset: string
}

export default function CityNodeStats() {
  const [data, setData] = useState<CityNode[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const response = await fetch('/api/stats?type=city_node_count')
      const result = await response.json()
      setData(result)
    } catch (error) {
      console.error('获取城市节点数据失败:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="bg-white rounded-lg p-6">
        <h2 className="text-lg font-semibold mb-4">城市节点数量分布</h2>
        <div className="text-gray-600">加载中...</div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg p-6">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold">城市节点数量分布</h2>
        <span className="text-sm text-gray-500">
          共 {data.length} 个城市
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-200">
              <th className="px-4 py-2 text-left text-sm font-medium text-gray-600">城市</th>
              <th className="px-4 py-2 text-left text-sm font-medium text-gray-600">节点数量</th>
              <th className="px-4 py-2 text-left text-sm font-medium text-gray-600">Hash</th>
              <th className="px-4 py-2 text-left text-sm font-medium text-gray-600">标签</th>
              <th className="px-4 py-2 text-left text-sm font-medium text-gray-600">轮换顺位</th>
            </tr>
          </thead>
          <tbody>
            {data.map((item, index) => (
              <tr key={index} className="border-b border-gray-100 hover:bg-gray-50">
                <td className="px-4 py-3 text-sm font-medium">{item.city}</td>
                <td className="px-4 py-3 text-sm">
                  <span className="font-semibold text-gray-700">{item.count}</span>
                </td>
                <td className="px-4 py-3 text-sm text-gray-500 font-mono">{item.hash}</td>
                <td className="px-4 py-3 text-sm">
                  <span className="bg-gray-100 px-2 py-1 rounded text-gray-700">
                    {item.label}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm font-semibold">{item.offset}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}