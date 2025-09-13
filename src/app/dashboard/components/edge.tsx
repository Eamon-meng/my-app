'use client'

import { useEffect, useState } from 'react'
import { validateNumber } from '@/lib/formatters'
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"

interface Edge {
  id: number
  macaddr: string
  city: string
  public: string
  isp: string
  single: number | boolean
  sole: number | boolean
  arch: number
  online: number
}

export default function Edge() {
  const [data, setData] = useState<Edge[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [idThreshold, setIdThreshold] = useState(20)
  const [limit, setLimit] = useState(100)
  
  // 分页状态
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(10)
  const [totalItems, setTotalItems] = useState(0)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async (threshold: number = idThreshold, resultLimit: number = limit) => {
    try {
      setError(null)
      setLoading(true)
      
      const response = await fetch(`/api/stats?type=edge_nodes&threshold=${threshold}&limit=${resultLimit}`)
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`)
      
      const result = await response.json()
      console.log('Edge节点返回结果:', result)

      type ResultEdge = {
        id: number
        macaddr: string
        city: string
        public: string
        isp: string
        single: number | boolean
        sole: number | boolean
        arch: number
        online: number
      }

      const validatedData = (result as ResultEdge[]).map((item) => ({
        id: validateNumber(item.id),
        macaddr: item.macaddr || '',
        city: item.city || '',
        public: item.public || '',
        isp: item.isp || '',
        single: item.single === 1 || item.single === true,
        sole: item.sole === 1 || item.sole === true,
        arch: validateNumber(item.arch),
        online: validateNumber(item.online)
      }))
      
      setData(validatedData)
      setTotalItems(validatedData.length)
      setCurrentPage(1) // 重置到第一页
    } catch (error) {
      console.error('Failed to fetch edge nodes:', error)
      setError(error instanceof Error ? error.message : '获取边缘节点数据失败')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    fetchData(idThreshold, limit)
  }

  const formatBoolean = (value: boolean | number): string => {
    return value ? '是' : '否'
  }

  const formatOnlineTime = (seconds: number): string => {
    if (seconds < 60) return `${seconds}秒`
    if (seconds < 3600) return `${Math.floor(seconds / 60)}分钟`
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}小时`
    return `${Math.floor(seconds / 86400)}天`
  }

  // 计算分页数据
  const indexOfLastItem = currentPage * itemsPerPage
  const indexOfFirstItem = indexOfLastItem - itemsPerPage
  const currentItems = data.slice(indexOfFirstItem, indexOfLastItem)
  const totalPages = Math.ceil(totalItems / itemsPerPage)

  // 生成页码按钮
  const renderPageNumbers = () => {
    const pageNumbers = []
    const maxVisiblePages = 5
    
    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2))
    const endPage = Math.min(totalPages, startPage + maxVisiblePages - 1)
    
    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1)
    }
    
    for (let i = startPage; i <= endPage; i++) {
      pageNumbers.push(
        <PaginationItem key={i}>
          <PaginationLink
            href="#"
            isActive={currentPage === i}
            onClick={(e) => {
              e.preventDefault()
              setCurrentPage(i)
            }}
          >
            {i}
          </PaginationLink>
        </PaginationItem>
      )
    }
    
    return pageNumbers
  }

  if (loading) return (
    <div className="bg-white shadow rounded-lg p-6">
      <h2 className="text-xl font-semibold text-gray-800 mb-4">节点列表</h2>
      <div className="text-center py-8">加载节点数据中...</div>
    </div>
  )

  if (error) return (
    <div className="bg-white shadow rounded-lg p-6">
      <h2 className="text-xl font-semibold text-gray-800 mb-4">节点列表</h2>
      <div className="text-center py-8 text-red-600">{error}</div>
      <button
        onClick={() => fetchData()}
        className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors mx-auto block"
      >
        重试
      </button>
    </div>
  )

  return (
    <div className="bg-white shadow rounded-lg p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold text-gray-800">节点列表</h2>
        <button
          onClick={() => fetchData()}
          className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors"
        >
          刷新数据
        </button>
      </div>

      {/* 查询表单 */}
      <form onSubmit={handleSubmit} className="bg-gray-50 p-4 rounded-lg mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="threshold" className="block text-sm font-medium text-gray-700 mb-1">
              ID阈值 (ID大于此值)
            </label>
            <input
              id="threshold"
              type="number"
              value={idThreshold}
              onChange={(e) => setIdThreshold(Number(e.target.value))}
              min="0"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <div>
            <label htmlFor="limit" className="block text-sm font-medium text-gray-700 mb-1">
              返回结果数量
            </label>
            <input
              id="limit"
              type="number"
              value={limit}
              onChange={(e) => setLimit(Number(e.target.value))}
              min="1"
              max="1000"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              className="px-6 py-2 bg-green-600 text-white font-medium rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2"
            >
              查询
            </button>
          </div>
        </div>
      </form>

      {data.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-gray-400 text-4xl mb-4">📋</div>
          <p className="text-gray-600">暂无节点数据</p>
        </div>
      ) : (
        <>
          <div className="bg-blue-50 p-4 rounded-lg mb-6">
            <p className="text-blue-800">
              共找到 <span className="font-bold">{totalItems}</span> 个节点
              {idThreshold > 0 && ` (ID大于${idThreshold})`}
            </p>
          </div>
          
          {/* 每页显示数量选择器 */}
          <div className="flex justify-between items-center mb-4">
            <div className="flex items-center space-x-2">
              <span className="text-sm text-gray-700">每页显示</span>
              <select
                value={itemsPerPage}
                onChange={(e) => {
                  setItemsPerPage(Number(e.target.value))
                  setCurrentPage(1)
                }}
                className="border border-gray-300 rounded-md px-2 py-1 text-sm"
              >
                <option value="10">10</option>
                <option value="20">20</option>
                <option value="50">50</option>
                <option value="100">100</option>
              </select>
              <span className="text-sm text-gray-700">条</span>
            </div>
          </div>
          
          <div className="overflow-x-auto rounded-lg shadow mb-4">
            <table className="min-w-full table-auto border-collapse">
              <thead>
                <tr className="bg-gray-100">
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">ID</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">MAC地址</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">城市</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">公网IP</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">运营商</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">多IP节点</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">独享IP</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">设备类型</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">在线时长</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {currentItems.map((item, index) => (
                  <tr 
                    key={item.id} 
                    className={`hover:bg-gray-50 transition-colors ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}
                  >
                    <td className="px-4 py-3 text-sm text-gray-900">{item.id}</td>
                    <td className="px-4 py-3 text-sm font-mono text-blue-600">{item.macaddr}</td>
                    <td className="px-4 py-3 text-sm text-gray-700">{item.city}</td>
                    <td className="px-4 py-3 text-sm font-mono text-green-600">{item.public}</td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      <span className={`px-2 py-1 rounded-full text-xs ${
                        item.isp === '移动' ? 'bg-blue-100 text-blue-800' :
                        item.isp === '电信' ? 'bg-purple-100 text-purple-800' :
                        item.isp === '联通' ? 'bg-red-100 text-red-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {item.isp}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-center">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        item.single ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
                      }`}>
                        {formatBoolean(item.single)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-center">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        item.sole ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                      }`}>
                        {formatBoolean(item.sole)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-center">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                        {item.arch}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {formatOnlineTime(item.online)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* 分页控件 */}
          <div className="flex justify-between items-center mt-4">
            <div className="text-sm text-gray-600">
              显示 {indexOfFirstItem + 1} 到 {Math.min(indexOfLastItem, totalItems)} 条，共 {totalItems} 条记录
            </div>
            
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    href="#"
                    onClick={(e) => {
                      e.preventDefault()
                      if (currentPage > 1) setCurrentPage(currentPage - 1)
                    }}
                    className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
                  />
                </PaginationItem>
                
                {renderPageNumbers()}
                
                <PaginationItem>
                  <PaginationNext
                    href="#"
                    onClick={(e) => {
                      e.preventDefault()
                      if (currentPage < totalPages) setCurrentPage(currentPage + 1)
                    }}
                    className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
            
            <div className="text-sm text-gray-600">
              更新时间: {new Date().toLocaleTimeString()}
            </div>
          </div>
        </>
      )}
    </div>
  )
}