'use client'
import { useEffect, useState, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table'
import { Pagination } from '@/components/ui/pagination'
import { getGatewayConfig, type GatewayConfig } from '@/actions/stats'
import { toast } from 'sonner'

function GatewayConfigContent() {
  const [data, setData] = useState<GatewayConfig[]>([])
  const [loading, setLoading] = useState(false)
  const [macAddress, setMacAddress] = useState('')
  const searchParams = useSearchParams()

  // 分页状态
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)

  // 监听URL的mac参数变化
  useEffect(() => {
    const urlMac = searchParams.get('mac')
    if (urlMac) {
      setMacAddress(urlMac)
      setPage(1) // 重置到第一页
      fetchData(urlMac, 1)
    }
    else {
      setMacAddress('')
      setPage(1) // 重置到第一页
      fetchData('', 1)
    }
  }, [searchParams])

  const fetchData = async (mac: string, page: number = 1) => {
    setLoading(true)
    try {
      // 计算偏移量
      const result = await getGatewayConfig(page, mac)
      if (!result.success) {
        throw new Error(result.error || '查询网关配置失败')
      }

      const shrink = ['黔东南', '延边']
      result.data.items.forEach((item) => {
        shrink.forEach((s) => {
          if (item.city?.startsWith(s)) {
            item.city = s
          }
        })
      })

      setData(result.data.items)
      setTotal(result.data.total)
    }
    catch (error) {
      toast.error((error as Error).message || '获取网关配置失败')
    }
    finally {
      setLoading(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setPage(1) // 重置到第一页
    fetchData(macAddress, 1)
  }

  // 处理页码变化
  const handlePageChange = (page: number) => {
    setPage(page)
    fetchData(macAddress, page)
  }

  // 处理每页显示数量变化
  const handleSizeChange = (size: number) => {
    setPage(1)
    fetchData(macAddress, 1)
  }

  const getStatusBadge = (value: number, trueText: string = '是', falseText: string = '否') => {
    // 0是正常1是更新，正常（绿）+ 更新（红）
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${value === 0 ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
        {value === 0 ? trueText : falseText}
      </span>
    )
  }

  const getOnlineStatus = (isonline: number) => {
    // 0是空闲1是在用，在用（红）+ 空闲（绿）
    return (
      <div className="flex items-center">
        <div className={`${isonline === 0 ? 'bg-green-500' : 'bg-red-500'}`} />
        {getStatusBadge(isonline, '空闲', '在用')}
      </div>
    )
  }

  return (
    <div className="flex flex-col bg-white shadow rounded-lg p-6 overflow-hidden">
      <div className="flex justify-between items-start mb-6">
        <div>
          <h2 className="text-xl font-semibold text-gray-800">网关配置状态</h2>
          <p className="text-sm text-gray-600 mt-1">查询和管理网关设备的配置信息</p>
        </div>
      </div>

      {/* 查询表单 */}
      <form onSubmit={handleSubmit} className="mb-6">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={macAddress}
            onChange={e => setMacAddress(e.target.value)}
            placeholder="输入MAC地址查询"
            className="px-4 py-2 h-10 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <button
            type="submit"
            className="ml-2 px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
            查询
          </button>
        </div>
      </form>

      {loading ? (
        <div className="text-center py-12">
          <div className="text-gray-400 text-4xl mb-4">⏳</div>
          <p className="text-gray-600">正在查询网关配置信息...</p>
        </div>
      ) : data.length > 0 ? (
        <>
          <div className="flex gap-6 overflow-hidden">
            <div className="flex-3 w-full flex">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <TableHead className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">端口</TableHead>
                    <TableHead className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">线路</TableHead>
                    <TableHead className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">城市</TableHead>
                    <TableHead className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">节点MAC</TableHead>
                    <TableHead className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">节点IP</TableHead>
                    <TableHead className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">配置更新</TableHead>
                    <TableHead className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">在用状态</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.map((item, index) => (
                    <TableRow key={index} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                      <TableCell>{item.inner_ip}</TableCell>
                      <TableCell>{item.user}</TableCell>
                      <TableCell>{item.city}</TableCell>
                      <TableCell>{item.edge}</TableCell>
                      <TableCell>{item.public}</TableCell>
                      <TableCell>
                        {getStatusBadge(item.ischange, '正常', '更新')}
                      </TableCell>
                      <TableCell>
                        {getOnlineStatus(item.isonline)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <div className="flex flex-1 flex-col gap-4 mb-6">
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-100">
                <div className="text-2xl font-bold text-blue-600">{total}</div>
                <div className="text-sm text-blue-800">配置条数</div>
              </div>
              <div className="bg-green-50 p-4 rounded-lg border border-green-100">
                <div className="text-2xl font-bold text-green-600">
                  {data.filter(item => item.isonline === 1).length}
                </div>
                <div className="text-sm text-green-800">在用节点</div>
              </div>
              <div className="bg-orange-50 p-4 rounded-lg border border-orange-100">
                <div className="text-2xl font-bold text-orange-600">
                  {data.filter(item => item.ischange === 1).length}
                </div>
                <div className="text-sm text-orange-800">需要更新</div>
              </div>
            </div>
          </div>

          {/* 分页组件 */}
          {!macAddress && (
            <Pagination
              total={total}
              page={page}
              size={250}
              sizeOptions={[250]}
              onPageChange={handlePageChange}
              onSizeChange={handleSizeChange}
              className="mt-4"
            />
          )}
        </>
      ) : (
        <div className="text-center py-12">
          <div className="text-gray-400 text-4xl mb-4">📋</div>
          <p className="text-gray-600">暂无网关配置数据</p>
        </div>
      )}
    </div>
  )
}

export default function GatewayConfig() {
  return (
    <Suspense fallback={(
      <div className="bg-white shadow rounded-lg p-6">
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">加载搜索参数...</p>
        </div>
      </div>
    )}>
      <GatewayConfigContent />
    </Suspense>
  )
}
