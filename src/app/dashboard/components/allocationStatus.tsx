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
  const [timeFilter, setTimeFilter] = useState('24h') // 默认24小时
  const [customTime, setCustomTime] = useState('')

  // 生成时间筛选条件
  const getTimeCondition = useCallback(() => {
    if (timeFilter === 'custom' && customTime) {
        // 将datetime-local格式转换为SQL datetime格式
        return customTime.replace('T', ' ') + ':00'
    }
    const now = new Date()
    let filterDate
    
    switch(timeFilter) {
      case '1h':
        filterDate = new Date(now.getTime() - 60 * 60 * 1000)
        break
      case '6h':
        filterDate = new Date(now.getTime() - 6 * 60 * 60 * 1000)
        break
      case '12h':
        filterDate = new Date(now.getTime() - 12 * 60 * 60 * 1000)
        break
      case '24h':
        filterDate = new Date(now.getTime() - 24 * 60 * 60 * 1000)
        break
      case '7d':
        filterDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
        break
      case 'fixed':
        return '2025-08-24 11:27:00'
      case 'custom':
        if (customTime) {
          return customTime
        }
        // 如果自定义时间为空，默认使用24小时
        filterDate = new Date(now.getTime() - 24 * 60 * 60 * 1000)
        break
      default:
        filterDate = new Date(now.getTime() - 24 * 60 * 60 * 1000)
    }
    
    return filterDate.toISOString().slice(0, 19).replace('T', ' ')
  }, [timeFilter, customTime])

  // 计算超额量
  const calculateOverage = (assigned: number, count: number) => {
    const overage = assigned - count;
    return Math.max(0, overage); 
  }

  const fetchData = useCallback(async () => {
    try {
      setError(null)
      setLoading(true)
      
      const timeCondition = getTimeCondition()
      const response = await fetch(`/api/stats?type=allocation_status&time=${encodeURIComponent(timeCondition)}`)
      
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
  }, [getTimeCondition])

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
          <option value="1h">最近1小时</option>
          <option value="6h">最近6小时</option>
          <option value="12h">最近12小时</option>
          <option value="24h">最近24小时</option>
          <option value="7d">最近7天</option>
          <option value="custom">自定义时间</option>
        </select>
        
        {timeFilter === 'custom' && (
          <div className="flex items-center gap-2">
            <input
              type="datetime-local"
              value={customTime}
              onChange={(e) => setCustomTime(e.target.value)}
              className="border rounded p-2"
            />
            <small>格式: YYYY-MM-DDTHH:MM</small>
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