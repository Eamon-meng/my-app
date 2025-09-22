'use client'

import { useEffect, useState, useCallback  } from 'react'
import { formatNumber, validateNumber } from '@/lib/formatters'
import LoadingCard from '@/components/ui/loadingCard'
import ErrorCard from '@/components/ui/errorCard'
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table'

interface AllocationStatus {
  city: string
  count: number
  assigned: number
}

interface ApiAllocationStatus {
  city?: string
  count: number | string | bigint
  assigned: number | string | bigint
  unique_allocated_ips: number | string | bigint
}

export default function AllocationStatus({ detailed = false }: { detailed?: boolean }) {
  const [data, setData] = useState<AllocationStatus[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [timeFilter, setTimeFilter] = useState('24') // 默认24小时
  const [customHours, setCustomHours] = useState('')

  // 获取时间参数（小时数）
  const getTimeHours = useCallback(() => {
    
    if (timeFilter === 'custom' && customHours) {
      const hours = parseInt(customHours)
      return isNaN(hours) ? 24 : Math.max(1, hours) // 默认24小时，最少1小时
    }
    
    return parseInt(timeFilter) || 24 // 默认24小时
  }, [timeFilter, customHours])

  // 计算超额量
  const calculateOverage = (assigned: number, count: number) => {
    const overage = assigned - count;
    return Math.max(0, overage); 
  }

  const fetchData = useCallback(async () => {
    try {
      setError(null)
      setLoading(true)
      
      const hours = getTimeHours()
      
      const response = await fetch(`/api/stats?type=allocation_status&hours=${hours}`)
      
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`)
      
      const result = await response.json()
      
      // 数据验证
      const validatedData = (result as ApiAllocationStatus[]).map((item) => ({
        city: item.city || '未知',
        count: validateNumber(item.count),
        assigned: validateNumber(item.assigned),
      }))
      
      const sortedData = validatedData.sort((a, b) => b.count - a.count)
      
      setData(sortedData)
    } catch (error) {
      console.error('Failed to fetch allocation status:', error)
      setError(error instanceof Error ? error.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [getTimeHours])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  if (loading) return <LoadingCard title="节点分配状态" />
  if (error) return <ErrorCard title="节点分配状态" error={error} onRetry={fetchData} />

  const problematicCities = data.filter(item => item.assigned > item.count)

  return (
    <div className="flex flex-col bg-white shadow rounded-lg p-6 overflow-hidden ">
      <h2 className="text-lg font-semibold mb-4">节点分配状态</h2>
      
      {/* 时间筛选器 */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <label className="font-medium">时间筛选:</label>
        <select 
          value={timeFilter} 
          onChange={(e) => setTimeFilter(e.target.value)}
          className="border rounded p-2"
        >
          <option value="1">最近1小时</option>
          <option value="6">最近6小时</option>
          <option value="12">最近12小时</option>
          <option value="24">最近24小时</option>
          <option value="168">最近7天</option>
          <option value="custom">自定义小时</option>
        </select>
        
        {timeFilter === 'custom' && (
          <div className="flex items-center gap-2">
            <input
              type="number"
              min="1"
              max="720"
              value={customHours}
              onChange={(e) => setCustomHours(e.target.value)}
              placeholder="输入小时数"
              className="border rounded p-2 w-24"
            />
            <small>小时 (1-720)</small>
          </div>
        )}
        
        <button 
          onClick={fetchData}
          className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
        >
          查询
        </button>
      </div>
      
      <div className='flex gap-6 overflow-hidden'>
        <div className="flex flex-3 w-full">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead className="px-4 py-2 text-left">城市</TableHead>
                <TableHead className="px-4 py-2 text-left">可用IP量</TableHead>
                <TableHead className="px-4 py-2 text-left">分配IP量</TableHead>
                <TableHead className="px-4 py-2 text-left">超额量</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((item, index) => {
                const overage = calculateOverage(item.assigned, item.count)
                return (
                  <TableRow 
                    key={index} 
                    className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}
                  >
                    <TableCell className="px-4 py-2">{item.city}</TableCell>
                    <TableCell className="px-4 py-2">{formatNumber(item.count)}</TableCell>
                    <TableCell className="px-4 py-2">{formatNumber(item.assigned)}</TableCell>
                    <TableCell className="px-4 py-2">
                      <span className={overage > 0 ? 'text-red-600 font-medium' : ''}>
                        {formatNumber(overage)}
                      </span>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>

        <div className="flex flex-1 flex-col gap-4 mb-6">
          <div className="bg-blue-50 p-4 rounded-lg">
            <div className="text-2xl font-bold text-blue-600">{formatNumber(data.length)}</div>
            <div className="text-sm text-blue-800">监控城市数量</div>
          </div>
          <div className="bg-red-50 p-4 rounded-lg">
            <div className="text-2xl font-bold text-red-600">{formatNumber(problematicCities.length)}</div>
            <div className="text-sm text-red-800">需关注城市</div>
          </div>
        </div>
      </div>
    </div>
  )
}